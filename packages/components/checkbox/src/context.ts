import type { ComputedRef, InjectionKey } from 'vue'
import { inject } from 'vue'

/** 复选框在分组中的值，用于和 `<CheckboxGroup />` 的选中数组配对。 */
export type CheckboxValue = string | number

/**
 * 单个复选框的状态。
 *
 * 除了勾选 / 未勾选，还有「部分选中」：典型场景是「全选」框，
 * 子项只勾了一部分时既不是全选也不是全不选。
 */
export type CheckboxCheckedState = boolean | 'indeterminate'

/** `data-state` 的取值，三种状态各自对应一个，方便写 CSS。 */
export type CheckboxDataState = 'checked' | 'unchecked' | 'indeterminate'

export function toDataState(state: CheckboxCheckedState): CheckboxDataState {
  if (state === 'indeterminate')
    return 'indeterminate'
  return state ? 'checked' : 'unchecked'
}

/**
 * `<Checkbox />` 与其中的 `<CheckboxIndicator />` 共享的内容。
 */
export interface CheckboxContext {
  state: ComputedRef<CheckboxCheckedState>
  disabled: ComputedRef<boolean>
}

export const CHECKBOX_CONTEXT = Symbol('CHECKBOX_CONTEXT') as InjectionKey<CheckboxContext>

export function useCheckboxContext(component: string) {
  const context = inject(CHECKBOX_CONTEXT, null)
  if (context === null) {
    const err = new Error(`<${component} /> is missing a parent <Checkbox /> component.`)
    if (Error.captureStackTrace)
      Error.captureStackTrace(err, useCheckboxContext)
    throw err
  }
  return context
}

/**
 * `<CheckboxGroup />` 与组内各 `<Checkbox />` 共享的内容。
 */
export interface CheckboxGroupContext {
  /** 当前选中的值，始终按选中先后排列。 */
  selected: ComputedRef<CheckboxValue[]>
  isSelected: (value: CheckboxValue) => boolean
  /** 切换某个值的选中状态。 */
  toggle: (value: CheckboxValue) => void
  disabled: ComputedRef<boolean>
  /** 组内复选框提交表单时使用的字段名，复选框自己的 `name` 优先。 */
  name: ComputedRef<string | undefined>
}

export const CHECKBOX_GROUP_CONTEXT = Symbol('CHECKBOX_GROUP_CONTEXT') as InjectionKey<CheckboxGroupContext>

/**
 * 读取分组上下文。
 *
 * 复选框可以单独使用，所以缺少分组时返回 `null` 而不是抛错。
 */
export function useCheckboxGroupContext(): CheckboxGroupContext | null {
  return inject(CHECKBOX_GROUP_CONTEXT, null)
}
