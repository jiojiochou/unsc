import { ensureId, isRendered, ownParts, readBool, setAttr, UnosPart } from './shared'

const ROOT = 'unos-modal'

export interface ModalOpenChangeDetail {
  open: boolean
}

// ---------------------------------------------------------------------------
// 焦点辅助
// ---------------------------------------------------------------------------

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
  'details',
  'embed',
  'object',
  'iframe',
  'audio[controls]',
  'video[controls]',
  '[contenteditable]:not([contenteditable="false"])',
].join(',')

/** 按 Tab 顺序返回 `container` 内用户实际能切换到的元素（排除隐藏、`inert`、`aria-hidden` 子树）。 */
export function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR))
    .filter(el => isRendered(el)
      && el.closest('[inert]') === null
      && el.closest('[aria-hidden="true"]') === null)
    .map((el, index) => ({ el, index, tabIndex: el.tabIndex }))
    .sort((a, b) => {
      if (a.tabIndex === b.tabIndex)
        return a.index - b.index
      if (a.tabIndex <= 0)
        return 1
      if (b.tabIndex <= 0)
        return -1
      return a.tabIndex - b.tabIndex
    })
    .map(entry => entry.el)
}

// ---------------------------------------------------------------------------
// 弹窗栈：嵌套时只有最上层响应 Escape / 焦点拉回
// ---------------------------------------------------------------------------

const modalStack: UnosModal[] = []

function pushModal(modal: UnosModal) {
  popModal(modal)
  modalStack.push(modal)
}

function popModal(modal: UnosModal) {
  const index = modalStack.indexOf(modal)
  if (index !== -1)
    modalStack.splice(index, 1)
}

function isTopModal(modal: UnosModal) {
  return modalStack[modalStack.length - 1] === modal
}

// ---------------------------------------------------------------------------
// body 滚动锁（引用计数：内层关闭时外层仍打开，不能提前解锁）
// ---------------------------------------------------------------------------

let scrollLockCount = 0
let previousOverflow = ''
let previousPaddingRight = ''

function lockBodyScroll() {
  if (++scrollLockCount > 1)
    return
  const body = document.body
  previousOverflow = body.style.overflow
  previousPaddingRight = body.style.paddingRight

  // `overflow: hidden` 会移除滚动条导致页面横移，用等宽的内边距补偿。
  const viewportWidth = document.documentElement.clientWidth
  const scrollbarWidth = window.innerWidth - viewportWidth
  if (viewportWidth > 0 && scrollbarWidth > 0) {
    const current = Number.parseFloat(window.getComputedStyle(body).paddingRight) || 0
    body.style.paddingRight = `${current + scrollbarWidth}px`
  }
  body.style.overflow = 'hidden'
}

function unlockBodyScroll() {
  if (scrollLockCount === 0 || --scrollLockCount > 0)
    return
  document.body.style.overflow = previousOverflow
  document.body.style.paddingRight = previousPaddingRight
}

// ---------------------------------------------------------------------------
// 背景隔离：`aria-modal` 并不在所有读屏里可靠，再给外部节点加 `aria-hidden`
// ---------------------------------------------------------------------------

const UNTOUCHED_TAGS = new Set(['SCRIPT', 'STYLE', 'LINK', 'TEMPLATE'])
let backgroundCount = 0
const hiddenNodes: { el: Element, previous: string | null }[] = []

function hideBackground(root: HTMLElement) {
  if (++backgroundCount > 1)
    return
  let node: HTMLElement | null = root
  while (node && node !== document.body) {
    const parent: HTMLElement | null = node.parentElement
    for (const sibling of Array.from(parent?.children ?? [])) {
      if (sibling === node || UNTOUCHED_TAGS.has(sibling.tagName))
        continue
      if (sibling.hasAttribute('aria-live') || sibling.getAttribute('aria-hidden') === 'true')
        continue
      hiddenNodes.push({ el: sibling, previous: sibling.getAttribute('aria-hidden') })
      sibling.setAttribute('aria-hidden', 'true')
    }
    node = parent
  }
}

function restoreBackground() {
  if (backgroundCount === 0 || --backgroundCount > 0)
    return
  for (const { el, previous } of hiddenNodes) {
    if (previous === null)
      el.removeAttribute('aria-hidden')
    else
      el.setAttribute('aria-hidden', previous)
  }
  hiddenNodes.length = 0
}

// ---------------------------------------------------------------------------
// <unos-modal>
// ---------------------------------------------------------------------------

/**
 * `<unos-modal>`：无样式对话框（Web Component 版）。
 *
 * 行为与 Vue 版 `<Modal />` 一致：焦点陷阱、Escape、点击遮罩关闭、滚动锁、
 * 背景 `aria-hidden`、关闭后还原焦点、嵌套弹窗栈。
 *
 * 关闭时默认加 `hidden`；写了 `animated` 则只加 `inert`，可见性交给你的 CSS 过渡。
 *
 * @example
 * ```html
 * <button onclick="document.querySelector('#pay').open = true">支付</button>
 *
 * <unos-modal id="pay">
 *   <unos-modal-overlay></unos-modal-overlay>
 *   <unos-modal-panel>
 *     <unos-modal-title>付款成功</unos-modal-title>
 *     <unos-modal-description>我们已经把订单详情发到你的邮箱。</unos-modal-description>
 *     <unos-modal-close>知道了</unos-modal-close>
 *   </unos-modal-panel>
 * </unos-modal>
 * ```
 *
 * @fires openchange - 打开状态即将改变时触发，`detail: { open }`。可 `preventDefault()` 阻止
 * @fires closed - 每次真实的「打开 → 关闭」之后触发一次
 */
export class UnosModal extends HTMLElement {
  static observedAttributes = ['open', 'animated']

  #active = false
  #locked = false
  #hidBackground = false
  #returnFocus: HTMLElement | null = null
  #observer = new MutationObserver(() => this.sync())

  constructor() {
    super()
    this.addEventListener('click', this.#onClick)
    this.addEventListener('keydown', this.#onKeydown)
  }

  get open(): boolean {
    return this.hasAttribute('open')
  }

  set open(value: boolean) {
    this.toggleAttribute('open', value)
  }

  get animated(): boolean {
    return this.hasAttribute('animated')
  }

  set animated(value: boolean) {
    this.toggleAttribute('animated', value)
  }

  get lockScroll(): boolean {
    return readBool(this, 'lock-scroll', true)
  }

  get inertBackground(): boolean {
    return readBool(this, 'inert-background', true)
  }

  get closeOnEscape(): boolean {
    return readBool(this, 'close-on-escape', true)
  }

  get closeOnOverlayClick(): boolean {
    return readBool(this, 'close-on-overlay-click', true)
  }

  connectedCallback() {
    this.#observer.observe(this, { childList: true, subtree: true })
    this.#update()
  }

  disconnectedCallback() {
    this.#observer.disconnect()
    // 打开状态下被移除：必须释放全局副作用，否则页面会一直锁着滚动。
    if (this.#active)
      this.#teardown(false)
  }

  attributeChangedCallback() {
    this.#update()
  }

  /** 请求打开 / 关闭。会派发可取消的 `openchange`，被取消则保持原状。 */
  setOpen(next: boolean): boolean {
    if (next === this.open)
      return false
    const allowed = this.dispatchEvent(new CustomEvent<ModalOpenChangeDetail>('openchange', {
      bubbles: true,
      cancelable: true,
      detail: { open: next },
    }))
    if (allowed)
      this.open = next
    return allowed
  }

  show() {
    return this.setOpen(true)
  }

  close() {
    return this.setOpen(false)
  }

  /** 把当前状态写到根节点和部件上。 */
  sync() {
    const open = this.open
    const state = open ? 'open' : 'closed'

    const titles = ownParts<HTMLElement>(this, 'unos-modal-title', ROOT)
    const descriptions = ownParts<HTMLElement>(this, 'unos-modal-description', ROOT)

    setAttr(this, 'role', 'dialog')
    setAttr(this, 'aria-modal', 'true')
    if (!this.hasAttribute('tabindex'))
      this.setAttribute('tabindex', '-1')
    setAttr(this, 'aria-labelledby', titles.map(el => ensureId(el, 'unos-modal-title')).join(' ') || null)
    setAttr(this, 'aria-describedby', descriptions.map(el => ensureId(el, 'unos-modal-description')).join(' ') || null)
    setAttr(this, 'data-state', state)
    setAttr(this, 'hidden', !open && !this.animated && '')
    setAttr(this, 'inert', !open && this.animated && '')

    const parts = ownParts<HTMLElement>(
      this,
      'unos-modal-overlay, unos-modal-panel, unos-modal-title, unos-modal-description, unos-modal-content, unos-modal-close',
      ROOT,
    )
    for (const part of parts)
      setAttr(part, 'data-state', state)

    for (const button of ownParts<HTMLElement>(this, 'unos-modal-close', ROOT)) {
      setAttr(button, 'role', 'button')
      if (!button.hasAttribute('tabindex'))
        button.setAttribute('tabindex', '0')
    }
  }

  #update() {
    this.sync()
    if (!this.isConnected)
      return
    if (this.open && !this.#active)
      this.#setup()
    else if (!this.open && this.#active)
      this.#teardown(true)
  }

  #setup() {
    this.#active = true
    const focused = document.activeElement
    this.#returnFocus = focused instanceof HTMLElement && !this.contains(focused) ? focused : null

    pushModal(this)
    this.#locked = this.lockScroll
    this.#hidBackground = this.inertBackground
    if (this.#locked)
      lockBodyScroll()
    if (this.#hidBackground)
      hideBackground(this)
    document.addEventListener('keydown', this.#onDocumentKeydown)
    document.addEventListener('focusin', this.#onDocumentFocusin)

    this.#focusInitial()
  }

  #teardown(emit: boolean) {
    this.#active = false
    popModal(this)
    // 按 setup 时的配置成对释放：打开期间改了 `lock-scroll` 等属性也不会让引用计数错位。
    if (this.#locked)
      unlockBodyScroll()
    if (this.#hidBackground)
      restoreBackground()
    this.#locked = false
    this.#hidBackground = false
    document.removeEventListener('keydown', this.#onDocumentKeydown)
    document.removeEventListener('focusin', this.#onDocumentFocusin)

    const target = this.#returnFocus
    this.#returnFocus = null
    if (target?.isConnected)
      target.focus()
    if (emit)
      this.dispatchEvent(new CustomEvent('closed', { bubbles: true }))
  }

  #focusInitial() {
    const selector = this.getAttribute('initial-focus')
    const preferred = selector ? this.querySelector<HTMLElement>(selector) : null
    const target = preferred ?? getFocusableElements(this)[0] ?? this
    target.focus()
  }

  #isOwn(target: EventTarget | null, tag: string): Element | null {
    const el = (target as Element | null)?.closest?.(tag) ?? null
    return el && el.parentElement?.closest(ROOT) === this ? el : null
  }

  #isCloseTrigger(target: EventTarget | null) {
    return this.#isOwn(target, 'unos-modal-close') ?? this.#isOwn(target, '[data-modal-close]')
  }

  #onClick = (event: MouseEvent) => {
    if (!this.open)
      return
    if (this.#isCloseTrigger(event.target)) {
      this.setOpen(false)
      return
    }
    // 只认遮罩自身：点在遮罩里的子元素上不算。
    const target = event.target as Element | null
    if (this.closeOnOverlayClick && target?.localName === 'unos-modal-overlay' && this.#isOwn(target, 'unos-modal-overlay'))
      this.setOpen(false)
  }

  #onKeydown = (event: KeyboardEvent) => {
    if (!this.open)
      return

    if ((event.key === 'Enter' || event.key === ' ') && this.#isOwn(event.target, 'unos-modal-close') === event.target) {
      event.preventDefault()
      this.setOpen(false)
      return
    }

    if (event.key !== 'Tab' || !isTopModal(this))
      return

    const focusable = getFocusableElements(this)
    if (focusable.length === 0) {
      event.preventDefault()
      this.focus()
      return
    }
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    const current = document.activeElement
    if (event.shiftKey && (current === first || current === this)) {
      event.preventDefault()
      last.focus()
    }
    else if (!event.shiftKey && current === last) {
      event.preventDefault()
      first.focus()
    }
  }

  #onDocumentKeydown = (event: KeyboardEvent) => {
    // 内层组件（例如展开中的 select）已经处理过 Escape 时不再关闭弹窗。
    if (event.key !== 'Escape' || event.defaultPrevented || !isTopModal(this) || !this.closeOnEscape)
      return
    event.preventDefault()
    this.setOpen(false)
  }

  #onDocumentFocusin = (event: FocusEvent) => {
    if (!isTopModal(this))
      return
    const target = event.target as Node | null
    if (target && !this.contains(target))
      this.#focusInitial()
  }
}

/** `<unos-modal-overlay>`：遮罩层。点击遮罩自身（不含子元素）关闭。 */
export class UnosModalOverlay extends UnosPart {}

/** `<unos-modal-panel>`：可见的弹窗主体。 */
export class UnosModalPanel extends UnosPart {}

/** `<unos-modal-title>`：标题，自动接到根节点的 `aria-labelledby`。 */
export class UnosModalTitle extends UnosPart {}

/** `<unos-modal-description>`：描述，自动接到根节点的 `aria-describedby`。 */
export class UnosModalDescription extends UnosPart {}

/** `<unos-modal-content>`：内容容器。 */
export class UnosModalContent extends UnosPart {}

/**
 * `<unos-modal-close>`：关闭按钮，`role="button"`，支持 Enter / Space。
 * 想用原生 `<button>` 的话，在弹窗内任意元素上写 `data-modal-close` 属性即可。
 */
export class UnosModalClose extends UnosPart {}
