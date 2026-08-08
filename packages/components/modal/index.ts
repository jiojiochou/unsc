import type { InjectionKey } from 'vue'
import {
  defineComponent,
  h,
  inject,
  provide,
  Teleport,
  useId,
  watchEffect,
  watchPostEffect,
} from 'vue'

interface ModalContext {
  close: () => void
}

const MODAL_CONTEXT = Symbol('MODAL_CONTEXT') as InjectionKey<ModalContext>

function useModalContext(component: string) {
  const context = inject(MODAL_CONTEXT, null)
  if (context === null) {
    const err = new Error(`<${component} /> is missing a parent <Modal /> component.`)
    if (Error.captureStackTrace)
      Error.captureStackTrace(err, useModalContext)
    throw err
  }
  return context
}

export const Modal = defineComponent({
  name: 'Modal',
  props: {
    id: { type: String, default: () => `${useId()}-unsc-modal` },
    as: { type: String, default: 'div' },
    open: { type: Boolean, default: false },
    appendTo: { type: String, default: '' },
    lockScroll: { type: Boolean, default: true },
  },
  emits: ['update:open', 'closed'],
  setup(props, { slots, emit }) {
    let firstOpen = 0

    const handleKeydownExit = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.code === 'Escape') {
        emit('update:open', false)
      }
    }

    // watchEffect在组件没有渲染前运行
    watchEffect(() => {
      const modalElement = document.querySelector(`#${props.id}`) as HTMLElement | null

      if (props.open && modalElement) {
        // 初始聚焦 可使用Tab键聚焦modal内部元素
        modalElement.focus()
        modalElement.addEventListener('keydown', handleKeydownExit)

        // 滚动锁定
        const { overflow } = document.body.style
        if (props.lockScroll && overflow !== 'hidden') {
          props.lockScroll && (document.body.style.overflow = 'hidden')
        }
      }
      else if (props.open === false && modalElement) {
        modalElement.blur()
        modalElement.removeEventListener('keydown', handleKeydownExit)
        document.body.style.overflow = ''
      }
    })

    // 方法一
    watchPostEffect(() => {
      if (!props.open && firstOpen++ >= 1) {
        firstOpen = 1
        emit('closed')
      }
    })

    // 方法二
    // watch(() => props.open, (val) => {
    //   if (!val)
    //     emit('closed')
    // })

    provide(MODAL_CONTEXT, {
      close: () => emit('update:open', false),
    })

    const render = () => {
      return h(
        props.as,
        {
          'id': props.id,
          'hidden': !props.open,
          'tabindex': '0', // 可通过tab和js控制聚焦, -1只能js聚焦, 正值按照值递增而滞后聚焦
          'ref': 'modalRef',
          'style': !props.open
            ? {
                position: 'fixed',
                top: 1,
                left: 1,
                width: 1,
                height: 0,
                padding: 0,
                margin: -1,
                overflow: 'hidden',
                clip: 'rect(0, 0, 0, 0)',
                whiteSpace: 'nowrap',
                borderWidth: '0',
              }
            : '',

          'role': 'modal',
          // 'aria-hidden': !props.open,
          // 'aria-modal': props.modal,
          'aria-label': '', // warning | error
          'aria-labelledby': '',
          'aria-describedby': '',
        },
        slots,
      )
    }

    // render函数 === <template />
    return () => {
      if (props.appendTo) {
        return h(Teleport, { to: props.appendTo }, render())
      }
      else {
        return render()
      }
    }
  },
})

export const ModalOverlay = defineComponent({
  name: 'ModalOverlay',
  props: {
    as: { type: String, default: 'div' },
  },
  setup(props, { slots }) {
    const api = useModalContext('ModalOverlay')

    function handleClick(event: MouseEvent) {
      // 点击事件发生的元素: event.target, 点击事件绑定的元素: event.currentTarget
      if (event.target !== event.currentTarget)
        return
      event.preventDefault()
      event.stopPropagation()
      api.close()
    }

    return () => {
      return h(
        props.as,
        {
          onClick: handleClick,
        },
        slots,
      )
    }
  },
})

export const ModalPanel = defineComponent({
  name: 'ModalPanel',
  props: {
    as: { type: String, default: 'div' },
  },
  setup(props, { slots }) {
    // const api = useModalContext(MODAL_CONTEXT, ModalPanel)
    return () => {
      return h(props.as, {}, slots)
    }
  },
})

export const ModalTitle = defineComponent({
  name: 'ModalTitle',
  props: {
    as: { type: String, default: 'header' },
  },
  setup(props, { slots }) {
    return () => {
      return h(props.as, {}, slots)
    }
  },
})

export const ModalContent = defineComponent({
  name: 'ModalContent',
  props: {
    as: { type: String, default: 'div' },
  },
  setup(props, { slots }) {
    return () => {
      return h(props.as, {}, slots)
    }
  },
})
