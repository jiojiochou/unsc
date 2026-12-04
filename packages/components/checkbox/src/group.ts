import type { PropType } from 'vue'
import type { CheckboxValue } from './context'
import { computed, defineComponent, h, mergeProps, provide, shallowRef } from 'vue'
import { CHECKBOX_GROUP_CONTEXT } from './context'

/**
 * CheckboxGroup
 *
 * 一组复选框，选中值是数组。组内每个 `<Checkbox />` 通过 `value` 与数组配对。
 *
 * - 默认渲染为 `<div role="group">`，用 `aria-label` / `aria-labelledby` 给整组命名，
 *   读屏进入组内时会先报出组名（如「通知方式」）
 * - 与单选组不同，组内每个复选框都在 Tab 序列里，不做方向键漫游（符合 WAI-ARIA 复选框模式）
 * - 写了 `name` 时，组内复选框都用它提交表单，服务端拿到同名的多个值
 * - 选中数组按勾选先后排列；需要按选项顺序时请自行排序
 *
 * 需要「全选」框时，用一个独立的 `<Checkbox />`，根据选中数量把它设为
 * `true` / `false` / `'indeterminate'` 即可，见 playground 示例。
 *
 * @example
 * ```vue
 * <CheckboxGroup v-model="channels" aria-label="通知方式">
 *   <label><Checkbox value="email" />邮件</label>
 *   <label><Checkbox value="sms" />短信</label>
 * </CheckboxGroup>
 * ```
 */
export const CheckboxGroup = defineComponent({
  name: 'CheckboxGroup',
  inheritAttrs: false,
  props: {
    /** 要渲染的 HTML 标签，默认值为 `div`。 */
    as: { type: String, default: 'div' },
    /** 当前选中的值，配合 `v-model` 使用。 */
    modelValue: { type: Array as PropType<CheckboxValue[]>, default: undefined },
    /** 非受控模式下的初始选中值。 */
    defaultValue: { type: Array as PropType<CheckboxValue[]>, default: () => [] },
    /** 禁用整组。 */
    disabled: { type: Boolean, default: false },
    /** 组内复选框的表单字段名。 */
    name: { type: String, default: undefined },
  },
  emits: {
    'update:modelValue': (_value: CheckboxValue[]) => true,
    'change': (_value: CheckboxValue[]) => true,
  },
  setup(props, { slots, attrs, emit }) {
    const uncontrolled = shallowRef<CheckboxValue[]>([...props.defaultValue])
    const isControlled = computed(() => props.modelValue !== undefined)
    const selected = computed(() => (isControlled.value ? props.modelValue! : uncontrolled.value))

    function isSelected(value: CheckboxValue) {
      return selected.value.includes(value)
    }

    function commit(values: CheckboxValue[]) {
      if (!isControlled.value)
        uncontrolled.value = values
      emit('update:modelValue', values)
      emit('change', values)
    }

    function toggle(value: CheckboxValue) {
      if (props.disabled)
        return
      commit(isSelected(value)
        ? selected.value.filter(item => item !== value)
        : [...selected.value, value])
    }

    /** 整体替换选中值，供插槽里实现「全选 / 清空」。 */
    function setValue(values: CheckboxValue[]) {
      if (props.disabled)
        return
      commit([...values])
    }

    provide(CHECKBOX_GROUP_CONTEXT, {
      selected,
      isSelected,
      toggle,
      disabled: computed(() => props.disabled),
      name: computed(() => props.name),
    })

    return () => h(
      props.as,
      mergeProps(
        {
          'data-unsc-checkbox-group': '',
          'data-disabled': props.disabled ? '' : undefined,
          'role': 'group',
          'aria-disabled': props.disabled ? 'true' : undefined,
        },
        attrs,
      ),
      slots.default?.({
        selected: selected.value,
        disabled: props.disabled,
        toggle,
        setValue,
      }),
    )
  },
})
