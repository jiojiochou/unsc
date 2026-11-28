import {
  UnosModal,
  UnosModalClose,
  UnosModalContent,
  UnosModalDescription,
  UnosModalOverlay,
  UnosModalPanel,
  UnosModalTitle,
} from './src/modal'
import {
  UnosSelect,
  UnosSelectGroup,
  UnosSelectGroupLabel,
  UnosSelectLabel,
  UnosSelectOption,
  UnosSelectOptions,
  UnosSelectTrigger,
  UnosSelectValue,
} from './src/select'
import { UnosTab, UnosTabList, UnosTabPanel, UnosTabPanels, UnosTabs } from './src/tabs'

export * from './src/modal'
export * from './src/select'
export * from './src/tabs'

/** 标签名 → 元素类。 */
export const elements = {
  'unos-modal': UnosModal,
  'unos-modal-overlay': UnosModalOverlay,
  'unos-modal-panel': UnosModalPanel,
  'unos-modal-title': UnosModalTitle,
  'unos-modal-description': UnosModalDescription,
  'unos-modal-content': UnosModalContent,
  'unos-modal-close': UnosModalClose,

  'unos-select': UnosSelect,
  'unos-select-trigger': UnosSelectTrigger,
  'unos-select-value': UnosSelectValue,
  'unos-select-options': UnosSelectOptions,
  'unos-select-option': UnosSelectOption,
  'unos-select-label': UnosSelectLabel,
  'unos-select-group': UnosSelectGroup,
  'unos-select-group-label': UnosSelectGroupLabel,

  'unos-tabs': UnosTabs,
  'unos-tab-list': UnosTabList,
  'unos-tab': UnosTab,
  'unos-tab-panels': UnosTabPanels,
  'unos-tab-panel': UnosTabPanel,
} as const

/**
 * 注册全部自定义元素。重复调用是安全的：已注册的标签会跳过。
 *
 * 部件先于根组件注册 —— 根组件升级时会读取部件上的 `value` 等属性访问器。
 */
export function defineUnosElements(registry: CustomElementRegistry = customElements) {
  const entries = Object.entries(elements)
  const roots = new Set(['unos-modal', 'unos-select', 'unos-tabs'])
  for (const [tag, ctor] of [...entries.filter(([t]) => !roots.has(t)), ...entries.filter(([t]) => roots.has(t))]) {
    if (!registry.get(tag))
      registry.define(tag, ctor)
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'unos-modal': UnosModal
    'unos-modal-overlay': UnosModalOverlay
    'unos-modal-panel': UnosModalPanel
    'unos-modal-title': UnosModalTitle
    'unos-modal-description': UnosModalDescription
    'unos-modal-content': UnosModalContent
    'unos-modal-close': UnosModalClose
    'unos-select': UnosSelect
    'unos-select-trigger': UnosSelectTrigger
    'unos-select-value': UnosSelectValue
    'unos-select-options': UnosSelectOptions
    'unos-select-option': UnosSelectOption
    'unos-select-label': UnosSelectLabel
    'unos-select-group': UnosSelectGroup
    'unos-select-group-label': UnosSelectGroupLabel
    'unos-tabs': UnosTabs
    'unos-tab-list': UnosTabList
    'unos-tab': UnosTab
    'unos-tab-panels': UnosTabPanels
    'unos-tab-panel': UnosTabPanel
  }
}
