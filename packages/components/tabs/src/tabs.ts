import type { TabRecord, TabsActivationMode, TabsOrientation, TabValue } from './context'
import { computed, defineComponent, h, mergeProps, provide, ref, shallowRef, watch } from 'vue'
import { TABS_CONTEXT } from './context'
import { sortByDocumentOrder } from './utils'

/**
 * Tabs（根组件）
 *
 * 无样式且符合无障碍规范的标签页。组件不提供自己的样式，只负责行为和语义，
 * 并提供 `data-state` 与插槽参数，方便你编写 CSS。它为所有子组件
 * （`TabList`、`Tab`、`TabPanels`、`TabPanel`）提供上下文，并管理：
 *
 * - 方向键在标签之间移动焦点，Home / End 跳到首尾
 * - 漫游 tabindex（roving tabindex）：整组标签在 Tab 序列中只占一个位置
 * - 自动 / 手动激活模式（`activation-mode`）
 * - 将 ARIA 属性在 `Tab` 与 `TabPanel` 之间双向连接
 * - 选中项被禁用或卸载后自动回退到可用的标签
 *
 * @example
 * ```vue
 * <Tabs v-model="active" default-value="account">
 *   <TabList>
 *     <Tab value="account">账户</Tab>
 *     <Tab value="password">密码</Tab>
 *   </TabList>
 *   <TabPanels>
 *     <TabPanel value="account">……</TabPanel>
 *     <TabPanel value="password">……</TabPanel>
 *   </TabPanels>
 * </Tabs>
 * ```
 */
export const Tabs = defineComponent({
  name: 'Tabs',
  // 手动合并属性，使用户传入的处理器会追加到内置处理器，而不是将其替换。
  inheritAttrs: false,
  props: {
    /** 要渲染的 HTML 标签，默认值为 `div`。 */
    as: { type: String, default: 'div' },
    /** 当前选中的标签，配合 `v-model` 使用。 */
    modelValue: { type: [String, Number], default: undefined },
    /**
     * 非受控模式下初始选中的标签。
     *
     * 不传 `v-model` 时组件自己维护选中状态，此 prop 决定初始值；
     * 留空则在第一个 `<Tab />` 挂载后自动选中它。
     */
    defaultValue: { type: [String, Number], default: undefined },
    /**
     * 排列方向，默认值为 `horizontal`。
     *
     * 决定用左右还是上下方向键导航，并写入 `aria-orientation`。
     */
    orientation: {
      type: String as () => TabsOrientation,
      default: 'horizontal',
      validator: (value: string) => value === 'horizontal' || value === 'vertical',
    },
    /**
     * 方向键移动焦点时是否同时切换面板，默认值为 `automatic`。
     *
     * 面板内容需要请求接口时改用 `manual`，避免路过的标签也触发加载。
     */
    activationMode: {
      type: String as () => TabsActivationMode,
      default: 'automatic',
      validator: (value: string) => value === 'automatic' || value === 'manual',
    },
    /** 方向键走到两端时绕回另一端，默认值为 `true`。 */
    loop: { type: Boolean, default: true },
    /**
     * 未选中的 `<TabPanel />` 从 DOM 中移除，默认值为 `true`。
     *
     * 设为 `false` 可保留挂载状态，此时会标记 `hidden` 并设置
     * `data-state="inactive"`，用于保留面板内的表单状态或滚动位置。
     */
    unmount: { type: Boolean, default: true },
  },
  emits: {
    'update:modelValue': (_value: TabValue) => true,
    'change': (_value: TabValue) => true,
  },
  setup(props, { slots, attrs, emit }) {
    const tabs = shallowRef<TabRecord[]>([])

    // 用响应式 Map 而不是普通 Map：`<Tab />` 早于 `<TabPanel />` 挂载，
    // 首次渲染时拿不到面板 ID，必须在对方注册后重新渲染补上 `aria-controls`。
    const tabIds = ref(new Map<TabValue, string>())
    const panelIds = ref(new Map<TabValue, string>())

    // 内部状态只在非受控模式下生效。判断依据是 `modelValue` 是否被传入，
    // 而不是它是否有值：受控用法一开始往往是 `undefined`（还没选中任何标签）。
    const uncontrolled = shallowRef<TabValue | undefined>(props.defaultValue)
    const isControlled = computed(() => props.modelValue !== undefined)
    const selected = computed(() => (isControlled.value ? props.modelValue : uncontrolled.value))

    function select(value: TabValue) {
      if (value === selected.value)
        return

      if (!isControlled.value)
        uncontrolled.value = value

      emit('update:modelValue', value)
      emit('change', value)
    }

    /**
     * 保证选中项始终指向一个可用的标签。
     *
     * 触发场景：初次挂载时没有给初始值、选中的标签被 `v-for` 移除、
     * 或者它变成了 `disabled`。此时回退到第一个可用标签，否则整组标签
     * 都会退出 Tab 序列，键盘用户再也无法进入。
     */
    watch(
      [tabs, selected],
      ([records, current]) => {
        if (records.length === 0)
          return
        if (records.some(record => record.value === current && !record.disabled))
          return

        const fallback = records.find(record => !record.disabled)
        if (fallback)
          select(fallback.value)
      },
      { immediate: true },
    )

    provide(TABS_CONTEXT, {
      selected,
      select,
      orientation: computed(() => props.orientation),
      activationMode: computed(() => props.activationMode),
      loop: computed(() => props.loop),
      unmount: computed(() => props.unmount),
      tabs,
      registerTab: (record: TabRecord) => {
        // shallowRef 只在整体替换时触发更新，因此这里重建数组而不是原地 push。
        tabs.value = sortByDocumentOrder([
          ...tabs.value.filter(item => item.el !== record.el),
          record,
        ])
      },
      unregisterTab: (el: HTMLElement) => {
        tabs.value = tabs.value.filter(item => item.el !== el)
      },
      tabIdFor: (value: TabValue) => tabIds.value.get(value),
      panelIdFor: (value: TabValue) => panelIds.value.get(value),
      registerTabId: (value: TabValue, id: string) => {
        tabIds.value.set(value, id)
      },
      unregisterTabId: (value: TabValue, id: string) => {
        // 防止替换标签先于当前标签卸载：此时删除 ID 会误删仍然有效的引用。
        if (tabIds.value.get(value) === id)
          tabIds.value.delete(value)
      },
      registerPanelId: (value: TabValue, id: string) => {
        panelIds.value.set(value, id)
      },
      unregisterPanelId: (value: TabValue, id: string) => {
        if (panelIds.value.get(value) === id)
          panelIds.value.delete(value)
      },
    })

    return () => h(
      props.as,
      mergeProps(
        {
          'data-unos-tabs': '',
          'data-orientation': props.orientation,
        },
        // 最后合并用户属性：普通属性以用户值为准，`mergeProps` 会将用户事件处理器
        // 追加到内置处理器，而不是替换它们。
        attrs,
      ),
      slots.default?.({ selected: selected.value, select }),
    )
  },
})
