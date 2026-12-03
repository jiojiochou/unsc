import { computed, defineComponent, h, mergeProps, nextTick, onMounted, onUnmounted, provide, ref, Teleport, useId, watch } from 'vue'
import { MODAL_CONTEXT } from './context'
import {
  getFocusableElements,
  hideBackground,
  isTopModal,
  lockBodyScroll,
  popModal,
  pushModal,
  restoreBackground,
  unlockBodyScroll,
} from './utils'

/**
 * Modal（根组件）
 *
 * 无样式且符合无障碍规范的对话框。组件不提供自己的样式，只负责行为和语义，
 * 并提供 `data-state` 与插槽参数，方便你编写 CSS。它为所有子组件
 * （`ModalOverlay`、`ModalPanel`、`ModalTitle` 等）提供上下文，并管理：
 *
 * - 焦点陷阱（Tab / Shift+Tab 在弹窗内循环，焦点离开时会拉回）
 * - 焦点还原（关闭时将焦点还原到触发元素）
 * - Escape 键关闭，嵌套时只作用于最上层弹窗
 * - 带滚动条宽度补偿的引用计数滚动锁定
 * - 打开时对读屏软件隐藏页面其余内容
 * - 将 ARIA 属性连接到 `ModalTitle` 和 `ModalDescription`
 *
 * @example
 * ```vue
 * <Modal v-model:open="isOpen" append-to="body" class="fixed inset-0">
 *   <ModalOverlay class="overlay" />
 *   <ModalPanel class="panel">
 *     <ModalTitle>付款成功</ModalTitle>
 *     <ModalDescription>我们已经把收据发到你的邮箱。</ModalDescription>
 *     <ModalClose>知道了</ModalClose>
 *   </ModalPanel>
 * </Modal>
 * ```
 */
export const Modal = defineComponent({
  name: 'Modal',
  // 手动合并属性，使用户传入的处理器会追加到内置处理器，而不是将其替换，
  // 同时保证弹窗完全不渲染时不会留下多余属性。
  inheritAttrs: false,
  props: {
    /** 容器元素的 HTML id，未传入时自动生成。 */
    id: { type: String, default: () => `${useId()}-unsc-modal` },
    /** 要渲染的 HTML 标签，默认值为 `div`。 */
    as: { type: String, default: 'div' },
    /** 弹窗是否可见，配合 `v-model:open` 使用。 */
    open: { type: Boolean, default: false },
    /** Teleport 目标的 CSS 选择器（例如 `"body"`、`"#app"`）。 */
    appendTo: { type: String, default: '' },
    /**
     * 关闭时从 DOM 移除弹窗，默认值为 `true`。
     *
     * 设为 `false` 可保留挂载状态，此时会标记 `inert` 并设置
     * `data-state="closed"`，便于用 CSS 过渡控制开关。在这种模式下，
     * 元素的视觉隐藏由你的样式表负责。
     */
    unmount: { type: Boolean, default: true },
    /** 弹窗打开时锁定 body 滚动，默认值为 `true`。 */
    lockScroll: { type: Boolean, default: true },
    /**
     * 弹窗打开时将外部内容标记为 `aria-hidden`，使读屏软件无法访问背后的页面。
     * 默认值为 `true`。
     */
    inertBackground: { type: Boolean, default: true },
    /**
     * 接收初始焦点元素的 CSS 选择器。
     * 为空（默认值）时使用弹窗内第一个可聚焦元素。
     */
    initialFocus: { type: String, default: '' },
    /** 按下 Escape 键时关闭弹窗，默认值为 `true`。 */
    closeOnEscape: { type: Boolean, default: true },
    /** 点击 `<ModalOverlay />` 时关闭弹窗，默认值为 `true`。 */
    closeOnOverlayClick: { type: Boolean, default: true },
  },
  emits: {
    'update:open': (_value: boolean) => true,
    'closed': () => true,
  },
  setup(props, { slots, emit, attrs }) {
    const modalRef = ref<HTMLElement>()
    const titleId = ref<string>()
    const descriptionId = ref<string>()
    const previouslyFocused = ref<HTMLElement | null>(null)

    /** 此实例在全局弹窗栈中的标识。 */
    const token = Symbol('unsc-modal')

    let openedAtLeastOnce = false
    let active = false
    let scrollLocked = false
    let backgroundHidden = false

    // -- 提供上下文 -------------------------------------------------------

    const close = () => {
      emit('update:open', false)
    }

    provide(MODAL_CONTEXT, {
      open: computed(() => props.open),
      close,
      closeOnOverlayClick: computed(() => props.closeOnOverlayClick),
      titleId,
      descriptionId,
      registerTitleId: (id: string) => {
        titleId.value = id
      },
      unregisterTitleId: (id: string) => {
        // 防止替换标题先于当前标题卸载：此时清除 ID 会误删仍然有效的引用。
        if (titleId.value === id)
          titleId.value = undefined
      },
      registerDescriptionId: (id: string) => {
        descriptionId.value = id
      },
      unregisterDescriptionId: (id: string) => {
        if (descriptionId.value === id)
          descriptionId.value = undefined
      },
    })

    // -- 键盘 ------------------------------------------------------

    /**
     * Escape 监听在 `document` 上，而不是容器上：点击遮罩后焦点会移到 `<body>`，
     * 容器范围内的监听器无法捕获此时的按键。
     */
    function handleDocumentKeydown(event: KeyboardEvent) {
      if (event.key !== 'Escape' || !props.closeOnEscape)
        return
      // 嵌套弹窗中只有最上层的弹窗应该响应。
      if (!isTopModal(token))
        return

      event.stopPropagation()
      close()
    }

    /** Tab / Shift+Tab：在弹窗内循环焦点，而不是让焦点离开。 */
    function handleKeydown(event: KeyboardEvent) {
      if (event.key !== 'Tab' || !modalRef.value)
        return

      const focusable = getFocusableElements(modalRef.value)
      if (focusable.length === 0) {
        event.preventDefault()
        return
      }

      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      const activeElement = document.activeElement
      const outsideModal = !modalRef.value.contains(activeElement)

      if (event.shiftKey) {
        if (activeElement === first || outsideModal) {
          event.preventDefault()
          last.focus()
        }
      }
      else {
        if (activeElement === last || outsideModal) {
          event.preventDefault()
          first.focus()
        }
      }
    }

    /**
     * 焦点陷阱的最后一道防线：Tab 处理键盘导航，这里捕获其他方式移动的焦点
     * （浏览器界面、第三方代码意外调用 `.focus()` 等）。
     */
    function handleFocusIn(event: FocusEvent) {
      const el = modalRef.value
      if (!el || !isTopModal(token))
        return

      const target = event.target as Node | null
      if (target && el.contains(target))
        return

      const focusable = getFocusableElements(el)
      ;(focusable[0] ?? el).focus()
    }

    // -- 焦点 ---------------------------------------------------------

    function focusInitialElement(el: HTMLElement) {
      if (props.initialFocus) {
        const target = el.querySelector<HTMLElement>(props.initialFocus)
        if (target) {
          target.focus()
          return
        }
      }

      // 否则使用第一个可聚焦元素，找不到时回退到容器本身。
      // 容器带有 tabindex="-1"，因此可以通过脚本聚焦。
      const focusable = getFocusableElements(el)
      ;(focusable[0] ?? el).focus()
    }

    // -- 打开 / 关闭副作用 -------------------------------------

    function activate() {
      if (active)
        return
      active = true

      // 记住当前焦点元素，以便稍后还原。
      previouslyFocused.value = document.activeElement as HTMLElement | null
      pushModal(token)

      if (props.lockScroll) {
        lockBodyScroll()
        scrollLocked = true
      }

      document.addEventListener('keydown', handleDocumentKeydown, true)
      document.addEventListener('focusin', handleFocusIn, true)

      // 等待容器存在后再操作其周围的 DOM。
      nextTick(() => {
        const el = modalRef.value
        if (!active || !el)
          return

        if (props.inertBackground) {
          hideBackground(el)
          backgroundHidden = true
        }

        focusInitialElement(el)
      })
    }

    function deactivate() {
      if (!active)
        return
      active = false

      popModal(token)
      document.removeEventListener('keydown', handleDocumentKeydown, true)
      document.removeEventListener('focusin', handleFocusIn, true)

      // 还原焦点前先取消背景隐藏：触发元素通常就是刚才标记为 `aria-hidden` 的节点之一。
      if (backgroundHidden) {
        restoreBackground()
        backgroundHidden = false
      }

      if (scrollLocked) {
        unlockBodyScroll()
        scrollLocked = false
      }

      const trigger = previouslyFocused.value
      previouslyFocused.value = null
      if (trigger?.isConnected)
        trigger.focus()
    }

    watch(
      () => props.open,
      (open) => {
        if (open) {
          openedAtLeastOnce = true
          activate()
          return
        }

        // 弹窗打开前无需清理，也无需触发关闭通知。
        if (!openedAtLeastOnce)
          return

        deactivate()
        emit('closed')
      },
    )

    // 初始状态为打开的弹窗在挂载后完成设置。不用 `watch` 的 `immediate`：
    // 它会在 setup 阶段执行，而服务端渲染时没有 `document`；`onMounted` 只在浏览器里运行。
    onMounted(() => {
      if (props.open) {
        openedAtLeastOnce = true
        activate()
      }
    })

    // -- 清理 -------------------------------------------------------

    onUnmounted(() => {
      // 防止弹窗在打开状态下被销毁后，页面仍处于滚动锁定或背景 aria-hidden 状态。
      deactivate()
    })

    // -- 渲染 --------------------------------------------------------

    function renderModal() {
      return h(
        props.as,
        mergeProps(
          {
            'id': props.id,
            'ref': modalRef,

            // 仅在 `unmount` 为 false 时可见。这里使用 `inert` 而不是 `hidden`，
            // 因为 `hidden` 等同于 `display: none`，会使此模式所需的 CSS 过渡失效。
            // 无论哪种方式，弹窗都不可交互且不在无障碍树中；视觉隐藏由调用方通过
            // `[data-state="closed"]` 完成。
            'inert': props.open ? undefined : true,

            // 样式钩子：用户 CSS 中的 `[data-state="open"] { … }`。
            'data-state': props.open ? 'open' : 'closed',

            // 可通过脚本聚焦，但不会被 Tab 选中；焦点陷阱会在可聚焦后代之间循环。
            'tabindex': '-1',

            // ARIA 属性
            'role': 'dialog',
            'aria-modal': props.open ? 'true' : undefined,
            'aria-labelledby': titleId.value || undefined,
            'aria-describedby': descriptionId.value || undefined,

            // 键盘事件
            'onKeydown': handleKeydown,
          },
          // 最后合并用户属性：普通属性以用户值为准，`mergeProps` 会将用户事件处理器
          // 追加到内置处理器，而不是替换它们。
          attrs,
        ),
        slots.default?.({ open: props.open, close }),
      )
    }

    return () => {
      if (props.unmount && !props.open)
        return null

      const vnode = renderModal()
      return props.appendTo ? h(Teleport, { to: props.appendTo }, vnode) : vnode
    }
  },
})
