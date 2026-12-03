import type { SelectModelValue, SelectMoveTarget, SelectOptionRecord, SelectOptionValue } from './context'
import { computed, defineComponent, h, mergeProps, nextTick, onMounted, onUnmounted, provide, ref, shallowRef, watch } from 'vue'
import { SELECT_CONTEXT } from './context'
import { createTypeahead, navigableOptions, nextIndex, sortByDocumentOrder } from './utils'

/** 把 `modelValue` 归一成数组，内部只处理数组这一种形态。 */
function toArray(value: SelectModelValue): SelectOptionValue[] {
  if (value === undefined || value === null)
    return []
  return Array.isArray(value) ? [...value] : [value]
}

/**
 * Select（根组件）
 *
 * 无样式且符合无障碍规范的下拉选择器。组件不提供自己的样式，只负责行为和语义，
 * 并提供 `data-state` 与插槽参数，方便你编写 CSS。它为所有子组件
 * （`SelectTrigger`、`SelectValue`、`SelectOptions`、`SelectOption` 等）
 * 提供上下文，并管理：
 *
 * - 方向键移动高亮项，Home / End 跳到首尾，Enter / Space 选中
 * - 焦点始终留在触发器上，高亮项通过 `aria-activedescendant` 告知读屏软件
 * - 首字母跳转：连续按键累积成查询串，停顿后重置
 * - Escape 与点击外部关闭，嵌套时只作用于最上层
 * - 单选 / 多选（`multiple`），以及受控与非受控两种用法
 * - 将 ARIA 属性在触发器、浮层与选项之间连接起来
 *
 * @example
 * ```vue
 * <Select v-model="city">
 *   <SelectTrigger>
 *     <SelectValue placeholder="选择城市" />
 *   </SelectTrigger>
 *   <SelectOptions>
 *     <SelectOption value="bj">北京</SelectOption>
 *     <SelectOption value="sh">上海</SelectOption>
 *   </SelectOptions>
 * </Select>
 * ```
 */
export const Select = defineComponent({
  name: 'Select',
  // 手动合并属性，使用户传入的处理器会追加到内置处理器，而不是将其替换。
  inheritAttrs: false,
  props: {
    /** 要渲染的 HTML 标签，默认值为 `div`。 */
    as: { type: String, default: 'div' },
    /**
     * 当前选中的值，配合 `v-model` 使用。
     * 多选时是数组，单选时是单个值。
     */
    modelValue: {
      type: [String, Number, Array] as unknown as () => SelectModelValue,
      default: undefined,
    },
    /**
     * 非受控模式下的初始选中值。
     *
     * 不传 `v-model` 时组件自己维护选中状态，此 prop 决定初始值。
     */
    defaultValue: {
      type: [String, Number, Array] as unknown as () => SelectModelValue,
      default: undefined,
    },
    /** 允许选中多项，默认值为 `false`。选中值变为数组。 */
    multiple: { type: Boolean, default: false },
    /** 浮层是否展开，配合 `v-model:open` 使用。不传则由组件自己维护。 */
    open: { type: Boolean, default: undefined },
    /** 禁用整个选择器：不可展开，也不可选择。 */
    disabled: { type: Boolean, default: false },
    /** 未选中任何值时 `<SelectValue />` 显示的占位文字。 */
    placeholder: { type: String, default: '' },
    /**
     * 选中后关闭浮层，默认单选为 `true`、多选为 `false`。
     *
     * 多选时通常要连续选多项，关掉浮层反而碍事，因此默认不关。
     */
    closeOnSelect: { type: Boolean, default: undefined },
    /** 按下 Escape 键时关闭浮层，默认值为 `true`。 */
    closeOnEscape: { type: Boolean, default: true },
    /** 点击组件外部时关闭浮层，默认值为 `true`。 */
    closeOnClickOutside: { type: Boolean, default: true },
    /**
     * 收起时 `<SelectOptions />` 从 DOM 中移除，默认值为 `true`。
     *
     * 设为 `false` 可保留挂载状态，此时会标记 `hidden` 并设置
     * `data-state="closed"`，用于保留滚动位置或做 CSS 过渡。
     */
    unmount: { type: Boolean, default: true },
    /** 方向键走到两端时绕回另一端，默认值为 `true`。 */
    loop: { type: Boolean, default: true },
    /** 首字母跳转的按键间隔（毫秒），超过则重新开始一个查询串。 */
    typeaheadTimeout: { type: Number, default: 500 },
  },
  emits: {
    'update:modelValue': (_value: SelectModelValue) => true,
    'update:open': (_value: boolean) => true,
    'change': (_value: SelectModelValue) => true,
  },
  setup(props, { slots, attrs, emit }) {
    const rootEl = ref<HTMLElement>()
    const listEl = shallowRef<HTMLElement>()
    const options = shallowRef<SelectOptionRecord[]>([])

    // 用响应式 Map 而不是普通 Map：触发器早于选项挂载，首次渲染时拿不到选项 ID，
    // 必须在对方注册后重新渲染补上 `aria-activedescendant`。
    const optionIds = ref(new Map<SelectOptionValue, string>())
    const triggerId = ref<string>()
    const listId = ref<string>()
    const labelId = ref<string>()

    // 选中项的文字要在选项卸载后仍然可读：浮层默认收起时选项并不在 DOM 中，
    // 而触发器上的 `<SelectValue />` 一直要显示它。
    const labels = ref(new Map<SelectOptionValue, string>())

    // -- 选中状态 ---------------------------------------------------------

    // 内部状态只在非受控模式下生效。判断依据是 `modelValue` 是否被传入，
    // 而不是它是否有值：受控用法一开始往往是 `undefined`（还没选中任何项）。
    const uncontrolledValue = shallowRef<SelectOptionValue[]>(toArray(props.defaultValue))
    const isValueControlled = computed(() => props.modelValue !== undefined)
    const selected = computed(() => (
      isValueControlled.value ? toArray(props.modelValue) : uncontrolledValue.value
    ))

    /** 按 `multiple` 把内部数组还原成对外的形态。 */
    function toModelValue(values: SelectOptionValue[]): SelectModelValue {
      if (props.multiple)
        return values
      return values.length > 0 ? values[0] : undefined
    }

    function commit(values: SelectOptionValue[]) {
      if (!isValueControlled.value)
        uncontrolledValue.value = values

      const next = toModelValue(values)
      emit('update:modelValue', next)
      emit('change', next)
    }

    // -- 展开状态 ---------------------------------------------------------

    const uncontrolledOpen = shallowRef(false)
    const isOpenControlled = computed(() => props.open !== undefined)
    const open = computed(() => (
      isOpenControlled.value ? props.open! : uncontrolledOpen.value
    ))

    function setOpen(value: boolean) {
      if (props.disabled && value)
        return
      if (value === open.value)
        return

      if (!isOpenControlled.value)
        uncontrolledOpen.value = value

      emit('update:open', value)
    }

    // -- 高亮项 -----------------------------------------------------------

    const active = shallowRef<SelectOptionValue | undefined>()

    /**
     * 因展开而推迟的一次操作。
     *
     * 收起状态下按方向键或字母时，选项还没挂载（默认 `unmount` 为 true），
     * 必须先展开再操作。展开后的初始高亮同样要等选项挂载，两者都排在
     * 同一个 tick 里 —— 交给各自的 `nextTick` 会让先后顺序取决于回调注册时机，
     * 初始高亮可能反过来盖掉这次操作的结果。
     */
    let pendingAfterOpen: (() => void) | undefined

    function setActive(value: SelectOptionValue | undefined) {
      active.value = value
    }

    const typeahead = createTypeahead(props.typeaheadTimeout)

    /** 当前高亮项在可导航选项中的下标，`-1` 表示没有高亮。 */
    function activeIndex(records: SelectOptionRecord[]) {
      return records.findIndex(record => record.value === active.value)
    }

    function moveWithin(records: SelectOptionRecord[], target: SelectMoveTarget) {
      if (records.length === 0)
        return

      const current = activeIndex(records)
      let index: number
      switch (target) {
        case 'first':
          index = 0
          break
        case 'last':
          index = records.length - 1
          break
        case 'next':
          index = nextIndex(current, 1, records.length, props.loop)
          break
        case 'previous':
          index = nextIndex(current, -1, records.length, props.loop)
          break
      }

      const record = records[index]
      if (record)
        setActive(record.value)
    }

    function move(target: SelectMoveTarget) {
      // 收起状态下先展开。展开本身已经把高亮放到选中项上，所以这里不再移动一格 ——
      // 选了「广州」的人按 ↓ 是想看看列表，不是想直接跳到下一项。
      // 只有在没有选中值时才按来的方向决定落在首尾哪一端。
      if (!open.value) {
        const edge = target === 'previous' || target === 'last' ? 'last' : 'first'
        pendingAfterOpen = () => {
          if (selected.value.length > 0)
            return
          moveWithin(navigableOptions(options.value), edge)
        }
        setOpen(true)
        return
      }

      moveWithin(navigableOptions(options.value), target)
    }

    function applyTypeahead(char: string) {
      const records = navigableOptions(options.value)
      if (records.length === 0)
        return false

      const record = typeahead.match(char, records, activeIndex(records))
      if (!record)
        return false

      setActive(record.value)
      return true
    }

    function handleTypeahead(char: string) {
      // 收起状态下选项还没挂载（默认 `unmount` 为 true），没有可匹配的文字。
      // 先展开再应用这次按键 —— 而不是像原生 `<select>` 那样不展开就改值。
      if (!open.value) {
        pendingAfterOpen = () => applyTypeahead(char)
        setOpen(true)
        return true
      }

      return applyTypeahead(char)
    }

    // -- 选择 -------------------------------------------------------------

    function isSelected(value: SelectOptionValue) {
      return selected.value.includes(value)
    }

    /** 选中后是否关闭浮层：未显式指定时，单选关、多选不关。 */
    const shouldCloseOnSelect = computed(() => (
      props.closeOnSelect === undefined ? !props.multiple : props.closeOnSelect
    ))

    function select(value: SelectOptionValue) {
      if (props.disabled)
        return

      if (props.multiple) {
        const current = selected.value
        commit(
          current.includes(value)
            ? current.filter(item => item !== value)
            : [...current, value],
        )
      }
      else if (!isSelected(value)) {
        commit([value])
      }

      setActive(value)

      if (shouldCloseOnSelect.value)
        setOpen(false)
    }

    // -- 展开 / 收起副作用 ------------------------------------------------

    watch(open, (value) => {
      typeahead.reset()

      if (!value) {
        // 收起时清掉高亮：重新展开应该回到选中项，而不是上次划到哪算哪。
        setActive(undefined)
        pendingAfterOpen = undefined
        return
      }

      // 选项要等一次 tick 才挂载完（默认 `unmount` 为 true）。
      nextTick(() => {
        if (!open.value)
          return

        const records = navigableOptions(options.value)
        // 展开时高亮已选中的项，方便方向键从当前值继续走；没有选中值则落在第一项。
        const current = selected.value.find(value => (
          records.some(record => record.value === value)
        ))
        setActive(current ?? records[0]?.value)

        // 因展开而推迟的按键在初始高亮之后执行，从而在它的基础上继续移动。
        const pending = pendingAfterOpen
        pendingAfterOpen = undefined
        pending?.()
      })
    })

    /**
     * Escape 与外部点击都监听在文档层面，而不是根节点上：浮层可能被
     * Teleport 传送到别处，此时它不再是根节点的后代，根节点范围内的监听器
     * 既收不到浮层内的按键，也无法判断点击到底在不在组件内部。
     *
     * 具体挂在 `window` 而不是 `document` 上，是为了嵌在 `<Modal />` 里的情况：
     * 两者都用捕获阶段监听 Escape，而捕获从 `window` 开始往下走 ——
     * 挂在 `window` 上才能先于弹窗拿到按键，用 `stopPropagation` 把它挡住。
     * 否则按 Escape 会连浮层带弹窗一起关掉，而用户只是想收起浮层。
     * （同为 document 时先后顺序取决于注册次序，父组件的 `setup` 先跑，弹窗总是赢。）
     */
    function handleDocumentKeydown(event: KeyboardEvent) {
      if (event.key !== 'Escape' || !props.closeOnEscape || !open.value)
        return

      event.stopPropagation()
      setOpen(false)
    }

    function handleDocumentPointerdown(event: Event) {
      if (!props.closeOnClickOutside || !open.value)
        return

      const target = event.target as Node | null
      if (!target)
        return
      if (rootEl.value?.contains(target) || listEl.value?.contains(target))
        return

      setOpen(false)
    }

    function syncDocumentListeners(value: boolean) {
      if (value) {
        window.addEventListener('keydown', handleDocumentKeydown, true)
        // 用 pointerdown 而不是 click：拖拽起点在浮层内、终点在外面时，
        // click 的 target 会落在外部元素上，浮层会被误关。
        document.addEventListener('pointerdown', handleDocumentPointerdown, true)
      }
      else {
        window.removeEventListener('keydown', handleDocumentKeydown, true)
        document.removeEventListener('pointerdown', handleDocumentPointerdown, true)
      }
    }

    // 不用 `immediate`：它会在 setup 阶段执行，而服务端渲染时没有 `window`。
    // 初始即展开的情况交给 `onMounted`，它只在浏览器里运行。
    watch(open, syncDocumentListeners)
    onMounted(() => {
      if (open.value)
        syncDocumentListeners(true)
    })

    onUnmounted(() => {
      // 防止浮层在展开状态下被销毁后，监听器仍留在页面上。
      window.removeEventListener('keydown', handleDocumentKeydown, true)
      document.removeEventListener('pointerdown', handleDocumentPointerdown, true)
      typeahead.reset()
    })

    // 禁用后要收起：否则浮层会一直挂在页面上，而触发器已经不响应任何操作了。
    watch(() => props.disabled, (disabled) => {
      if (disabled)
        setOpen(false)
    })

    // -- 提供上下文 -------------------------------------------------------

    provide(SELECT_CONTEXT, {
      selected,
      isSelected,
      select,
      multiple: computed(() => props.multiple),
      disabled: computed(() => props.disabled),
      placeholder: computed(() => props.placeholder),
      labelFor: (value: SelectOptionValue) => labels.value.get(value),

      open,
      setOpen,
      unmount: computed(() => props.unmount),

      active: computed(() => active.value),
      setActive,
      move,
      typeahead: handleTypeahead,

      options,
      registerOption: (record: SelectOptionRecord) => {
        // shallowRef 只在整体替换时触发更新，因此这里重建数组而不是原地 push。
        options.value = sortByDocumentOrder([
          ...options.value.filter(item => item.el !== record.el),
          record,
        ])
        labels.value.set(record.value, record.label)
      },
      unregisterOption: (el: HTMLElement) => {
        options.value = options.value.filter(item => item.el !== el)
        // 刻意不删 `labels`：浮层收起后选项就卸载了，但触发器还要显示选中项的文字。
      },
      optionIdFor: (value: SelectOptionValue) => optionIds.value.get(value),
      registerOptionId: (value: SelectOptionValue, id: string) => {
        optionIds.value.set(value, id)
      },
      unregisterOptionId: (value: SelectOptionValue, id: string) => {
        // 防止替换选项先于当前选项卸载：此时删除 ID 会误删仍然有效的引用。
        if (optionIds.value.get(value) === id)
          optionIds.value.delete(value)
      },

      triggerId,
      registerTriggerId: (id: string) => {
        triggerId.value = id
      },
      unregisterTriggerId: (id: string) => {
        if (triggerId.value === id)
          triggerId.value = undefined
      },
      listId,
      registerListId: (id: string) => {
        listId.value = id
      },
      unregisterListId: (id: string) => {
        if (listId.value === id)
          listId.value = undefined
      },
      labelId,
      registerLabelId: (id: string) => {
        labelId.value = id
      },
      unregisterLabelId: (id: string) => {
        if (labelId.value === id)
          labelId.value = undefined
      },

      setListEl: (el: HTMLElement | undefined) => {
        listEl.value = el
      },
    })

    // -- 渲染 -------------------------------------------------------------

    return () => h(
      props.as,
      mergeProps(
        {
          'ref': rootEl,
          'data-unsc-select': '',
          // 样式钩子：用户 CSS 中的 `[data-state="open"] { … }`。
          'data-state': open.value ? 'open' : 'closed',
          'data-disabled': props.disabled ? '' : undefined,
          'data-multiple': props.multiple ? '' : undefined,
        },
        // 最后合并用户属性：普通属性以用户值为准，`mergeProps` 会将用户事件处理器
        // 追加到内置处理器，而不是替换它们。
        attrs,
      ),
      slots.default?.({
        open: open.value,
        // 单选时插槽参数给单个值，与 `v-model` 的形态保持一致。
        selected: toModelValue(selected.value),
        disabled: props.disabled,
        select,
        setOpen,
      }),
    )
  },
})
