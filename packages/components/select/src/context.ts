import type { ComputedRef, InjectionKey, Ref, ShallowRef } from 'vue'
import { inject } from 'vue'

/** 选项的值，用于把 `<SelectOption />` 和当前选中项配对。 */
export type SelectOptionValue = string | number

/** `<Select />` 对外暴露的选中值：单选是单个值，多选是数组。 */
export type SelectModelValue = SelectOptionValue | SelectOptionValue[] | undefined

/** 高亮项的移动目标。 */
export type SelectMoveTarget = 'first' | 'last' | 'next' | 'previous'

/** 已挂载的某个 `<SelectOption />`，键盘导航与首字母跳转依赖它按文档顺序排列。 */
export interface SelectOptionRecord {
  value: SelectOptionValue
  el: HTMLElement
  disabled: boolean
  /** 纯文本形式的选项内容，用于首字母跳转和 `<SelectValue />` 回显。 */
  label: string
}

/**
 * 根节点 `<Select />` 与各子组件共享的所有内容。
 */
export interface SelectContext {
  /** 当前选中的值，单选时最多一项，未选中时为空数组。 */
  selected: ComputedRef<SelectOptionValue[]>
  isSelected: (value: SelectOptionValue) => boolean
  /**
   * 选中某个值。多选时是切换（再选一次即取消），
   * 之后按 `closeOnSelect` 决定是否关闭浮层。
   */
  select: (value: SelectOptionValue) => void
  multiple: ComputedRef<boolean>
  disabled: ComputedRef<boolean>
  placeholder: ComputedRef<string>
  /** 某个值对应的选项文本，选项卸载后仍可读到（用于 `<SelectValue />`）。 */
  labelFor: (value: SelectOptionValue) => string | undefined

  /** 浮层当前是否展开，驱动所有 `data-state` 属性。 */
  open: ComputedRef<boolean>
  /** 展开 / 收起浮层，会在根节点 `<Select />` 上触发 `update:open`。 */
  setOpen: (value: boolean) => void
  /** 收起时 `<SelectOptions />` 是否从 DOM 中移除。 */
  unmount: ComputedRef<boolean>

  /**
   * 键盘高亮的选项。
   *
   * 焦点始终留在 `<SelectTrigger />` 上，高亮项通过 `aria-activedescendant`
   * 告知读屏软件，因此这里只是一个值，不涉及 DOM 焦点。
   */
  active: ComputedRef<SelectOptionValue | undefined>
  setActive: (value: SelectOptionValue | undefined) => void
  /** 移动高亮。浮层收起时会先展开，等选项挂载后再定位。 */
  move: (target: SelectMoveTarget) => void
  /** 首字母跳转：累积输入的字符并高亮匹配的选项，返回是否命中。 */
  typeahead: (char: string) => boolean

  /** 已挂载的选项，始终按文档顺序排列。 */
  options: ShallowRef<SelectOptionRecord[]>
  registerOption: (record: SelectOptionRecord) => void
  unregisterOption: (el: HTMLElement) => void
  /** 某个值对应的 `<SelectOption />` id，用于 `aria-activedescendant`。 */
  optionIdFor: (value: SelectOptionValue) => string | undefined
  registerOptionId: (value: SelectOptionValue, id: string) => void
  unregisterOptionId: (value: SelectOptionValue, id: string) => void

  triggerId: Ref<string | undefined>
  registerTriggerId: (id: string) => void
  unregisterTriggerId: (id: string) => void
  listId: Ref<string | undefined>
  registerListId: (id: string) => void
  unregisterListId: (id: string) => void
  /** 已挂载 `<SelectLabel />` 的 id，连接到 `aria-labelledby`。 */
  labelId: Ref<string | undefined>
  registerLabelId: (id: string) => void
  unregisterLabelId: (id: string) => void

  /**
   * 浮层根元素。浮层可能被 Teleport 传送到别处，不再是根节点的后代，
   * 判断「点击是否发生在组件外部」时必须单独看它。
   */
  setListEl: (el: HTMLElement | undefined) => void
}

export const SELECT_CONTEXT = Symbol('SELECT_CONTEXT') as InjectionKey<SelectContext>

export function useSelectContext(component: string) {
  const context = inject(SELECT_CONTEXT, null)
  if (context === null) {
    const err = new Error(`<${component} /> is missing a parent <Select /> component.`)
    if (Error.captureStackTrace)
      Error.captureStackTrace(err, useSelectContext)
    throw err
  }
  return context
}

/**
 * `<SelectGroup />` 与其中的 `<SelectGroupLabel />` 之间的上下文。
 *
 * 与选择状态无关，只负责把分组标题的 id 接到分组的 `aria-labelledby` 上。
 */
export interface SelectGroupContext {
  labelId: Ref<string | undefined>
  registerLabelId: (id: string) => void
  unregisterLabelId: (id: string) => void
}

export const SELECT_GROUP_CONTEXT = Symbol('SELECT_GROUP_CONTEXT') as InjectionKey<SelectGroupContext>

export function useSelectGroupContext(component: string) {
  const context = inject(SELECT_GROUP_CONTEXT, null)
  if (context === null) {
    const err = new Error(`<${component} /> is missing a parent <SelectGroup /> component.`)
    if (Error.captureStackTrace)
      Error.captureStackTrace(err, useSelectGroupContext)
    throw err
  }
  return context
}
