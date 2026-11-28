import type { TabValue } from './context'
import { computed, defineComponent, h, mergeProps, onMounted, onUnmounted, ref, useId, watch } from 'vue'
import { useTabsContext } from './context'
import { navigableTabs, nextIndex } from './utils'

/**
 * 标签的容器，`role="tablist"`。
 *
 * 只提供语义与方向信息，键盘导航由其中的 `<Tab />` 处理。
 */
export const TabList = defineComponent({
  name: 'TabList',
  inheritAttrs: false,
  props: {
    /** 要渲染的 HTML 标签，默认值为 `div`。 */
    as: { type: String, default: 'div' },
  },
  setup(props, { slots, attrs }) {
    const api = useTabsContext('TabList')

    return () => h(
      props.as,
      mergeProps(
        {
          'data-unsc-tab-list': '',
          'data-orientation': api.orientation.value,
          'role': 'tablist',
          'aria-orientation': api.orientation.value,
        },
        attrs,
      ),
      slots.default?.({ selected: api.selected.value }),
    )
  },
})

/**
 * 单个标签，`role="tab"`。
 *
 * 默认渲染为 `<button>`。渲染为其他标签时会补上 `tabindex` 与 Enter/Space 处理，
 * 保持键盘可操作性。
 *
 * 整组标签使用漫游 tabindex：只有选中的那个能被 Tab 选中，
 * 进入标签组后改用方向键在标签之间移动，Tab 则直接跳到面板。
 */
export const Tab = defineComponent({
  name: 'Tab',
  inheritAttrs: false,
  props: {
    /** 要渲染的 HTML 标签，默认值为 `button`。 */
    as: { type: String, default: 'button' },
    /** 此标签的标识，与对应 `<TabPanel />` 的 `value` 一致。 */
    value: { type: [String, Number], required: true as const },
    /** 禁用此标签：不可点击，方向键也会跳过它。 */
    disabled: { type: Boolean, default: false },
  },
  setup(props, { slots, attrs }) {
    const api = useTabsContext('Tab')
    const el = ref<HTMLElement>()
    const id = useId()

    // Vue 会在执行 `onUnmounted` 之前把模板 ref 置空，那时再读 `el.value` 只会拿到
    // `null`，注册记录就永远删不掉了。所以额外留一份引用专供注销使用。
    let registered: HTMLElement | undefined

    const isSelected = computed(() => api.selected.value === props.value)

    api.registerTabId(props.value, id)
    // 没有这一步，面板会继续通过 `aria-labelledby` 指向已经不在文档中的元素。
    onUnmounted(() => api.unregisterTabId(props.value, id))

    // `value` 变化时把 ID 映射迁移到新的键上，否则面板会一直找不到自己的标签。
    watch(() => props.value, (value, previous) => {
      api.unregisterTabId(previous, id)
      api.registerTabId(value, id)
    })

    onMounted(() => {
      if (el.value) {
        registered = el.value
        api.registerTab({ value: props.value, el: el.value, disabled: props.disabled })
      }
    })

    // 重新注册以更新记录，同时让根组件重新检查选中项是否仍然可用。
    watch([() => props.value, () => props.disabled], () => {
      if (el.value) {
        registered = el.value
        api.registerTab({ value: props.value, el: el.value, disabled: props.disabled })
      }
    })

    onUnmounted(() => {
      if (registered)
        api.unregisterTab(registered)
    })

    function activate(value: TabValue) {
      api.select(value)
    }

    /** 把焦点移到某个标签，自动模式下同时选中它。 */
    function focusTab(index: number, records: ReturnType<typeof navigableTabs>) {
      const record = records[index]
      if (!record)
        return

      record.el.focus()
      if (api.activationMode.value === 'automatic')
        activate(record.value)
    }

    function handleKeydown(event: KeyboardEvent) {
      const records = navigableTabs(api.tabs.value)
      if (records.length === 0)
        return

      const current = records.findIndex(record => record.el === el.value)
      const horizontal = api.orientation.value === 'horizontal'
      const previousKey = horizontal ? 'ArrowLeft' : 'ArrowUp'
      const nextKey = horizontal ? 'ArrowRight' : 'ArrowDown'

      switch (event.key) {
        case previousKey:
          event.preventDefault()
          focusTab(nextIndex(current, -1, records.length, api.loop.value), records)
          break

        case nextKey:
          event.preventDefault()
          focusTab(nextIndex(current, 1, records.length, api.loop.value), records)
          break

        case 'Home':
          event.preventDefault()
          focusTab(0, records)
          break

        case 'End':
          event.preventDefault()
          focusTab(records.length - 1, records)
          break

        case 'Enter':
        case ' ':
          // 手动模式下需要按键确认选中；原生按钮在自动模式下已经会触发 click，
          // 这里只为非按钮标签补上同样的行为。
          if (props.disabled)
            return
          event.preventDefault()
          activate(props.value)
          break
      }
    }

    function handleClick() {
      if (props.disabled)
        return
      activate(props.value)
    }

    return () => {
      const isNativeButton = props.as === 'button'

      return h(
        props.as,
        mergeProps(
          {
            'id': id,
            'ref': el,

            // 样式钩子：用户 CSS 中的 `[data-state="active"] { … }`。
            'data-unsc-tab': '',
            'data-state': isSelected.value ? 'active' : 'inactive',
            'data-disabled': props.disabled ? '' : undefined,
            'data-orientation': api.orientation.value,

            // ARIA 属性
            'role': 'tab',
            'aria-selected': isSelected.value ? 'true' : 'false',
            // 默认未选中的面板会被卸载，此时不能指过去：`aria-controls` 指向
            // 不存在的 id 属于无效引用（axe 的 aria-valid-attr-value 会报错）。
            'aria-controls': isSelected.value || !api.unmount.value
              ? api.panelIdFor(props.value)
              : undefined,
            'aria-disabled': props.disabled ? 'true' : undefined,

            // 漫游 tabindex：整组标签在 Tab 序列中只占一个位置。
            'tabindex': isSelected.value && !props.disabled ? '0' : '-1',

            'onClick': handleClick,
            'onKeydown': handleKeydown,

            // 原生按钮用 `disabled` 会让元素无法聚焦，读屏用户就走不到它，
            // 也读不出这里有个禁用的标签；改用 ARIA 表达禁用状态。
            ...(isNativeButton ? { type: 'button' } : {}),
          },
          attrs,
        ),
        slots.default?.({ selected: isSelected.value, disabled: props.disabled }),
      )
    }
  },
})

/**
 * 面板的容器。
 *
 * 纯粹是布局用的可选包裹层，不带 ARIA 语义 —— `role="tabpanel"` 在
 * `<TabPanel />` 自身上。
 */
export const TabPanels = defineComponent({
  name: 'TabPanels',
  inheritAttrs: false,
  props: {
    /** 要渲染的 HTML 标签，默认值为 `div`。 */
    as: { type: String, default: 'div' },
  },
  setup(props, { slots, attrs }) {
    const api = useTabsContext('TabPanels')

    return () => h(
      props.as,
      mergeProps(
        {
          'data-unsc-tab-panels': '',
          'data-orientation': api.orientation.value,
        },
        attrs,
      ),
      slots.default?.({ selected: api.selected.value }),
    )
  },
})

/**
 * 单个标签对应的内容面板，`role="tabpanel"`。
 *
 * 默认在未选中时从 DOM 移除，可通过根节点的 `:unmount="false"` 保留挂载状态。
 */
export const TabPanel = defineComponent({
  name: 'TabPanel',
  inheritAttrs: false,
  props: {
    /** 要渲染的 HTML 标签，默认值为 `div`。 */
    as: { type: String, default: 'div' },
    /** 此面板的标识，与对应 `<Tab />` 的 `value` 一致。 */
    value: { type: [String, Number], required: true as const },
  },
  setup(props, { slots, attrs }) {
    const api = useTabsContext('TabPanel')
    const id = useId()

    const isSelected = computed(() => api.selected.value === props.value)

    api.registerPanelId(props.value, id)
    onUnmounted(() => api.unregisterPanelId(props.value, id))

    watch(() => props.value, (value, previous) => {
      api.unregisterPanelId(previous, id)
      api.registerPanelId(value, id)
    })

    return () => {
      if (api.unmount.value && !isSelected.value)
        return null

      return h(
        props.as,
        mergeProps(
          {
            'id': id,

            'data-unsc-tab-panel': '',
            'data-state': isSelected.value ? 'active' : 'inactive',
            'data-orientation': api.orientation.value,

            // 仅在 `unmount` 为 false 时可见。未选中的面板不可交互，也不进无障碍树。
            'hidden': isSelected.value ? undefined : true,

            'role': 'tabpanel',
            'aria-labelledby': api.tabIdFor(props.value),

            // 面板本身可聚焦：内容没有可聚焦元素时，键盘用户仍能 Tab 进来阅读
            // （WAI-ARIA Authoring Practices 对 tabpanel 的建议）。
            'tabindex': '0',
          },
          attrs,
        ),
        slots.default?.({ selected: isSelected.value }),
      )
    }
  },
})
