import { ensureId, isDisabled, isRendered, nextIndex, ownParts, readBool, setAttr, UnscPart, upgradeProperty, valueOf } from './shared'

const ROOT = 'unsc-tabs'

export type TabsOrientation = 'horizontal' | 'vertical'
export type TabsActivationMode = 'automatic' | 'manual'

export interface TabsChangeDetail {
  value: string
}

/**
 * `<unsc-tabs>`：无样式标签页（Web Component 版）。
 *
 * 行为与 Vue 版 `<Tabs />` 一致：漫游 tabindex、方向键 / Home / End 导航、
 * 自动 / 手动激活、ARIA 双向连接、选中项被禁用或移除后回退到第一个可用标签。
 *
 * 所有部件都渲染在 light DOM 中，你的 CSS 可以直接选中它们。
 *
 * @example
 * ```html
 * <unsc-tabs value="account">
 *   <unsc-tab-list aria-label="设置">
 *     <unsc-tab value="account">账户</unsc-tab>
 *     <unsc-tab value="password">密码</unsc-tab>
 *   </unsc-tab-list>
 *   <unsc-tab-panel value="account">……</unsc-tab-panel>
 *   <unsc-tab-panel value="password">……</unsc-tab-panel>
 * </unsc-tabs>
 * ```
 *
 * @fires change - 选中项因用户操作改变后触发，`detail: { value }`
 */
export class UnscTabs extends HTMLElement {
  static observedAttributes = ['value', 'orientation', 'activation-mode']

  #value: string | null = null
  #observer = new MutationObserver(() => this.sync())

  constructor() {
    super()
    this.addEventListener('click', this.#onClick)
    this.addEventListener('keydown', this.#onKeydown)
  }

  /** 当前选中的标签值。 */
  get value(): string | null {
    return this.#value
  }

  set value(value: string | null) {
    this.#value = value === null || value === undefined ? null : String(value)
    this.sync()
  }

  get orientation(): TabsOrientation {
    return this.getAttribute('orientation') === 'vertical' ? 'vertical' : 'horizontal'
  }

  set orientation(value: TabsOrientation) {
    this.setAttribute('orientation', value)
  }

  get activationMode(): TabsActivationMode {
    return this.getAttribute('activation-mode') === 'manual' ? 'manual' : 'automatic'
  }

  set activationMode(value: TabsActivationMode) {
    this.setAttribute('activation-mode', value)
  }

  get loop(): boolean {
    return readBool(this, 'loop', true)
  }

  connectedCallback() {
    upgradeProperty(this, 'value')
    if (this.#value === null && this.hasAttribute('value'))
      this.#value = this.getAttribute('value')
    this.#observer.observe(this, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['value', 'disabled'],
    })
    this.sync()
  }

  disconnectedCallback() {
    this.#observer.disconnect()
  }

  attributeChangedCallback(name: string, _old: string | null, next: string | null) {
    if (name === 'value') {
      // 属性只作为初始值 / 外部赋值的通道，真正的状态在 `#value`。
      this.#value = next
    }
    this.sync()
  }

  /** 属于这一组的全部标签（文档顺序，已排除嵌套 tabs 中的）。 */
  get tabs(): UnscTab[] {
    return ownParts<UnscTab>(this, 'unsc-tab', ROOT)
  }

  get panels(): UnscTabPanel[] {
    return ownParts<UnscTabPanel>(this, 'unsc-tab-panel', ROOT)
  }

  /** 选中某个标签，`emit` 为 true 时派发 `change`。 */
  select(value: string, emit = true) {
    const tab = this.tabs.find(item => valueOf(item) === value)
    if (!tab || isDisabled(tab) || value === this.#value)
      return
    this.#value = value
    // 反射到属性上，方便 CSS / 框架读取。
    this.setAttribute('value', value)
    this.sync()
    if (emit)
      this.dispatchEvent(new CustomEvent<TabsChangeDetail>('change', { bubbles: true, detail: { value } }))
  }

  /** 把当前状态写到所有部件上。可以重复调用，没有变化的属性不会被重写。 */
  sync() {
    if (!this.isConnected)
      return

    const tabs = this.tabs
    const panels = this.panels
    const orientation = this.orientation

    // 选中项不存在或被禁用时回退到第一个可用标签 ——
    // 否则整组标签都会退出 Tab 序列，键盘用户再也进不来。
    const current = tabs.find(tab => valueOf(tab) === this.#value)
    if (!current || isDisabled(current)) {
      const fallback = tabs.find(tab => !isDisabled(tab))
      // 标签还没出现时（例如异步渲染）先保留值，等它出现。
      if (fallback || tabs.length > 0)
        this.#value = fallback ? valueOf(fallback) : null
    }

    setAttr(this, 'data-orientation', orientation)

    for (const list of ownParts<HTMLElement>(this, 'unsc-tab-list', ROOT)) {
      setAttr(list, 'role', 'tablist')
      setAttr(list, 'aria-orientation', orientation)
      setAttr(list, 'data-orientation', orientation)
    }

    for (const tab of tabs)
      ensureId(tab, 'unsc-tab')
    for (const panel of panels)
      ensureId(panel, 'unsc-tab-panel')

    for (const tab of tabs) {
      const selected = valueOf(tab) === this.#value
      const panel = panels.find(item => valueOf(item) === valueOf(tab))
      setAttr(tab, 'role', 'tab')
      setAttr(tab, 'tabindex', selected ? '0' : '-1')
      setAttr(tab, 'aria-selected', String(selected))
      setAttr(tab, 'aria-controls', panel?.id)
      setAttr(tab, 'aria-disabled', isDisabled(tab) && 'true')
      setAttr(tab, 'data-disabled', isDisabled(tab) && '')
      setAttr(tab, 'data-state', selected ? 'active' : 'inactive')
      setAttr(tab, 'data-orientation', orientation)
    }

    for (const panel of panels) {
      const selected = valueOf(panel) === this.#value
      const tab = tabs.find(item => valueOf(item) === valueOf(panel))
      setAttr(panel, 'role', 'tabpanel')
      setAttr(panel, 'tabindex', '0')
      setAttr(panel, 'aria-labelledby', tab?.id)
      setAttr(panel, 'data-state', selected ? 'active' : 'inactive')
      setAttr(panel, 'data-orientation', orientation)
      setAttr(panel, 'hidden', !selected && '')
    }

    for (const group of ownParts<HTMLElement>(this, 'unsc-tab-panels', ROOT))
      setAttr(group, 'data-orientation', orientation)
  }

  #ownTab(target: EventTarget | null): UnscTab | null {
    const tab = (target as Element | null)?.closest?.('unsc-tab') as UnscTab | null
    return tab && tab.parentElement?.closest(ROOT) === this ? tab : null
  }

  #onClick = (event: MouseEvent) => {
    const tab = this.#ownTab(event.target)
    if (tab)
      this.select(valueOf(tab))
  }

  #onKeydown = (event: KeyboardEvent) => {
    const tab = this.#ownTab(event.target)
    if (!tab)
      return

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      this.select(valueOf(tab))
      return
    }

    const vertical = this.orientation === 'vertical'
    const prev = vertical ? 'ArrowUp' : 'ArrowLeft'
    const next = vertical ? 'ArrowDown' : 'ArrowRight'
    const navigable = this.tabs.filter(item => !isDisabled(item) && isRendered(item))
    const from = navigable.indexOf(tab)

    let index: number
    if (event.key === prev)
      index = nextIndex(from, -1, navigable.length, this.loop)
    else if (event.key === next)
      index = nextIndex(from, 1, navigable.length, this.loop)
    else if (event.key === 'Home')
      index = 0
    else if (event.key === 'End')
      index = navigable.length - 1
    else
      return

    event.preventDefault()
    const target = navigable[index]
    if (!target)
      return
    target.focus()
    if (this.activationMode === 'automatic')
      this.select(valueOf(target))
  }
}

/** `<unsc-tab-list>`：标签容器，`role="tablist"`。 */
export class UnscTabList extends UnscPart {}

/** `<unsc-tab>`：单个标签，`role="tab"`。属性：`value`（必填）、`disabled`。 */
export class UnscTab extends UnscPart {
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
}

/** `<unsc-tab-panels>`：面板容器，纯布局用，可省略。 */
export class UnscTabPanels extends UnscPart {}

/** `<unsc-tab-panel>`：单个面板，`role="tabpanel"`。属性：`value`（必填）。 */
export class UnscTabPanel extends UnscPart {
  get value(): string {
    return this.getAttribute('value') ?? ''
  }

  set value(value: string) {
    this.setAttribute('value', value)
  }
}
