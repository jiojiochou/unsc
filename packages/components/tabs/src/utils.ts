import type { TabRecord } from './context'

/**
 * 按文档顺序排列标签。
 *
 * 注册顺序取决于子组件的挂载顺序，`v-for` 中途插入的标签会排在数组末尾，
 * 而方向键必须走视觉上的先后顺序，所以每次注册后都重新按 DOM 位置排序。
 */
export function sortByDocumentOrder(records: TabRecord[]): TabRecord[] {
  return [...records].sort((a, b) => {
    const position = a.el.compareDocumentPosition(b.el)
    if (position & Node.DOCUMENT_POSITION_FOLLOWING)
      return -1
    if (position & Node.DOCUMENT_POSITION_PRECEDING)
      return 1
    return 0
  })
}

function isRendered(el: HTMLElement) {
  const style = window.getComputedStyle(el)
  return style.visibility !== 'hidden' && style.display !== 'none'
}

/**
 * 键盘可以移动到的标签：跳过禁用的，也跳过被 CSS 隐藏的
 * （例如响应式布局里折叠掉的那些，浏览器同样不会让焦点落在上面）。
 */
export function navigableTabs(records: TabRecord[]): TabRecord[] {
  return records.filter(record => !record.disabled && isRendered(record.el))
}

/**
 * 从 `from` 出发按 `step` 移动一格。
 *
 * `from` 为 `-1`（焦点不在任何标签上）时回到第一个，
 * 走到两端时根据 `loop` 决定绕回另一端还是停在原地。
 */
export function nextIndex(from: number, step: number, length: number, loop: boolean): number {
  if (length === 0)
    return -1
  if (from === -1)
    return 0

  const target = from + step
  if (target < 0)
    return loop ? length - 1 : 0
  if (target >= length)
    return loop ? 0 : length - 1
  return target
}
