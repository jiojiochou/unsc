import type { PropType } from 'vue'
import type { CheckboxCheckedState, CheckboxValue } from './context'
import { computed, defineComponent, Fragment, h, mergeProps, onMounted, onUnmounted, provide, ref, shallowRef } from 'vue'
import { CHECKBOX_CONTEXT, toDataState, useCheckboxGroupContext } from './context'

/**
 * 隐藏的原生 `<input>` 的样式。
 *
 * 不用 `hidden` / `display: none`：表单校验（`required`）失败时浏览器要聚焦它并弹出提示，
 * 不渲染的元素没法被聚焦，校验会静默失败。这里让它留在布局里、但看不见也点不到。
 */
const BUBBLE_INPUT_STYLE = {
  position: 'absolute',
  width: '1px',
  height: '1px',
  margin: '0',
  padding: '0',
  opacity: '0',
  overflow: 'hidden',
  pointerEvents: 'none',
  clip: 'rect(0 0 0 0)',
} as const

/**
 * Checkbox
 *
 * 无样式且符合无障碍规范的复选框。组件不提供自己的样式，只负责行为和语义，
 * 并提供 `data-state` 与插槽参数，方便你编写 CSS：
 *
 * - 默认渲染为 `<button role="checkbox">`，`aria-checked` 为 `true` / `false` / `mixed`
 * - 只有 Space 切换状态，Enter 不切换（符合 WAI-ARIA 复选框模式，Enter 留给表单提交）
 * - 支持「部分选中」（`'indeterminate'`），再次点击变为勾选
 * - 受控（`v-model`）与非受控（`defaultChecked`）两种用法
 * - 写了 `name` 时额外渲染一个隐藏的原生 `<input type="checkbox">`，可以随表单提交、参与 `required` 校验，
 *   表单重置时回到初始状态
 * - 放在 `<CheckboxGroup />` 里时，选中状态由分组按 `value` 统一管理
 *
 * 用原生 `<label>` 包住或用 `for` 指向它即可关联文字 —— `<button>` 本身就是可被标签关联的元素。
 *
 * @example
 * ```vue
 * <label>
 *   <Checkbox v-model="agreed">
 *     <CheckboxIndicator>✓</CheckboxIndicator>
 *   </Checkbox>
 *   我已阅读并同意用户协议
 * </label>
 * ```
 */
export const Checkbox = defineComponent({
  name: 'Checkbox',
  inheritAttrs: false,
  props: {
    /**
     * 要渲染的 HTML 标签，默认值为 `button`。
     *
     * 换成其他标签时会自动补上 `tabindex="0"` 和 Space 键处理。
     */
    as: { type: String, default: 'button' },
    /** 是否勾选，配合 `v-model` 使用。可以是 `'indeterminate'`（部分选中）。 */
    modelValue: {
      type: [Boolean, String] as PropType<CheckboxCheckedState>,
      default: undefined,
    },
    /** 非受控模式下的初始状态，默认值为 `false`。 */
    defaultChecked: {
      type: [Boolean, String] as PropType<CheckboxCheckedState>,
      default: false,
    },
    /**
     * 复选框的值。
     *
     * 在 `<CheckboxGroup />` 里用来和分组的选中数组配对（必填）；
     * 单独使用时是随表单提交的值，默认值为 `on`，与原生复选框一致。
     */
    value: { type: [String, Number] as PropType<CheckboxValue>, default: undefined },
    /** 禁用：不可点击、不可聚焦，也不随表单提交。 */
    disabled: { type: Boolean, default: false },
    /** 必填：表单提交前必须勾选。需要配合 `name` 使用，在 `<CheckboxGroup />` 里无效。 */
    required: { type: Boolean, default: false },
    /** 表单字段名。写了才会渲染隐藏的原生 `<input>` 参与表单提交。 */
    name: { type: String, default: undefined },
  },
  emits: {
    'update:modelValue': (_value: boolean) => true,
    'change': (_value: boolean) => true,
  },
  setup(props, { slots, attrs, emit }) {
    const group = useCheckboxGroupContext()
    const el = ref<HTMLElement>()

    // -- 状态 -------------------------------------------------------------

    // 记下初始状态，表单重置时回到这里。
    const initial = props.modelValue ?? props.defaultChecked
    const uncontrolled = shallowRef<CheckboxCheckedState>(props.defaultChecked)
    const isControlled = computed(() => props.modelValue !== undefined)

    const state = computed<CheckboxCheckedState>(() => {
      if (group)
        return props.value !== undefined && group.isSelected(props.value)
      return isControlled.value ? props.modelValue! : uncontrolled.value
    })

    const disabled = computed(() => props.disabled || (group?.disabled.value ?? false))
    const name = computed(() => props.name ?? group?.name.value)
    // 分组里的「必填」意思是「至少选一个」，原生 input 的 required 表达不了，所以只对单独使用的复选框生效。
    const required = computed(() => props.required && !group)

    function commit(value: CheckboxCheckedState) {
      if (!isControlled.value)
        uncontrolled.value = value
      // 对外只会发出布尔值：用户操作永远得到一个确定的结果。
      // 重置回 `'indeterminate'` 时也照样通知，受控方才能同步。
      emit('update:modelValue', value as boolean)
      emit('change', value as boolean)
    }

    function toggle() {
      if (disabled.value)
        return

      if (group) {
        if (props.value !== undefined)
          group.toggle(props.value)
        return
      }

      // 部分选中 → 勾选：点「全选」框的直觉是把剩下的也选上。
      commit(state.value === 'indeterminate' ? true : !state.value)
    }

    // -- 表单重置 ---------------------------------------------------------

    // 隐藏的原生 input 会被浏览器重置，但组件自己的状态不会，必须监听 `reset` 跟上。
    // 放在 `onMounted` 里：服务端渲染时没有 DOM。
    let form: HTMLFormElement | null = null
    function handleReset() {
      if (!group && state.value !== initial)
        commit(initial)
    }

    onMounted(() => {
      form = el.value?.closest('form') ?? null
      form?.addEventListener('reset', handleReset)
    })
    onUnmounted(() => {
      form?.removeEventListener('reset', handleReset)
      form = null
    })

    // -- 事件 -------------------------------------------------------------

    const isButton = computed(() => props.as === 'button')

    function handleClick(event: MouseEvent) {
      // 禁用的非 button 元素仍会收到 click，这里统一拦下。
      if (disabled.value) {
        event.preventDefault()
        return
      }
      toggle()
    }

    function handleKeydown(event: KeyboardEvent) {
      // WAI-ARIA：复选框只响应 Space。`<button>` 默认 Enter 也会触发 click，这里挡掉。
      if (event.key === 'Enter') {
        event.preventDefault()
        return
      }
      // `<button>` 的 Space 由浏览器转成 click；其他标签要自己处理，并阻止页面滚动。
      if (!isButton.value && event.key === ' ') {
        event.preventDefault()
        toggle()
      }
    }

    provide(CHECKBOX_CONTEXT, { state, disabled })

    // -- 渲染 -------------------------------------------------------------

    return () => {
      const dataState = toDataState(state.value)

      const control = h(
        props.as,
        mergeProps(
          {
            'ref': el,
            'data-unsc-checkbox': '',
            'data-state': dataState,
            'data-disabled': disabled.value ? '' : undefined,

            'type': isButton.value ? 'button' : undefined,
            'role': 'checkbox',
            'aria-checked': state.value === 'indeterminate' ? 'mixed' : String(state.value),
            'aria-required': required.value ? 'true' : undefined,
            // 原生 button 用 `disabled` 退出 Tab 序列；其他标签只能用 aria-disabled + 去掉 tabindex。
            'disabled': isButton.value && disabled.value ? true : undefined,
            'aria-disabled': !isButton.value && disabled.value ? 'true' : undefined,
            'tabindex': isButton.value ? undefined : (disabled.value ? undefined : 0),
            'value': isButton.value ? (props.value ?? 'on') : undefined,

            'onClick': handleClick,
            'onKeydown': handleKeydown,
          },
          attrs,
        ),
        slots.default?.({
          checked: state.value === true,
          indeterminate: state.value === 'indeterminate',
          disabled: disabled.value,
          toggle,
        }),
      )

      if (!name.value)
        return control

      // 原生 input 负责表单提交与 `required` 校验，对用户和读屏都不可见 ——
      // 语义已经由上面的 `role="checkbox"` 承担，重复暴露会被读两遍。
      return h(Fragment, [
        control,
        h('input', {
          'type': 'checkbox',
          'data-unsc-checkbox-input': '',
          'aria-hidden': 'true',
          'tabindex': -1,
          'name': name.value,
          'value': props.value ?? 'on',
          'checked': state.value === true,
          'indeterminate': state.value === 'indeterminate',
          'required': required.value ? true : undefined,
          'disabled': disabled.value,
          'style': BUBBLE_INPUT_STYLE,
          // 浏览器聚焦它来显示校验提示时，把焦点转给真正的复选框。
          'onFocus': () => el.value?.focus(),
        }),
      ])
    }
  },
})
