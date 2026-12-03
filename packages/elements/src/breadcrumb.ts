import { setAttr, UnscPart } from './shared'

const ROOT = 'unsc-breadcrumb'

/** 只处理属于这个根节点自己的部件，跳过嵌套的面包屑（实际很少见，但保持与其他组件一致）。 */
function ownParts(root: HTMLElement, selector: string): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(selector))
    .filter(el => el.closest(ROOT) === root)
}

/**
 * `<unsc-breadcrumb>`：无样式面包屑导航（Web Component 版）。
 *
 * 自定义元素没法直接成为 `<nav>` / `<ol>` / `<li>`，所以用 ARIA role 补上同样的语义：
 *
 * - 根节点 `role="navigation"`，没写名称时默认 `aria-label="面包屑"`
 * - `<unsc-breadcrumb-list>` → `role="list"`，`<unsc-breadcrumb-item>` → `role="listitem"`
 * - `<unsc-breadcrumb-page>` → `aria-current="page"`
 * - 分隔符与省略号对辅助技术隐藏
 *
 * 链接请直接用原生 `<a>` 放在 item 里，键盘、右键菜单、中键新标签页都由浏览器负责。
 *
 * @example
 * ```html
 * <unsc-breadcrumb>
 *   <unsc-breadcrumb-list>
 *     <unsc-breadcrumb-item><a href="/">首页</a></unsc-breadcrumb-item>
 *     <unsc-breadcrumb-separator></unsc-breadcrumb-separator>
 *     <unsc-breadcrumb-item><unsc-breadcrumb-page>文档</unsc-breadcrumb-page></unsc-breadcrumb-item>
 *   </unsc-breadcrumb-list>
 * </unsc-breadcrumb>
 * ```
 */
export class UnscBreadcrumb extends HTMLElement {
  static observedAttributes = ['separator', 'aria-label', 'aria-labelledby']

  #observer = new MutationObserver(() => this.sync())

  /** 空的 `<unsc-breadcrumb-separator>` 显示的文字，默认 `/`。 */
  get separator(): string {
    return this.getAttribute('separator') ?? '/'
  }

  set separator(value: string) {
    this.setAttribute('separator', value)
  }

  connectedCallback() {
    this.#observer.observe(this, { childList: true, subtree: true })
    this.sync()
  }

  disconnectedCallback() {
    this.#observer.disconnect()
  }

  attributeChangedCallback() {
    this.sync()
  }

  /** 把语义写到所有部件上。可以重复调用，没有变化的属性不会被重写。 */
  sync() {
    if (!this.isConnected)
      return

    setAttr(this, 'role', 'navigation')
    // 页面上通常不止一个导航地标，没有名称时读屏分不清是哪个。
    if (!this.hasAttribute('aria-labelledby') && !this.hasAttribute('aria-label'))
      this.setAttribute('aria-label', '面包屑')

    for (const list of ownParts(this, 'unsc-breadcrumb-list'))
      setAttr(list, 'role', 'list')

    for (const item of ownParts(this, 'unsc-breadcrumb-item'))
      setAttr(item, 'role', 'listitem')

    for (const page of ownParts(this, 'unsc-breadcrumb-page'))
      setAttr(page, 'aria-current', 'page')

    for (const el of ownParts(this, 'unsc-breadcrumb-separator, unsc-breadcrumb-ellipsis')) {
      setAttr(el, 'role', 'presentation')
      setAttr(el, 'aria-hidden', 'true')
    }

    // 只填充用户没写内容的分隔符；写过内容（例如 SVG 图标）的保持原样。
    // 用 `data-auto` 记住哪些是我们填的，`separator` 改变时才能跟着更新。
    for (const sep of ownParts(this, 'unsc-breadcrumb-separator')) {
      const auto = sep.hasAttribute('data-auto')
      if (sep.childNodes.length === 0 || auto) {
        if (sep.textContent !== this.separator)
          sep.textContent = this.separator
        setAttr(sep, 'data-auto', '')
      }
    }

    for (const ellipsis of ownParts(this, 'unsc-breadcrumb-ellipsis')) {
      if (ellipsis.childNodes.length === 0)
        ellipsis.textContent = '…'
    }
  }
}

/** `<unsc-breadcrumb-list>`：`role="list"`。 */
export class UnscBreadcrumbList extends UnscPart {}

/** `<unsc-breadcrumb-item>`：`role="listitem"`，里面放 `<a>` 或 `<unsc-breadcrumb-page>`。 */
export class UnscBreadcrumbItem extends UnscPart {}

/** `<unsc-breadcrumb-page>`：当前页，`aria-current="page"`。 */
export class UnscBreadcrumbPage extends UnscPart {}

/** `<unsc-breadcrumb-separator>`：分隔符，为空时填入根节点的 `separator`。 */
export class UnscBreadcrumbSeparator extends UnscPart {}

/** `<unsc-breadcrumb-ellipsis>`：折叠层级的占位，为空时填入 `…`。 */
export class UnscBreadcrumbEllipsis extends UnscPart {}
