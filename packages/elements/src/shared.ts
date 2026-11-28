// ---------------------------------------------------------------------------
// 通用辅助函数
//
// 与 `@unos/components` 中的实现保持一致，但这里不依赖 Vue，
// 所以单独复制一份，保证 `@unos/elements` 零依赖。
// ---------------------------------------------------------------------------

let uid = 0

/** 生成文档内唯一的 id。元素已有 id 时保留用户写的。 */
export function ensureId(el: HTMLElement, prefix: string): string {
  if (!el.id)
    el.id = `${prefix}-${++uid}`
  return el.id
}

/**
 * 读取「默认为 true」的布尔配置。
 *
 * HTML 布尔属性只能表达「有 / 没有」，没法把默认开启的选项关掉，
 * 所以约定：属性不存在 → 用默认值；属性存在 → 只有写成 `"false"` 才是关。
 */
export function readBool(el: Element, name: string, fallback: boolean): boolean {
  const value = el.getAttribute(name)
  if (value === null)
    return fallback
  return value !== 'false'
}

export function setAttr(el: Element, name: string, value: string | null | undefined | false) {
  if (value === null || value === undefined || value === false) {
    if (el.hasAttribute(name))
      el.removeAttribute(name)
  }
  else if (el.getAttribute(name) !== value) {
    el.setAttribute(name, value)
  }
}

/**
 * 在 `root` 内查找属于它自己的部件，跳过嵌套的同类组件里的部件。
 * 结果天然是文档顺序，动态插入的部件也不例外。
 */
export function ownParts<T extends HTMLElement>(root: HTMLElement, selector: string, rootTag: string): T[] {
  return Array.from(root.querySelectorAll<T>(selector))
    .filter(el => el.parentElement?.closest(rootTag) === root)
}

export function isRendered(el: HTMLElement) {
  const style = window.getComputedStyle(el)
  return style.visibility !== 'hidden' && style.display !== 'none'
}

/**
 * 从 `from` 出发按 `step` 移动一格。
 *
 * `from` 为 `-1`（当前没有高亮 / 聚焦项）时回到第一个，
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
 * 自定义元素在 `customElements.define` 之前就可能被设置属性（例如框架先创建再升级），
 * 此时属性落在实例自身上，会遮住原型上的 getter / setter。升级时把它取出来重新走一遍 setter。
 */
export function upgradeProperty(el: HTMLElement, prop: string) {
  if (Object.prototype.hasOwnProperty.call(el, prop)) {
    const value = (el as any)[prop]
    delete (el as any)[prop]
    ;(el as any)[prop] = value
  }
}

/** 部件基类：没有行为，只是让标签成为已定义的元素，方便 `:defined` 选择器与属性访问。 */
export class UnosPart extends HTMLElement {}

// 根组件升级时子部件可能还没升级（`innerHTML` 插入时按树序升级，父先于子），
// 所以根组件一律直接读属性，不依赖部件原型上的 getter。

export function valueOf(el: Element): string {
  return el.getAttribute('value') ?? ''
}

export function isDisabled(el: Element): boolean {
  return el.hasAttribute('disabled')
}

export function labelOf(el: Element): string {
  return (el.getAttribute('label') ?? el.textContent ?? '').trim()
}
