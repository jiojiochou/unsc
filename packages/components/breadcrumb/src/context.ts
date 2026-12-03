import type { ComputedRef, InjectionKey } from 'vue'
import { inject } from 'vue'

/**
 * 根节点 `<Breadcrumb />` 与各子组件共享的内容。
 */
export interface BreadcrumbContext {
  /** `<BreadcrumbSeparator />` 没有写插槽内容时渲染的默认分隔符。 */
  separator: ComputedRef<string>
}

export const BREADCRUMB_CONTEXT = Symbol('BREADCRUMB_CONTEXT') as InjectionKey<BreadcrumbContext>

/**
 * 读取面包屑上下文。
 *
 * 与 Tabs 不同，面包屑的部件脱离根节点也能正常工作（只是拿不到自定义分隔符），
 * 所以这里不抛错，缺少根节点时返回 `null`。
 */
export function useBreadcrumbContext(): BreadcrumbContext | null {
  return inject(BREADCRUMB_CONTEXT, null)
}
