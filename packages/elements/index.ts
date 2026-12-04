import {
  UnscBreadcrumb,
  UnscBreadcrumbEllipsis,
  UnscBreadcrumbItem,
  UnscBreadcrumbList,
  UnscBreadcrumbPage,
  UnscBreadcrumbSeparator,
} from './src/breadcrumb'
import { UnscCheckbox, UnscCheckboxGroup, UnscCheckboxIndicator } from './src/checkbox'
import {
  UnscModal,
  UnscModalClose,
  UnscModalContent,
  UnscModalDescription,
  UnscModalOverlay,
  UnscModalPanel,
  UnscModalTitle,
} from './src/modal'
import {
  UnscSelect,
  UnscSelectGroup,
  UnscSelectGroupLabel,
  UnscSelectLabel,
  UnscSelectOption,
  UnscSelectOptions,
  UnscSelectTrigger,
  UnscSelectValue,
} from './src/select'
import { UnscTab, UnscTabList, UnscTabPanel, UnscTabPanels, UnscTabs } from './src/tabs'

export * from './src/breadcrumb'
export * from './src/checkbox'
export * from './src/modal'
export * from './src/select'
export * from './src/tabs'

/** 标签名 → 元素类。 */
export const elements = {
  'unsc-breadcrumb': UnscBreadcrumb,
  'unsc-breadcrumb-list': UnscBreadcrumbList,
  'unsc-breadcrumb-item': UnscBreadcrumbItem,
  'unsc-breadcrumb-page': UnscBreadcrumbPage,
  'unsc-breadcrumb-separator': UnscBreadcrumbSeparator,
  'unsc-breadcrumb-ellipsis': UnscBreadcrumbEllipsis,

  'unsc-checkbox-group': UnscCheckboxGroup,
  'unsc-checkbox': UnscCheckbox,
  'unsc-checkbox-indicator': UnscCheckboxIndicator,

  'unsc-modal': UnscModal,
  'unsc-modal-overlay': UnscModalOverlay,
  'unsc-modal-panel': UnscModalPanel,
  'unsc-modal-title': UnscModalTitle,
  'unsc-modal-description': UnscModalDescription,
  'unsc-modal-content': UnscModalContent,
  'unsc-modal-close': UnscModalClose,

  'unsc-select': UnscSelect,
  'unsc-select-trigger': UnscSelectTrigger,
  'unsc-select-value': UnscSelectValue,
  'unsc-select-options': UnscSelectOptions,
  'unsc-select-option': UnscSelectOption,
  'unsc-select-label': UnscSelectLabel,
  'unsc-select-group': UnscSelectGroup,
  'unsc-select-group-label': UnscSelectGroupLabel,

  'unsc-tabs': UnscTabs,
  'unsc-tab-list': UnscTabList,
  'unsc-tab': UnscTab,
  'unsc-tab-panels': UnscTabPanels,
  'unsc-tab-panel': UnscTabPanel,
} as const

/**
 * 注册全部自定义元素。重复调用是安全的：已注册的标签会跳过。
 *
 * 部件先于根组件注册 —— 根组件升级时会读取部件上的 `value` 等属性访问器。
 */
export function defineUnscElements(registry: CustomElementRegistry = customElements) {
  const entries = Object.entries(elements)
  const roots = new Set(['unsc-breadcrumb', 'unsc-checkbox-group', 'unsc-modal', 'unsc-select', 'unsc-tabs'])
  for (const [tag, ctor] of [...entries.filter(([t]) => !roots.has(t)), ...entries.filter(([t]) => roots.has(t))]) {
    if (!registry.get(tag))
      registry.define(tag, ctor)
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'unsc-breadcrumb': UnscBreadcrumb
    'unsc-breadcrumb-list': UnscBreadcrumbList
    'unsc-breadcrumb-item': UnscBreadcrumbItem
    'unsc-breadcrumb-page': UnscBreadcrumbPage
    'unsc-breadcrumb-separator': UnscBreadcrumbSeparator
    'unsc-breadcrumb-ellipsis': UnscBreadcrumbEllipsis
    'unsc-checkbox-group': UnscCheckboxGroup
    'unsc-checkbox': UnscCheckbox
    'unsc-checkbox-indicator': UnscCheckboxIndicator
    'unsc-modal': UnscModal
    'unsc-modal-overlay': UnscModalOverlay
    'unsc-modal-panel': UnscModalPanel
    'unsc-modal-title': UnscModalTitle
    'unsc-modal-description': UnscModalDescription
    'unsc-modal-content': UnscModalContent
    'unsc-modal-close': UnscModalClose
    'unsc-select': UnscSelect
    'unsc-select-trigger': UnscSelectTrigger
    'unsc-select-value': UnscSelectValue
    'unsc-select-options': UnscSelectOptions
    'unsc-select-option': UnscSelectOption
    'unsc-select-label': UnscSelectLabel
    'unsc-select-group': UnscSelectGroup
    'unsc-select-group-label': UnscSelectGroupLabel
    'unsc-tabs': UnscTabs
    'unsc-tab-list': UnscTabList
    'unsc-tab': UnscTab
    'unsc-tab-panels': UnscTabPanels
    'unsc-tab-panel': UnscTabPanel
  }
}
