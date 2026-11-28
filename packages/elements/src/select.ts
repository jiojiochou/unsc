import { ensureId, isDisabled, isRendered, labelOf, nextIndex, ownParts, readBool, setAttr, UnscPart, upgradeProperty, valueOf } from './shared'

const ROOT = 'unsc-select'

export type SelectValue = string | string[] | null

export interface SelectChangeDetail {
  value: SelectValue
}

export interface SelectOpenChangeDetail {
  open: boolean
}

/** 自定义回显：返回值会写进 `<unsc-select-value>`。 */
export type SelectFormatter = (labels: string[], values: string[]) => string

type MoveTarget = 'first' | 'last' | 'next' | 'previous'

/**
 * 首字母跳转（typeahead），与 Vue 版实现一致。
 *
 * 连续按键累积成查询串（「s」「h」→「sh」），停顿后重新开始；
 * 同一个字符连按则在首字母相同的选项间循环，和原生 `<select>` 一样。
 */
function createTypeahead(getTimeout: () => number) {
  let query = ''
  let timer: ReturnType<typeof setTimeout> | undefined

  function reset() {
    query = ''
    if (timer !== undefined) {
      clearTimeout(timer)
      timer = undefined
    }
  }

  function match(char: string, options: UnscSelectOption[], from: number): UnscSelectOption | undefined {
    if (timer !== undefined)
      clearTimeout(timer)
    timer = setTimeout(reset, getTimeout())

    query += char.toLowerCase()

    const repeated = query.length > 1 && query.split('').every(item => item === query[0])
    const needle = repeated ? query[0] : query

    const start = from === -1 ? 0 : from + 1
    const rotated = [...options.slice(start), ...options.slice(0, start)]
    // 累积查询时当前高亮项优先：「s」已经停在上海，再按「h」应该留在上海。
    if (query.length > 1 && !repeated && from !== -1)
      rotated.unshift(options[from])

    return rotated.find(option => labelOf(option).toLowerCase().startsWith(needle))
  }

  return { match, reset }
}

function isTypeaheadKey(event: KeyboardEvent) {
  return event.key.length === 1 && event.key !== ' ' && !event.ctrlKey && !event.metaKey && !event.altKey
}

/**
 * `<unsc-select>`：无样式下拉选择器（Web Component 版）。
 *
 * 行为与 Vue 版 `<Select />` 一致：焦点始终留在触发器上，高亮项通过
 * `aria-activedescendant` 告知读屏；方向键 / Home / End / 首字母跳转；
 * Escape、Tab、点击外部收起；支持多选与分组。不负责浮层定位。
 *
 * 额外支持原生表单：写了 `name` 就会随 `<form>` 一起提交。
 *
 * @example
 * ```html
 * <unsc-select value="bj" placeholder="选择城市" name="city">
 *   <unsc-select-label>城市</unsc-select-label>
 *   <unsc-select-trigger><unsc-select-value></unsc-select-value></unsc-select-trigger>
 *   <unsc-select-options>
 *     <unsc-select-option value="bj">北京</unsc-select-option>
 *     <unsc-select-option value="sh">上海</unsc-select-option>
 *   </unsc-select-options>
 * </unsc-select>
 * ```
 *
 * @fires change - 用户选中 / 取消选项后触发，`detail: { value }`
 * @fires openchange - 展开状态即将改变时触发，`detail: { open }`。可 `preventDefault()` 阻止
 */
export class UnscSelect extends HTMLElement {
  static formAssociated = true
  static observedAttributes = ['value', 'multiple', 'disabled', 'placeholder', 'open', 'name']

  #formatValue: SelectFormatter | null = null
  #values: string[] = []
  #open = false
  #active: UnscSelectOption | null = null
  #defaultValues: string[] | null = null
  #internals: ElementInternals | null = null
  #typeahead = createTypeahead(() => Number(this.getAttribute('typeahead-timeout')) || 500)
  #observer = new MutationObserver(() => this.sync())

  constructor() {
    super()
    try {
      this.#internals = this.attachInternals()
    }
    catch {
      // 不支持 ElementInternals 的环境里只是不能参与表单提交。
    }
    this.addEventListener('click', this.#onClick)
    this.addEventListener('keydown', this.#onKeydown)
    this.addEventListener('mousedown', this.#onMousedown)
    this.addEventListener('pointermove', this.#onPointermove)
  }

  // -- 属性 -------------------------------------------------------------

  get multiple(): boolean {
    return this.hasAttribute('multiple')
  }

  set multiple(value: boolean) {
    this.toggleAttribute('multiple', value)
  }

  get disabled(): boolean {
    return this.hasAttribute('disabled')
  }

  set disabled(value: boolean) {
    this.toggleAttribute('disabled', value)
  }

  get placeholder(): string {
    return this.getAttribute('placeholder') ?? ''
  }

  set placeholder(value: string) {
    this.setAttribute('placeholder', value)
  }

  /** 单选时是字符串（未选中为 `null`），多选时是数组。 */
  get value(): SelectValue {
    return this.multiple ? [...this.#values] : (this.#values[0] ?? null)
  }

  set value(value: SelectValue) {
    this.#values = normalize(value)
    this.#reflectValue()
    this.sync()
  }

  /** 自定义 `<unsc-select-value>` 的回显文字，例如多选时显示「已选 3 项」。 */
  get formatValue(): SelectFormatter | null {
    return this.#formatValue
  }

  set formatValue(fn: SelectFormatter | null) {
    this.#formatValue = fn
    this.sync()
  }

  get open(): boolean {
    return this.#open
  }

  set open(value: boolean) {
    this.toggleAttribute('open', value)
  }

  get closeOnSelect(): boolean {
    return readBool(this, 'close-on-select', !this.multiple)
  }

  get closeOnEscape(): boolean {
    return readBool(this, 'close-on-escape', true)
  }

  get closeOnClickOutside(): boolean {
    return readBool(this, 'close-on-click-outside', true)
  }

  get loop(): boolean {
    return readBool(this, 'loop', true)
  }

  get form(): HTMLFormElement | null {
    return this.#internals?.form ?? null
  }

  // -- 部件 -------------------------------------------------------------

  get trigger(): UnscSelectTrigger | null {
    return ownParts<UnscSelectTrigger>(this, 'unsc-select-trigger', ROOT)[0] ?? null
  }

  get listbox(): UnscSelectOptions | null {
    return ownParts<UnscSelectOptions>(this, 'unsc-select-options', ROOT)[0] ?? null
  }

  get options(): UnscSelectOption[] {
    return ownParts<UnscSelectOption>(this, 'unsc-select-option', ROOT)
  }

  /** 当前选中项的显示文字（按选中顺序）。选项不存在时回退到值本身。 */
  get selectedLabels(): string[] {
    const options = this.options
    return this.#values.map((value) => {
      const option = options.find(item => valueOf(item) === value)
      return option ? labelOf(option) : value
    })
  }

  // -- 生命周期 ---------------------------------------------------------

  connectedCallback() {
    upgradeProperty(this, 'value')
    upgradeProperty(this, 'formatValue')
    if (this.#defaultValues === null)
      this.#defaultValues = [...this.#values]
    this.#observer.observe(this, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['value', 'disabled', 'label'],
    })
    this.sync()
  }

  disconnectedCallback() {
    this.#observer.disconnect()
    document.removeEventListener('pointerdown', this.#onDocumentPointerdown, true)
    this.#typeahead.reset()
  }

  attributeChangedCallback(name: string, _old: string | null, next: string | null) {
    if (name === 'value') {
      const values = parseValueAttribute(next, this.multiple)
      if (values.join('\u0000') !== this.#values.join('\u0000'))
        this.#values = values
    }
    else if (name === 'multiple') {
      // `value` 属性可能先于 `multiple` 被解析（HTML 里的属性顺序），所以这里按新模式重新解析一遍。
      this.#values = this.multiple
        ? parseValueAttribute(this.getAttribute('value'), true)
        : this.#values.slice(0, 1)
      this.#reflectValue()
    }
    else if (name === 'open') {
      this.#applyOpen(next !== null)
    }
    else if (name === 'disabled' && next !== null && this.#open) {
      // 禁用后要收起：否则浮层一直挂着，而触发器已经不响应任何操作。
      this.removeAttribute('open')
    }
    this.sync()
  }

  formResetCallback() {
    this.#values = [...(this.#defaultValues ?? [])]
    this.#reflectValue()
    this.sync()
  }

  // -- 公开方法 ---------------------------------------------------------

  /** 请求展开 / 收起。会派发可取消的 `openchange`，被取消则保持原状。 */
  setOpen(next: boolean): boolean {
    if (next === this.#open || (next && this.disabled))
      return false
    const allowed = this.dispatchEvent(new CustomEvent<SelectOpenChangeDetail>('openchange', {
      bubbles: true,
      cancelable: true,
      detail: { open: next },
    }))
    if (allowed)
      this.toggleAttribute('open', next)
    return allowed && this.#open === next
  }

  /** 选中（多选时为切换）某个选项，和用户点击效果相同。 */
  select(value: string) {
    if (this.disabled)
      return
    const option = this.options.find(item => valueOf(item) === value)
    if (option && isDisabled(option))
      return

    let changed = true
    if (this.multiple) {
      this.#values = this.#values.includes(value)
        ? this.#values.filter(item => item !== value)
        : [...this.#values, value]
    }
    else if (this.#values[0] !== value) {
      this.#values = [value]
    }
    else {
      changed = false
    }

    if (option)
      this.#active = option
    if (changed) {
      this.#reflectValue()
      this.sync()
      this.dispatchEvent(new CustomEvent<SelectChangeDetail>('change', { bubbles: true, detail: { value: this.value } }))
    }
    if (this.closeOnSelect)
      this.setOpen(false)
    this.sync()
  }

  /** 把当前状态写到所有部件上。可重复调用，没有变化的属性不会被重写。 */
  sync() {
    if (!this.isConnected)
      return

    const trigger = this.trigger
    const listbox = this.listbox
    const options = this.options
    const disabled = this.disabled
    const open = this.#open
    const empty = this.#values.length === 0
    const state = open ? 'open' : 'closed'

    if (this.#active && (!options.includes(this.#active) || isDisabled(this.#active)))
      this.#active = null

    const labels = ownParts<HTMLElement>(this, 'unsc-select-label', ROOT)
    const labelIds = labels.map(label => ensureId(label, 'unsc-select-label')).join(' ') || null

    setAttr(this, 'data-state', state)
    setAttr(this, 'data-disabled', disabled && '')
    setAttr(this, 'data-placeholder', empty && '')

    if (listbox) {
      ensureId(listbox, 'unsc-select-options')
      setAttr(listbox, 'role', 'listbox')
      setAttr(listbox, 'aria-multiselectable', this.multiple && 'true')
      setAttr(listbox, 'aria-labelledby', labelIds)
      setAttr(listbox, 'data-state', state)
      setAttr(listbox, 'hidden', !open && '')
    }

    if (trigger) {
      ensureId(trigger, 'unsc-select-trigger')
      setAttr(trigger, 'role', 'combobox')
      setAttr(trigger, 'tabindex', disabled ? '-1' : '0')
      setAttr(trigger, 'aria-haspopup', 'listbox')
      setAttr(trigger, 'aria-expanded', String(open))
      setAttr(trigger, 'aria-controls', listbox?.id)
      setAttr(trigger, 'aria-labelledby', labelIds)
      setAttr(trigger, 'aria-disabled', disabled && 'true')
      setAttr(trigger, 'aria-activedescendant', open ? this.#active?.id : null)
      setAttr(trigger, 'data-state', state)
      setAttr(trigger, 'data-disabled', disabled && '')
      setAttr(trigger, 'data-placeholder', empty && '')
    }

    for (const option of options) {
      ensureId(option, 'unsc-select-option')
      const selected = this.#values.includes(valueOf(option))
      setAttr(option, 'role', 'option')
      setAttr(option, 'aria-selected', String(selected))
      setAttr(option, 'aria-disabled', isDisabled(option) && 'true')
      setAttr(option, 'data-state', selected ? 'selected' : 'unselected')
      setAttr(option, 'data-active', option === this.#active && '')
      setAttr(option, 'data-disabled', isDisabled(option) && '')
    }

    for (const group of ownParts<HTMLElement>(this, 'unsc-select-group', ROOT)) {
      setAttr(group, 'role', 'group')
      const title = Array.from(group.querySelectorAll<HTMLElement>('unsc-select-group-label'))
        .find(el => el.closest('unsc-select-group') === group)
      setAttr(group, 'aria-labelledby', title ? ensureId(title, 'unsc-select-group-label') : null)
    }

    const text = this.#displayText()
    for (const display of ownParts<UnscSelectValue>(this, 'unsc-select-value', ROOT)) {
      const content = empty ? (display.getAttribute('placeholder') ?? this.placeholder) : text(display)
      if (display.textContent !== content)
        display.textContent = content
      setAttr(display, 'data-placeholder', empty && '')
    }

    this.#syncForm()
  }

  // -- 内部实现 ---------------------------------------------------------

  #displayText() {
    const labels = this.selectedLabels
    const values = [...this.#values]
    return (display: UnscSelectValue) => this.formatValue
      ? this.formatValue(labels, values)
      : labels.join(display.getAttribute('separator') ?? ', ')
  }

  #reflectValue() {
    const next = this.#values.join(',')
    if (this.getAttribute('value') !== next)
      this.setAttribute('value', next)
  }

  #syncForm() {
    const internals = this.#internals
    const name = this.getAttribute('name')
    if (!internals || typeof internals.setFormValue !== 'function')
      return
    if (!name || this.#values.length === 0) {
      internals.setFormValue(null)
      return
    }
    const data = new FormData()
    for (const value of this.#values)
      data.append(name, value)
    internals.setFormValue(data)
  }

  #applyOpen(next: boolean) {
    if (next === this.#open)
      return
    this.#open = next
    this.#typeahead.reset()

    if (next) {
      // 展开时高亮落在已选中的项上，方向键从当前值继续走。
      const navigable = this.#navigable()
      this.#active = navigable.find(option => this.#values.includes(valueOf(option))) ?? null
      if (this.closeOnClickOutside)
        document.addEventListener('pointerdown', this.#onDocumentPointerdown, true)
    }
    else {
      // 收起时清掉高亮：重新展开应该回到选中项，而不是上次划到哪算哪。
      this.#active = null
      document.removeEventListener('pointerdown', this.#onDocumentPointerdown, true)
    }
  }

  #navigable() {
    return this.options.filter(option => !isDisabled(option) && isRendered(option))
  }

  #setActive(option: UnscSelectOption | null, scroll = false) {
    this.#active = option
    this.sync()
    if (scroll)
      option?.scrollIntoView?.({ block: 'nearest' })
  }

  #move(target: MoveTarget) {
    if (!this.#open) {
      // 收起状态下先展开。展开本身已经把高亮放到选中项上，所以不再移动一格；
      // 只有没有选中值时才按方向落在首尾。
      if (!this.setOpen(true))
        return
      if (this.#active)
        return this.#setActive(this.#active, true)
      target = target === 'previous' || target === 'last' ? 'last' : 'first'
    }

    const navigable = this.#navigable()
    if (navigable.length === 0)
      return
    const current = this.#active ? navigable.indexOf(this.#active) : -1
    const index = target === 'first'
      ? 0
      : target === 'last'
        ? navigable.length - 1
        : nextIndex(current, target === 'next' ? 1 : -1, navigable.length, this.loop)
    this.#setActive(navigable[index] ?? null, true)
  }

  #typeaheadKey(char: string): boolean {
    if (!this.#open && !this.setOpen(true))
      return false
    const navigable = this.#navigable()
    if (navigable.length === 0)
      return false
    const from = this.#active ? navigable.indexOf(this.#active) : -1
    const match = this.#typeahead.match(char, navigable, from)
    if (!match)
      return false
    this.#setActive(match, true)
    return true
  }

  #ownPart<T extends HTMLElement>(target: EventTarget | null, tag: string): T | null {
    const el = (target as Element | null)?.closest?.(tag) as T | null
    return el && el.parentElement?.closest(ROOT) === this ? el : null
  }

  #onClick = (event: MouseEvent) => {
    if (this.disabled)
      return
    const option = this.#ownPart<UnscSelectOption>(event.target, 'unsc-select-option')
    if (option) {
      if (!isDisabled(option))
        this.select(valueOf(option))
      return
    }
    if (this.#ownPart(event.target, 'unsc-select-trigger')) {
      this.setOpen(!this.#open)
      return
    }
    if (this.#ownPart(event.target, 'unsc-select-label'))
      this.trigger?.focus()
  }

  #onMousedown = (event: MouseEvent) => {
    // 点选项时不要把焦点从触发器上抢走 —— 焦点始终留在 combobox 上。
    if (this.#ownPart(event.target, 'unsc-select-options'))
      event.preventDefault()
  }

  #onPointermove = (event: Event) => {
    const option = this.#ownPart<UnscSelectOption>(event.target, 'unsc-select-option')
    if (option && !isDisabled(option) && option !== this.#active)
      this.#setActive(option)
  }

  #onDocumentPointerdown = (event: Event) => {
    const target = event.target as Node | null
    if (!target || this.contains(target))
      return
    // 浮层被移到别处（例如 body 下）时也算「内部」。
    if (this.listbox?.contains(target))
      return
    this.setOpen(false)
  }

  #onKeydown = (event: KeyboardEvent) => {
    if (this.disabled || !this.#ownPart(event.target, 'unsc-select-trigger'))
      return

    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault()
        // Alt+↓ 只展开不移动高亮，与原生 `<select>` 一致。
        if (event.altKey)
          this.setOpen(true)
        else
          this.#move('next')
        return
      case 'ArrowUp':
        event.preventDefault()
        if (event.altKey)
          this.setOpen(false)
        else
          this.#move('previous')
        return
      case 'Home':
        event.preventDefault()
        this.#move('first')
        return
      case 'End':
        event.preventDefault()
        this.#move('last')
        return
      case 'Enter':
      case ' ':
        event.preventDefault()
        if (!this.#open)
          this.setOpen(true)
        else if (this.#active)
          this.select(valueOf(this.#active))
        else
          this.setOpen(false)
        return
      case 'Escape':
        if (this.#open && this.closeOnEscape) {
          // 只收起浮层：阻止冒泡，外层的 `<unsc-modal>` 不会跟着关。
          event.preventDefault()
          event.stopPropagation()
          this.setOpen(false)
        }
        return
      case 'Tab':
        // 不阻止默认行为：焦点照常离开，只是顺手收起浮层。
        this.setOpen(false)
        return
    }

    // 只在命中选项时才吞掉按键，否则会挡住浏览器的原生快捷键。
    if (isTypeaheadKey(event) && this.#typeaheadKey(event.key))
      event.preventDefault()
  }
}

function normalize(value: SelectValue | undefined): string[] {
  if (value === null || value === undefined || value === '')
    return []
  return Array.isArray(value) ? value.map(String) : [String(value)]
}

/** `value` 属性：单选是一个值；多选时用逗号分隔多个值。 */
function parseValueAttribute(raw: string | null, multiple: boolean): string[] {
  if (raw === null || raw === '')
    return []
  if (!multiple)
    return [raw]
  return raw.split(',').map(item => item.trim()).filter(Boolean)
}

/** `<unsc-select-trigger>`：打开浮层的按钮，`role="combobox"`，焦点始终在它上面。 */
export class UnscSelectTrigger extends UnscPart {}

/**
 * `<unsc-select-value>`：回显选中项文字，未选中时显示占位文字。
 * 属性：`placeholder`（覆盖根节点的）、`separator`（多选分隔符，默认 `", "`）。
 */
export class UnscSelectValue extends UnscPart {}

/** `<unsc-select-options>`：选项列表浮层，`role="listbox"`。收起时带 `hidden`。 */
export class UnscSelectOptions extends UnscPart {}

/**
 * `<unsc-select-option>`：单个选项，`role="option"`。
 * 属性：`value`（必填）、`disabled`、`label`（回显 / 首字母跳转用的文字，默认取文本内容）。
 */
export class UnscSelectOption extends UnscPart {
  get value(): string {
    return this.getAttribute('value') ?? ''
  }

  set value(value: string) {
    this.setAttribute('value', value)
  }

  get disabled(): boolean {
    return this.hasAttribute('disabled')
  }

  set disabled(value: boolean) {
    this.toggleAttribute('disabled', value)
  }

  get label(): string {
    return (this.getAttribute('label') ?? this.textContent ?? '').trim()
  }

  set label(value: string) {
    this.setAttribute('label', value)
  }
}

/** `<unsc-select-label>`：可见标签，接到触发器与浮层的 `aria-labelledby`。点击会聚焦触发器。 */
export class UnscSelectLabel extends UnscPart {}

/** `<unsc-select-group>`：一组相关选项，`role="group"`。 */
export class UnscSelectGroup extends UnscPart {}

/** `<unsc-select-group-label>`：分组标题，接到分组的 `aria-labelledby`。 */
export class UnscSelectGroupLabel extends UnscPart {}
