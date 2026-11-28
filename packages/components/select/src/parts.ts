import type { SelectOptionValue } from './context'
import { computed, defineComponent, h, mergeProps, onMounted, onUnmounted, provide, ref, useId, watch } from 'vue'
import { SELECT_GROUP_CONTEXT, useSelectContext, useSelectGroupContext } from './context'
import { textFromVNodes } from './utils'

/**
 * 每个部件都带有 `data-state`，用户 CSS 可以据此判断浮层是否展开，
 * 例如 `.trigger[data-state="open"] { … }`，无需额外的 JS 连接。
 */
function stateAttrs(marker: string, open: boolean) {
  return {
    [marker]: '',
    'data-state': open ? 'open' : 'closed',
  }
}

/** 可以触发首字母跳转的按键：单个可打印字符，且不带修饰键。 */
function isTypeaheadKey(event: KeyboardEvent) {
  return event.key.length === 1
    && event.key !== ' '
    && !event.ctrlKey
    && !event.metaKey
    && !event.altKey
}

/**
 * 打开浮层的按钮，`role="combobox"`。
 *
 * 默认渲染为 `<button>`。渲染为其他标签时会补上 `tabindex` 与按键处理，
 * 保持键盘可操作性。
 *
 * 焦点始终留在这里 —— 浮层展开后焦点不会移到选项上，而是用
 * `aria-activedescendant` 告知读屏软件当前高亮的是哪一项。
 * 这样 Tab 键的行为和原生 `<select>` 一致，也不需要在关闭时还原焦点。
 */
export const SelectTrigger = defineComponent({
  name: 'SelectTrigger',
  inheritAttrs: false,
  props: {
    /** 要渲染的 HTML 标签，默认值为 `button`。 */
    as: { type: String, default: 'button' },
  },
  setup(props, { slots, attrs }) {
    const api = useSelectContext('SelectTrigger')
    const id = useId()

    api.registerTriggerId(id)
    // 没有这一步，浮层会继续通过 `aria-labelledby` 指向已经不在文档中的元素。
    onUnmounted(() => api.unregisterTriggerId(id))

    function handleKeydown(event: KeyboardEvent) {
      if (api.disabled.value)
        return

      switch (event.key) {
        case 'ArrowDown':
          event.preventDefault()
          // Alt+↓ 只展开不移动高亮，与原生 `<select>` 一致。
          if (event.altKey)
            api.setOpen(true)
          else
            api.move('next')
          return

        case 'ArrowUp':
          event.preventDefault()
          if (event.altKey) {
            api.setOpen(false)
            return
          }
          api.move('previous')
          return

        case 'Home':
          event.preventDefault()
          api.move('first')
          return

        case 'End':
          event.preventDefault()
          api.move('last')
          return

        case 'Enter':
        case ' ': {
          event.preventDefault()

          // 收起状态下这两个键负责展开。
          if (!api.open.value) {
            api.setOpen(true)
            return
          }

          const active = api.active.value
          if (active !== undefined)
            api.select(active)
          else
            api.setOpen(false)
          return
        }

        case 'Tab':
          // 不阻止默认行为：焦点应该照常离开选择器，只是顺手收起浮层。
          api.setOpen(false)
          return
      }

      if (isTypeaheadKey(event)) {
        // 只在命中选项时才吞掉按键，否则会挡住浏览器的原生快捷键。
        if (api.typeahead(event.key))
          event.preventDefault()
      }
    }

    function handleClick() {
      if (api.disabled.value)
        return
      api.setOpen(!api.open.value)
    }

    return () => {
      const isNativeButton = props.as === 'button'
      const activeValue = api.active.value

      return h(
        props.as,
        mergeProps(
          {
            'id': id,
            ...stateAttrs('data-unsc-select-trigger', api.open.value),
            'data-disabled': api.disabled.value ? '' : undefined,
            'data-placeholder': api.selected.value.length === 0 ? '' : undefined,

            // ARIA 属性
            'role': 'combobox',
            'aria-haspopup': 'listbox',
            'aria-expanded': api.open.value ? 'true' : 'false',
            // 默认收起时浮层会被卸载，此时不能指过去：`aria-controls` 指向
            // 不存在的 id 属于无效引用（axe 的 aria-valid-attr-value 会报错）。
            'aria-controls': api.open.value || !api.unmount.value
              ? api.listId.value
              : undefined,
            // 高亮项没有 DOM 焦点，靠这个属性让读屏软件播报它。
            'aria-activedescendant': api.open.value && activeValue !== undefined
              ? api.optionIdFor(activeValue)
              : undefined,
            'aria-labelledby': api.labelId.value,
            'aria-disabled': api.disabled.value ? 'true' : undefined,
            'aria-multiselectable': api.multiple.value ? 'true' : undefined,

            'onClick': handleClick,
            'onKeydown': handleKeydown,

            // 原生按钮用 `disabled` 会让元素无法聚焦，读屏用户就走不到它，
            // 也读不出这里有个禁用的选择器；改用 ARIA 表达禁用状态。
            ...(isNativeButton
              ? { type: 'button' }
              : { tabindex: api.disabled.value ? '-1' : '0' }),
          },
          attrs,
        ),
        slots.default?.({
          open: api.open.value,
          disabled: api.disabled.value,
        }),
      )
    }
  },
})

/**
 * 显示当前选中项的文字，未选中时显示占位文字。
 *
 * 文字取自对应 `<SelectOption />` 的纯文本内容，选项卸载后依然可读 ——
 * 浮层收起时选项并不在 DOM 中，但这里仍要显示选中的值。
 *
 * 需要自定义渲染（例如带图标或头像）时用默认插槽，插槽参数里有选中的值和文字。
 */
export const SelectValue = defineComponent({
  name: 'SelectValue',
  inheritAttrs: false,
  props: {
    /** 要渲染的 HTML 标签，默认值为 `span`。 */
    as: { type: String, default: 'span' },
    /** 未选中任何值时显示的文字，覆盖根节点 `<Select />` 上的同名 prop。 */
    placeholder: { type: String, default: undefined },
    /** 多选时连接各项文字的分隔符，默认值为 `", "`。 */
    separator: { type: String, default: ', ' },
  },
  setup(props, { slots, attrs }) {
    const api = useSelectContext('SelectValue')

    const labels = computed(() => api.selected.value.map(value => (
      // 选项从未挂载过时（例如受控模式下给了一个不存在的初始值）回退到值本身，
      // 总比什么都不显示要好。
      api.labelFor(value) ?? String(value)
    )))

    const isEmpty = computed(() => api.selected.value.length === 0)
    const placeholder = computed(() => props.placeholder ?? api.placeholder.value)

    return () => h(
      props.as,
      mergeProps(
        {
          ...stateAttrs('data-unsc-select-value', api.open.value),
          'data-placeholder': isEmpty.value ? '' : undefined,
        },
        attrs,
      ),
      slots.default?.({
        selected: api.multiple.value ? api.selected.value : api.selected.value[0],
        labels: labels.value,
        label: labels.value.join(props.separator),
        placeholder: placeholder.value,
      })
      // 无插槽时直接渲染文字。空字符串会让元素塌陷成零高度，
      // 用不换行空格占位，避免触发器在有无选中值之间跳高度。
      ?? (isEmpty.value ? (placeholder.value || ' ') : labels.value.join(props.separator)),
    )
  },
})

/**
 * 选项列表的浮层，`role="listbox"`。
 *
 * 默认在收起时从 DOM 移除，可通过根节点的 `:unmount="false"` 保留挂载状态。
 * 组件不负责定位 —— 浮层的位置、层级、进出场动画都交给你的 CSS。
 */
export const SelectOptions = defineComponent({
  name: 'SelectOptions',
  inheritAttrs: false,
  props: {
    /**
     * 要渲染的 HTML 标签，默认值为 `div`。
     *
     * 语义由 `role="listbox"` 承担，因此这里用 `div` 而不是 `ul` ——
     * 分组时 `<SelectGroup />` 嵌在里面，`li` 套 `li` 属于无效嵌套。
     */
    as: { type: String, default: 'div' },
  },
  setup(props, { slots, attrs }) {
    const api = useSelectContext('SelectOptions')
    const el = ref<HTMLElement>()
    const id = useId()

    api.registerListId(id)
    onUnmounted(() => api.unregisterListId(id))

    // 浮层可能被 Teleport 传送出去，不再是根节点的后代，
    // 「点击是否在组件外部」必须靠这个引用单独判断。
    watch(el, value => api.setListEl(value ?? undefined))
    onUnmounted(() => api.setListEl(undefined))

    return () => {
      if (api.unmount.value && !api.open.value)
        return null

      return h(
        props.as,
        mergeProps(
          {
            'id': id,
            'ref': el,
            ...stateAttrs('data-unsc-select-options', api.open.value),

            // 仅在 `unmount` 为 false 时可见。收起的浮层不可交互，也不进无障碍树。
            'hidden': api.open.value ? undefined : true,

            'role': 'listbox',
            'aria-multiselectable': api.multiple.value ? 'true' : undefined,
            // 焦点留在触发器上，因此浮层本身不进 Tab 序列。
            'aria-labelledby': api.labelId.value ?? api.triggerId.value,

            // 焦点不在浮层里，按键由触发器处理，这里不需要任何键盘逻辑。
            // 但要吞掉 mousedown 的默认行为：否则点击选项时焦点会离开触发器，
            // `aria-activedescendant` 也就失去了依附的元素。
            'onMousedown': (event: MouseEvent) => event.preventDefault(),
          },
          attrs,
        ),
        slots.default?.({ open: api.open.value }),
      )
    }
  },
})

/**
 * 单个选项，`role="option"`。
 *
 * 通过 `value` 与选中状态配对。高亮（键盘）和选中（已选）是两件独立的事，
 * 分别对应 `data-active` 和 `data-state="selected"`。
 */
export const SelectOption = defineComponent({
  name: 'SelectOption',
  inheritAttrs: false,
  props: {
    /** 要渲染的 HTML 标签，默认值为 `div`。 */
    as: { type: String, default: 'div' },
    /** 此选项的值，选中后写入 `v-model`。 */
    value: { type: [String, Number] as unknown as () => SelectOptionValue, required: true as const },
    /** 禁用此选项：不可点击，方向键与首字母跳转也会跳过它。 */
    disabled: { type: Boolean, default: false },
    /**
     * 此选项的纯文本内容。
     *
     * 默认从插槽内容里自动提取，供 `<SelectValue />` 回显和首字母跳转使用。
     * 插槽内容不是纯文本（例如只有图标）时，用这个 prop 显式指定。
     */
    label: { type: String, default: undefined },
  },
  setup(props, { slots, attrs }) {
    const api = useSelectContext('SelectOption')
    const el = ref<HTMLElement>()
    const id = useId()

    // Vue 会在执行 `onUnmounted` 之前把模板 ref 置空，那时再读 `el.value` 只会拿到
    // `null`，注册记录就永远删不掉了。所以额外留一份引用专供注销使用。
    let registered: HTMLElement | undefined

    // 渲染时从插槽内容里提取出来的文字，`label` prop 优先。
    let renderedLabel = ''

    const isSelected = computed(() => api.isSelected(props.value))
    const isActive = computed(() => api.active.value === props.value)

    api.registerOptionId(props.value, id)
    // 没有这一步，触发器会继续通过 `aria-activedescendant` 指向已经不在文档中的元素。
    onUnmounted(() => api.unregisterOptionId(props.value, id))

    // `value` 变化时把 ID 映射迁移到新的键上，否则触发器会找不到这个选项。
    watch(() => props.value, (value, previous) => {
      api.unregisterOptionId(previous, id)
      api.registerOptionId(value, id)
    })

    function register() {
      if (!el.value)
        return
      registered = el.value
      api.registerOption({
        value: props.value,
        el: el.value,
        disabled: props.disabled,
        label: props.label ?? renderedLabel,
      })
    }

    onMounted(register)

    // 重新注册以更新记录：`value` / `disabled` / `label` 变了，
    // 键盘导航和 `<SelectValue />` 都要跟着变。
    watch([() => props.value, () => props.disabled, () => props.label], register)

    onUnmounted(() => {
      if (registered)
        api.unregisterOption(registered)
    })

    function handleClick() {
      if (props.disabled)
        return
      api.select(props.value)
    }

    /**
     * 鼠标移到选项上时同步高亮，让键盘和鼠标共用一个「当前项」，
     * 不会出现鼠标指着一项、方向键却从另一项开始走的情况。
     */
    function handlePointermove() {
      if (props.disabled || isActive.value)
        return
      api.setActive(props.value)
    }

    return () => {
      const children = slots.default?.({
        selected: isSelected.value,
        active: isActive.value,
        disabled: props.disabled,
      })

      // 每次渲染都重新提取：插槽内容可能是动态的（例如 `{{ item.name }}`）。
      const text = textFromVNodes(children)
      if (text !== renderedLabel) {
        renderedLabel = text
        // 已经注册过才需要补一次：首次渲染时 `onMounted` 还没跑，
        // 它会带着这里刚算出的文字去注册。
        if (registered && props.label === undefined)
          register()
      }

      return h(
        props.as,
        mergeProps(
          {
            'id': id,
            'ref': el,

            // 样式钩子：高亮与选中是两件独立的事，分别用不同的属性表达。
            'data-unsc-select-option': '',
            'data-state': isSelected.value ? 'selected' : 'unselected',
            'data-active': isActive.value ? '' : undefined,
            'data-disabled': props.disabled ? '' : undefined,

            'role': 'option',
            'aria-selected': isSelected.value ? 'true' : 'false',
            'aria-disabled': props.disabled ? 'true' : undefined,

            'onClick': handleClick,
            'onPointermove': handlePointermove,
          },
          attrs,
        ),
        children,
      )
    }
  },
})

/**
 * 选择器的可见标签。
 *
 * 生成唯一的 `id` 并注册到父级 `Select`，以便连接到触发器的 `aria-labelledby`。
 * 使用此组件（或在 `SelectTrigger` 上设置 `aria-label`）为读屏用户提供名称。
 *
 * 刻意不渲染成 `<label for>`：触发器是按钮而不是表单控件，
 * `for` 指过去在部分浏览器里不会把点击转发过来。
 */
export const SelectLabel = defineComponent({
  name: 'SelectLabel',
  inheritAttrs: false,
  props: {
    /** 要渲染的 HTML 标签，默认值为 `span`。 */
    as: { type: String, default: 'span' },
  },
  setup(props, { slots, attrs }) {
    const api = useSelectContext('SelectLabel')
    const id = useId()

    api.registerLabelId(id)
    onUnmounted(() => api.unregisterLabelId(id))

    return () => h(
      props.as,
      mergeProps({ id, ...stateAttrs('data-unsc-select-label', api.open.value) }, attrs),
      slots.default?.({ open: api.open.value }),
    )
  },
})

/**
 * 一组相关选项，`role="group"`。
 *
 * 与 `<SelectGroupLabel />` 配合使用，读屏软件会在进入分组时播报组名。
 */
export const SelectGroup = defineComponent({
  name: 'SelectGroup',
  inheritAttrs: false,
  props: {
    /** 要渲染的 HTML 标签，默认值为 `div`。 */
    as: { type: String, default: 'div' },
  },
  setup(props, { slots, attrs }) {
    const api = useSelectContext('SelectGroup')
    const labelId = ref<string>()

    provide(SELECT_GROUP_CONTEXT, {
      labelId,
      registerLabelId: (id: string) => {
        labelId.value = id
      },
      unregisterLabelId: (id: string) => {
        if (labelId.value === id)
          labelId.value = undefined
      },
    })

    return () => h(
      props.as,
      mergeProps(
        {
          ...stateAttrs('data-unsc-select-group', api.open.value),
          'role': 'group',
          'aria-labelledby': labelId.value,
        },
        attrs,
      ),
      slots.default?.({ open: api.open.value }),
    )
  },
})

/**
 * 分组的标题。
 *
 * 生成唯一的 `id` 并注册到父级 `SelectGroup`，连接到它的 `aria-labelledby`。
 * 它本身不是选项，方向键会跳过它。
 */
export const SelectGroupLabel = defineComponent({
  name: 'SelectGroupLabel',
  inheritAttrs: false,
  props: {
    /** 要渲染的 HTML 标签，默认值为 `div`。 */
    as: { type: String, default: 'div' },
  },
  setup(props, { slots, attrs }) {
    const group = useSelectGroupContext('SelectGroupLabel')
    const id = useId()

    group.registerLabelId(id)
    onUnmounted(() => group.unregisterLabelId(id))

    return () => h(
      props.as,
      mergeProps({ id, 'data-unsc-select-group-label': '' }, attrs),
      slots.default?.(),
    )
  },
})
