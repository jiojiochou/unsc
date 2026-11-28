import { defineComponent, h, mergeProps, onUnmounted, useId } from 'vue'
import { useModalContext } from './context'

/**
 * 每个部件都带有 `data-state`，用户 CSS 可以据此判断弹窗是否打开，
 * 例如 `.panel[data-state="open"] { … }`，无需额外的 JS 连接。
 */
function stateAttrs(marker: string, open: boolean) {
  return {
    [marker]: '',
    'data-state': open ? 'open' : 'closed',
  }
}

/**
 * 位于弹窗主体后方的遮罩层。
 *
 * 点击遮罩自身（不含其子元素）会关闭父级 `Modal`，
 * 除非传入 `:close-on-overlay-click="false"`。
 */
export const ModalOverlay = defineComponent({
  name: 'ModalOverlay',
  inheritAttrs: false,
  props: {
    /** 要渲染的 HTML 标签，默认值为 `div`。 */
    as: { type: String, default: 'div' },
  },
  setup(props, { slots, attrs }) {
    const api = useModalContext('ModalOverlay')

    function handleClick(event: MouseEvent) {
      // 只响应对遮罩自身的点击，不响应其后代元素的点击。
      if (event.target !== event.currentTarget)
        return
      if (!api.closeOnOverlayClick.value)
        return

      event.preventDefault()
      event.stopPropagation()
      api.close()
    }

    return () => h(
      props.as,
      mergeProps(
        { ...stateAttrs('data-unsc-overlay', api.open.value), onClick: handleClick },
        attrs,
      ),
      slots.default?.({ open: api.open.value }),
    )
  },
})

/**
 * 可见的弹窗主体，用于承载标题、内容和操作等。
 *
 * 通常放在 `ModalOverlay` 内部，使遮罩吸收外部点击。
 */
export const ModalPanel = defineComponent({
  name: 'ModalPanel',
  inheritAttrs: false,
  props: {
    /** 要渲染的 HTML 标签，默认值为 `div`。 */
    as: { type: String, default: 'div' },
  },
  setup(props, { slots, attrs }) {
    const api = useModalContext('ModalPanel')

    return () => h(
      props.as,
      mergeProps(stateAttrs('data-unsc-panel', api.open.value), attrs),
      slots.default?.({ open: api.open.value }),
    )
  },
})

/**
 * 弹窗标题。
 *
 * 生成唯一的 `id` 并注册到父级 `Modal`，以便连接到 `aria-labelledby`。
 * 使用此组件（或在 `Modal` 上设置 `aria-label`）为读屏用户提供对话框名称。
 */
export const ModalTitle = defineComponent({
  name: 'ModalTitle',
  inheritAttrs: false,
  props: {
    /** 要渲染的 HTML 标签，默认值为 `h2`。 */
    as: { type: String, default: 'h2' },
  },
  setup(props, { slots, attrs }) {
    const api = useModalContext('ModalTitle')
    const id = useId()

    api.registerTitleId(id)
    // 没有这一步，弹窗会继续通过 `aria-labelledby` 指向已经不在文档中的元素。
    onUnmounted(() => api.unregisterTitleId(id))

    return () => h(
      props.as,
      mergeProps({ id, ...stateAttrs('data-unsc-title', api.open.value) }, attrs),
      slots.default?.({ open: api.open.value }),
    )
  },
})

/**
 * 对弹窗用途的较长文字说明。
 *
 * 生成唯一的 `id` 并注册到父级 `Modal`，以便连接到 `aria-describedby`。
 */
export const ModalDescription = defineComponent({
  name: 'ModalDescription',
  inheritAttrs: false,
  props: {
    /** 要渲染的 HTML 标签，默认值为 `p`。 */
    as: { type: String, default: 'p' },
  },
  setup(props, { slots, attrs }) {
    const api = useModalContext('ModalDescription')
    const id = useId()

    api.registerDescriptionId(id)
    onUnmounted(() => api.unregisterDescriptionId(id))

    return () => h(
      props.as,
      mergeProps({ id, ...stateAttrs('data-unsc-description', api.open.value) }, attrs),
      slots.default?.({ open: api.open.value }),
    )
  },
})

/**
 * 用于承载弹窗可滚动内容的通用容器。
 */
export const ModalContent = defineComponent({
  name: 'ModalContent',
  inheritAttrs: false,
  props: {
    /** 要渲染的 HTML 标签，默认值为 `div`。 */
    as: { type: String, default: 'div' },
  },
  setup(props, { slots, attrs }) {
    const api = useModalContext('ModalContent')

    return () => h(
      props.as,
      mergeProps(stateAttrs('data-unsc-content', api.open.value), attrs),
      slots.default?.({ open: api.open.value }),
    )
  },
})

/**
 * 关闭按钮。
 *
 * 默认渲染为 `<button>`。渲染为其他标签时会添加 `role="button"`、`tabindex="0"`，
 * 并处理 Enter/Space 按键，以保持键盘可操作性。
 *
 * 纯图标关闭按钮没有可访问名称，需要自行传入 `aria-label`。
 * 这里刻意不默认设置它：`aria-label` 会覆盖诸如「知道了」的可见文字，
 * 从而破坏语音控制（WCAG 2.5.3 Label in Name）。
 */
export const ModalClose = defineComponent({
  name: 'ModalClose',
  inheritAttrs: false,
  props: {
    /** 要渲染的 HTML 标签，默认值为 `button`。 */
    as: { type: String, default: 'button' },
  },
  setup(props, { slots, attrs }) {
    const api = useModalContext('ModalClose')

    function handleKeydown(event: KeyboardEvent) {
      // 原生按钮已经会为这些按键触发 click，其他标签不会。
      if (event.key !== 'Enter' && event.key !== ' ')
        return

      event.preventDefault()
      api.close()
    }

    return () => {
      const isNativeButton = props.as === 'button'

      return h(
        props.as,
        mergeProps(
          {
            ...stateAttrs('data-unsc-close', api.open.value),
            onClick: api.close,
            ...(isNativeButton
              ? { type: 'button' }
              : { role: 'button', tabindex: '0', onKeydown: handleKeydown }),
          },
          attrs,
        ),
        slots.default?.({ open: api.open.value }),
      )
    }
  },
})
