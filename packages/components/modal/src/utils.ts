// ---------------------------------------------------------------------------
// 焦点辅助函数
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

function isRendered(el: HTMLElement) {
  const style = window.getComputedStyle(el)
  return style.visibility !== 'hidden' && style.display !== 'none'
}

/**
 * 按浏览器处理 Tab 的方式排列候选元素：先按升序排列正数 `tabindex`，
 * 再按文档顺序排列其余元素。数值相同时回退到文档顺序，确保排序稳定。
 */
function sortByTabOrder(elements: HTMLElement[]): HTMLElement[] {
  return elements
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

/**
 * 按 Tab 顺序返回 `container` 内用户实际可以切换到的所有元素。
 * CSS 隐藏的元素，以及位于 `inert` / `aria-hidden="true"` 子树下的元素都会排除，
 * 浏览器也会跳过它们。
 */
export function getFocusableElements(container: HTMLElement): HTMLElement[] {
  const candidates = Array.from(
    container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
  ).filter(el =>
    isRendered(el)
    && el.closest('[inert]') === null
    && el.closest('[aria-hidden="true"]') === null,
  )

  return sortByTabOrder(candidates)
}

// ---------------------------------------------------------------------------
// 弹窗栈
//
// 嵌套弹窗都监听 `document`，没有弹窗栈时，所有打开的弹窗都会响应同一次 Escape 按键。
// 只有最上层的弹窗应该响应。
// ---------------------------------------------------------------------------

const modalStack: symbol[] = []

export function pushModal(token: symbol) {
  popModal(token)
  modalStack.push(token)
}

export function popModal(token: symbol) {
  const index = modalStack.indexOf(token)
  if (index !== -1)
    modalStack.splice(index, 1)
}

export function isTopModal(token: symbol) {
  return modalStack[modalStack.length - 1] === token
}

// ---------------------------------------------------------------------------
// body 滚动锁定
//
// 使用引用计数：嵌套弹窗中，内层关闭时外层仍打开，因此不能解锁页面滚动。
// ---------------------------------------------------------------------------

let scrollLockCount = 0
let previousOverflow = ''
let previousPaddingRight = ''

export function lockBodyScroll() {
  scrollLockCount++
  if (scrollLockCount > 1)
    return

  const body = document.body
  previousOverflow = body.style.overflow
  previousPaddingRight = body.style.paddingRight

  // `overflow: hidden` 会移除滚动条，使整个页面横向偏移。
  // 给 body 增加与被移除滚动条等宽的内边距进行补偿。
  const viewportWidth = document.documentElement.clientWidth
  const scrollbarWidth = window.innerWidth - viewportWidth
  if (viewportWidth > 0 && scrollbarWidth > 0) {
    const current = Number.parseFloat(window.getComputedStyle(body).paddingRight) || 0
    body.style.paddingRight = `${current + scrollbarWidth}px`
  }

  body.style.overflow = 'hidden'
}

export function unlockBodyScroll() {
  if (scrollLockCount === 0)
    return

  scrollLockCount--
  if (scrollLockCount > 0)
    return

  document.body.style.overflow = previousOverflow
  document.body.style.paddingRight = previousPaddingRight
  previousOverflow = ''
  previousPaddingRight = ''
}

// ---------------------------------------------------------------------------
// 背景隔离
//
// 仅使用 `aria-modal="true"` 在所有环境中都不可靠，因此弹窗打开时还要将外部元素标记为
// `aria-hidden`，防止读屏软件的虚拟光标移动到背后的页面。
// ---------------------------------------------------------------------------

const UNTOUCHED_TAGS = new Set(['SCRIPT', 'STYLE', 'LINK', 'TEMPLATE'])

let backgroundCount = 0
const hiddenNodes: { el: Element, previous: string | null }[] = []

function hideSiblingsOf(child: Element) {
  const parent = child.parentElement
  if (!parent)
    return

  for (const sibling of Array.from(parent.children)) {
    if (sibling === child || UNTOUCHED_TAGS.has(sibling.tagName))
      continue
    // 保留动态区域的播报能力，也不与其他管理者争用已经隐藏的节点。
    if (sibling.hasAttribute('aria-live') || sibling.getAttribute('aria-hidden') === 'true')
      continue

    hiddenNodes.push({ el: sibling, previous: sibling.getAttribute('aria-hidden') })
    sibling.setAttribute('aria-hidden', 'true')
  }
}

export function hideBackground(root: HTMLElement) {
  backgroundCount++
  if (backgroundCount > 1)
    return

  // 一直向上遍历到 <body>，隐藏每一层的兄弟节点——弹窗可能深层渲染在树中，
  // 而不是通过 Teleport 传送出去。
  let node: HTMLElement | null = root
  while (node && node !== document.body) {
    hideSiblingsOf(node)
    node = node.parentElement
  }
}

export function restoreBackground() {
  if (backgroundCount === 0)
    return

  backgroundCount--
  if (backgroundCount > 0)
    return

  for (const { el, previous } of hiddenNodes) {
    if (previous === null)
      el.removeAttribute('aria-hidden')
    else
      el.setAttribute('aria-hidden', previous)
  }
  hiddenNodes.length = 0
}
