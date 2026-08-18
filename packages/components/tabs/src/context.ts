import type { ComputedRef, InjectionKey, ShallowRef } from 'vue'
import { inject } from 'vue'

/** 标签页的标识，用于把 `<Tab />` 和 `<TabPanel />` 配对。 */
export type TabValue = string | number

export type TabsOrientation = 'horizontal' | 'vertical'

/**
 * `automatic`：方向键移动焦点的同时切换面板（WAI-ARIA 推荐的默认行为）。
 * `manual`：方向键只移动焦点，需要 Enter / Space 或点击才切换。
 */
export type TabsActivationMode = 'automatic' | 'manual'

/** 已挂载的某个 `<Tab />`，键盘导航依赖它按文档顺序排列。 */
export interface TabRecord {
  value: TabValue
  el: HTMLElement
  disabled: boolean
}

/**
 * 根节点 `<Tabs />` 与各子组件共享的所有内容。
 */
export interface TabsContext {
  /** 当前选中的标签，未选中任何标签时为 `undefined`。 */
  selected: ComputedRef<TabValue | undefined>
  /** 选中某个标签，会在根节点 `<Tabs />` 上触发 `update:modelValue`。 */
  select: (value: TabValue) => void
  orientation: ComputedRef<TabsOrientation>
  activationMode: ComputedRef<TabsActivationMode>
  /** 方向键走到两端时是否绕回另一端。 */
  loop: ComputedRef<boolean>
  /** 未选中的 `<TabPanel />` 是否从 DOM 中移除。 */
  unmount: ComputedRef<boolean>
  /** 已挂载的标签，始终按文档顺序排列。 */
  tabs: ShallowRef<TabRecord[]>
  registerTab: (record: TabRecord) => void
  unregisterTab: (el: HTMLElement) => void
  /** 某个标签对应的 `<Tab />` id，用于面板的 `aria-labelledby`。 */
  tabIdFor: (value: TabValue) => string | undefined
  /** 某个标签对应的 `<TabPanel />` id，用于标签的 `aria-controls`。 */
  panelIdFor: (value: TabValue) => string | undefined
  registerTabId: (value: TabValue, id: string) => void
  unregisterTabId: (value: TabValue, id: string) => void
  registerPanelId: (value: TabValue, id: string) => void
  unregisterPanelId: (value: TabValue, id: string) => void
}

export const TABS_CONTEXT = Symbol('TABS_CONTEXT') as InjectionKey<TabsContext>

export function useTabsContext(component: string) {
  const context = inject(TABS_CONTEXT, null)
  if (context === null) {
    const err = new Error(`<${component} /> is missing a parent <Tabs /> component.`)
    if (Error.captureStackTrace)
      Error.captureStackTrace(err, useTabsContext)
    throw err
  }
  return context
}
