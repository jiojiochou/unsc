import { defineComponent, h, mergeProps } from 'vue'
import { toDataState, useCheckboxContext } from './context'

/**
 * 勾选标记，默认渲染为 `<span>`，只在勾选或部分选中时渲染。
 *
 * 纯装饰：状态已经由 `aria-checked` 告知读屏，这里带 `aria-hidden`，
 * 不会把「✓」之类的图标再读一遍。
 *
 * 插槽参数里有 `checked` / `indeterminate`，可以按状态切换图标：
 *
 * @example
 * ```vue
 * <CheckboxIndicator v-slot="{ indeterminate }">
 *   {{ indeterminate ? '−' : '✓' }}
 * </CheckboxIndicator>
 * ```
 */
export const CheckboxIndicator = defineComponent({
  name: 'CheckboxIndicator',
  inheritAttrs: false,
  props: {
    /** 要渲染的 HTML 标签，默认值为 `span`。 */
    as: { type: String, default: 'span' },
    /**
     * 未勾选时也保留在 DOM 中，默认值为 `false`。
     *
     * 需要做 CSS 过渡时打开，用 `data-state` 控制显隐。
     */
    forceMount: { type: Boolean, default: false },
  },
  setup(props, { slots, attrs }) {
    const api = useCheckboxContext('CheckboxIndicator')

    return () => {
      const state = api.state.value
      if (!props.forceMount && state === false)
        return null

      return h(
        props.as,
        mergeProps(
          {
            'data-unsc-checkbox-indicator': '',
            'data-state': toDataState(state),
            'data-disabled': api.disabled.value ? '' : undefined,
            'aria-hidden': 'true',
            // 不拦截指针：点在图标上也应当切换外层复选框。
            'style': { pointerEvents: 'none' },
          },
          attrs,
        ),
        slots.default?.({
          checked: state === true,
          indeterminate: state === 'indeterminate',
        }),
      )
    }
  },
})
