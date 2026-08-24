import type { SelectOptionRecord } from './context'

/**
 * 按文档顺序排列选项。
 *
 * 注册顺序取决于子组件的挂载顺序，`v-for` 中途插入的选项会排在数组末尾，
 * 而方向键必须走视觉上的先后顺序，所以每次注册后都重新按 DOM 位置排序。
 */
export function sortByDocumentOrder(records: SelectOptionRecord[]): SelectOptionRecord[] {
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
 * 键盘可以高亮的选项：跳过禁用的，也跳过被 CSS 隐藏的
 * （例如搜索过滤后隐藏掉的那些，视觉上不存在的选项不该被方向键选中）。
 */
export function navigableOptions(records: SelectOptionRecord[]): SelectOptionRecord[] {
  return records.filter(record => !record.disabled && isRendered(record.el))
}

/**
 * 从 `from` 出发按 `step` 移动一格。
 *
 * `from` 为 `-1`（当前没有高亮项）时回到第一个，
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

/**
 * 从 vnode 树中取出纯文本。
 *
 * `<SelectValue />` 要回显选中项的文字，首字母跳转也要拿它来匹配，
 * 但选项内容是任意插槽，只能自己遍历子节点收集文本。
 */
export function textFromVNodes(nodes: unknown): string {
  if (nodes === null || nodes === undefined || typeof nodes === 'boolean')
    return ''
  if (typeof nodes === 'string' || typeof nodes === 'number')
    return String(nodes)
  if (Array.isArray(nodes))
    return nodes.map(textFromVNodes).join('')

  const vnode = nodes as { children?: unknown }
  if (typeof vnode === 'object' && 'children' in vnode)
    return textFromVNodes(vnode.children)

  return ''
}

/**
 * 首字母跳转（typeahead）。
 *
 * 连续按键会累积成一个查询串（「s」「h」→「sh」），停顿一段时间后重新开始，
 * 与原生 `<select>` 的行为一致。同一个字符连按则视为在首字母相同的选项间循环。
 */
export function createTypeahead(timeout = 500) {
  let query = ''
  let timer: ReturnType<typeof setTimeout> | undefined

  function reset() {
    query = ''
    if (timer !== undefined) {
      clearTimeout(timer)
      timer = undefined
    }
  }

  /**
   * 累积字符并返回匹配的选项。
   *
   * `from` 是当前高亮项在 `records` 中的下标，用于从它之后开始找 ——
   * 这样重复按同一个字符才能在候选项之间依次循环。
   */
  function match(
    char: string,
    records: SelectOptionRecord[],
    from: number,
  ): SelectOptionRecord | undefined {
    if (timer !== undefined)
      clearTimeout(timer)
    timer = setTimeout(reset, timeout)

    query += char.toLowerCase()

    // 同一个字符连按：在所有以它开头的选项之间循环，而不是死守第一个。
    const repeated = query.length > 1 && query.split('').every(item => item === query[0])
    const needle = repeated ? query[0] : query

    // 从当前高亮项之后开始绕一圈。
    const start = from === -1 ? 0 : from + 1
    const rotated = [...records.slice(start), ...records.slice(0, start)]

    // 累积查询（非重复按键）时把当前高亮项排在最前：「s」已经选中了 Shanghai，
    // 接着按「h」应该还留在它上面，而不是跳到下一个 sh 开头的选项。
    if (query.length > 1 && !repeated && from !== -1)
      rotated.unshift(records[from])

    return rotated.find(record => record.label.trim().toLowerCase().startsWith(needle))
  }

  return { match, reset }
}
