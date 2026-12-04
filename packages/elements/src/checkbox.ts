import { ensureId, setAttr, UnscPart, upgradeProperty } from './shared'

const ROOT = 'unsc-checkbox'
const GROUP = 'unsc-checkbox-group'

export type CheckboxCheckedState = boolean | 'indeterminate'

export interface CheckboxChangeDetail {
  checked: boolean
  value: string
}

/** 与 Vue 版一致：留在布局里以便表单校验聚焦，但看不见也点不到。 */
const BUBBLE_INPUT_STYLE = 'position:absolute;width:1px;height:1px;margin:0;padding:0;opacity:0;overflow:hidden;pointer-events:none;clip:rect(0 0 0 0)'

/**
 * `<unsc-checkbox>`：无样式复选框（Web Component 版）。
 *
 * 行为与 Vue 版 `<Checkbox />` 一致：
 *
 * - `role="checkbox"`，`aria-checked` 为 `true` / `false` / `mixed`
 * - 只有 Space 切换，Enter 不切换
 * - `checked` / `indeterminate` 属性只是初始值（与原生 `<input>` 相同），
 *   用户操作后以 `.checked` / `.indeterminate` 属性为准，表单重置时回到初始值
 * - 写了 `name`（或所在分组写了）时渲染隐藏的原生 `<input type="checkbox">` 参与表单提交与 `required` 校验
 *
 * 自定义元素不能被 `<label>` 关联，所以包在 `<label>` 里时由组件自己处理：
 * 点击标签文字会切换，并把标签接到 `aria-labelledby` 上作为可访问名称。
 *
 * @example
 * ```html
 * <label>
 *   <unsc-checkbox name="agree" required>
 *     <unsc-checkbox-indicator>✓</unsc-checkbox-indicator>
 *   </unsc-checkbox>
 *   我已阅读并同意用户协议
 * </label>
 * ```
 *
 * @fires change - 用户操作改变状态后触发，`detail: { checked, value }`
 */
export class UnscCheckbox extends HTMLElement {
  static observedAttributes = ['checked', 'indeterminate', 'disabled', 'value', 'name', 'required']

  /** `null` 表示还没被用户或脚本改过，状态跟随属性。 */
  #state: CheckboxCheckedState | null = null
  #input: HTMLInputElement | null = null
  #form: HTMLFormElement | null = null
  #label: HTMLLabelElement | null = null
  #observer = new MutationObserver(() => this.sync())

  constructor() {
    super()
    this.addEventListener('click', this.#onClick)
    this.addEventListener('keydown', this.#onKeydown)
  }

  get checked(): boolean {
    return this.#current() === true
  }

  set checked(value: boolean) {
    this.#state = Boolean(value)
    this.sync()
  }

  get indeterminate(): boolean {
    return this.#current() === 'indeterminate'
  }

  set indeterminate(value: boolean) {
    if (value)
      this.#state = 'indeterminate'
    else if (this.#current() === 'indeterminate')
      this.#state = false
    this.sync()
  }

  /** 随表单提交的值，也是在分组里的标识。默认 `on`，与原生复选框一致。 */
  get value(): string {
    return this.getAttribute('value') ?? 'on'
  }

  set value(value: string) {
    this.setAttribute('value', value)
  }

  /** 自身或所在分组被禁用。 */
  get disabled(): boolean {
    return this.hasAttribute('disabled') || Boolean(this.group?.hasAttribute('disabled'))
  }

  set disabled(value: boolean) {
    this.toggleAttribute('disabled', Boolean(value))
  }

  /** 表单字段名，自身的优先，其次是所在分组的。 */
  get name(): string | null {
    return this.getAttribute('name') ?? this.group?.getAttribute('name') ?? null
  }

  /** 所属分组（跳过自身，取最近的一层）。 */
  get group(): HTMLElement | null {
    return this.parentElement?.closest<HTMLElement>(GROUP) ?? null
  }

  #initial(): CheckboxCheckedState {
    if (this.hasAttribute('indeterminate'))
      return 'indeterminate'
    return this.hasAttribute('checked')
  }

  #current(): CheckboxCheckedState {
    return this.#state ?? this.#initial()
  }

  connectedCallback() {
    for (const prop of ['checked', 'indeterminate', 'disabled', 'value'])
      upgradeProperty(this, prop)

    this.#form = this.closest('form')
    this.#form?.addEventListener('reset', this.#onReset)
    this.#label = this.closest('label')
    this.#label?.addEventListener('click', this.#onLabelClick)

    this.#observer.observe(this, { childList: true, subtree: true })
    this.sync()
  }

  disconnectedCallback() {
    this.#observer.disconnect()
    this.#form?.removeEventListener('reset', this.#onReset)
    this.#label?.removeEventListener('click', this.#onLabelClick)
    this.#form = null
    this.#label = null
  }

  attributeChangedCallback() {
    this.sync()
  }

  /** 切换状态并派发 `change`。部分选中 → 勾选。 */
  toggle() {
    if (this.disabled)
      return
    const current = this.#current()
    this.#state = current === 'indeterminate' ? true : !current
    this.sync()
    this.dispatchEvent(new CustomEvent<CheckboxChangeDetail>('change', {
      bubbles: true,
      detail: { checked: this.checked, value: this.value },
    }))
  }

  /** 把当前状态写到自身与部件上。可以重复调用，没有变化的属性不会被重写。 */
  sync() {
    if (!this.isConnected)
      return

    const state = this.#current()
    const disabled = this.disabled
    // 分组里的「必填」是「至少选一个」，原生 required 表达不了，只对单独使用的复选框生效。
    const required = this.hasAttribute('required') && !this.group
    const dataState = state === 'indeterminate' ? 'indeterminate' : state ? 'checked' : 'unchecked'

    setAttr(this, 'role', 'checkbox')
    setAttr(this, 'aria-checked', state === 'indeterminate' ? 'mixed' : String(state))
    setAttr(this, 'aria-disabled', disabled && 'true')
    setAttr(this, 'aria-required', required && 'true')
    setAttr(this, 'tabindex', disabled ? null : '0')
    setAttr(this, 'data-state', dataState)
    setAttr(this, 'data-disabled', disabled && '')

    if (this.#label && !this.hasAttribute('aria-label') && !this.hasAttribute('aria-labelledby'))
      this.setAttribute('aria-labelledby', ensureId(this.#label, 'unsc-checkbox-label'))

    for (const indicator of this.querySelectorAll<HTMLElement>('unsc-checkbox-indicator')) {
      if (indicator.closest(ROOT) !== this)
        continue
      setAttr(indicator, 'aria-hidden', 'true')
      setAttr(indicator, 'data-state', dataState)
      setAttr(indicator, 'data-disabled', disabled && '')
      setAttr(indicator, 'hidden', state === false && !indicator.hasAttribute('force-mount') && '')
    }

    this.#syncInput(state, disabled, required)
  }

  #syncInput(state: CheckboxCheckedState, disabled: boolean, required: boolean) {
    const name = this.name
    if (!name) {
      this.#input?.remove()
      this.#input = null
      return
    }

    if (!this.#input) {
      const input = document.createElement('input')
      input.type = 'checkbox'
      input.tabIndex = -1
      input.setAttribute('data-unsc-checkbox-input', '')
      input.setAttribute('aria-hidden', 'true')
      input.setAttribute('style', BUBBLE_INPUT_STYLE)
      // 浏览器聚焦它来显示校验提示时，把焦点转给真正的复选框。
      input.addEventListener('focus', () => this.focus())
      this.#input = input
    }
    const input = this.#input
    if (input.parentElement !== this)
      this.append(input)

    setAttr(input, 'name', name)
    setAttr(input, 'value', this.value)
    input.checked = state === true
    input.indeterminate = state === 'indeterminate'
    input.disabled = disabled
    input.required = required
  }

  #onClick = (event: MouseEvent) => {
    // 隐藏 input 收到的转发点击不算用户操作。
    if (event.target === this.#input)
      return
    // 阻止外层 `<label>` 的激活行为：否则它会把点击转发给隐藏 input，冒泡回来再切换一次。
    event.preventDefault()
    this.toggle()
  }

  #onLabelClick = (event: MouseEvent) => {
    // 点在复选框自身上时由 `#onClick` 处理。
    if (this.contains(event.target as Node))
      return
    // 标签里还有别的交互元素（链接等）时不抢它的点击。
    if ((event.target as Element | null)?.closest?.('a, button, input, select, textarea'))
      return
    event.preventDefault()
    this.focus()
    this.toggle()
  }

  #onKeydown = (event: KeyboardEvent) => {
    if (event.target !== this)
      return
    // WAI-ARIA：复选框只响应 Space，Enter 留给表单提交等外部逻辑。
    if (event.key === 'Enter') {
      event.preventDefault()
      return
    }
    if (event.key === ' ') {
      // 阻止页面滚动。
      event.preventDefault()
      this.toggle()
    }
  }

  #onReset = () => {
    // 浏览器会重置隐藏 input，但组件自己的状态要手动回到初始值。
    this.#state = null
    // 等浏览器重置完隐藏 input 之后再同步，否则会被它覆盖。
    queueMicrotask(() => this.sync())
  }
}

/**
 * `<unsc-checkbox-group>`：一组复选框，`role="group"`。
 *
 * - `name` 被组内复选框共享，`disabled` 禁用整组
 * - `.value` 读写组内勾选项的值（文档顺序）
 * - 组内复选框的 `change` 会冒泡到这里，监听后读 `.value` 即可
 *
 * @example
 * ```html
 * <unsc-checkbox-group name="channels" aria-label="通知方式">
 *   <label><unsc-checkbox value="email" checked></unsc-checkbox>邮件</label>
 *   <label><unsc-checkbox value="sms"></unsc-checkbox>短信</label>
 * </unsc-checkbox-group>
 * ```
 */
export class UnscCheckboxGroup extends HTMLElement {
  static observedAttributes = ['disabled', 'name']

  get disabled(): boolean {
    return this.hasAttribute('disabled')
  }

  set disabled(value: boolean) {
    this.toggleAttribute('disabled', Boolean(value))
  }

  /** 属于这一组的复选框（文档顺序，已排除嵌套分组中的）。 */
  get checkboxes(): UnscCheckbox[] {
    return Array.from(this.querySelectorAll<UnscCheckbox>(ROOT))
      .filter(el => el.parentElement?.closest(GROUP) === this)
  }

  get value(): string[] {
    return this.checkboxes.filter(box => box.checked).map(box => box.value)
  }

  set value(values: string[]) {
    const set = new Set((values ?? []).map(String))
    for (const box of this.checkboxes)
      box.checked = set.has(box.getAttribute('value') ?? 'on')
  }

  connectedCallback() {
    upgradeProperty(this, 'value')
    upgradeProperty(this, 'disabled')
    this.sync()
  }

  attributeChangedCallback() {
    this.sync()
  }

  sync() {
    if (!this.isConnected)
      return
    setAttr(this, 'role', 'group')
    setAttr(this, 'aria-disabled', this.disabled && 'true')
    setAttr(this, 'data-disabled', this.disabled && '')
    // 禁用与 name 继承自分组，变化时要让组内复选框重新同步。
    for (const box of this.checkboxes)
      box.sync?.()
  }
}

/** `<unsc-checkbox-indicator>`：勾选标记，未勾选时 `hidden`（写 `force-mount` 则保留，用 `data-state` 控制）。 */
export class UnscCheckboxIndicator extends UnscPart {}
