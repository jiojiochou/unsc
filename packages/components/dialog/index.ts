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

interface DialogContext {
  close: () => void
}

const DIALOG_CONTEXT = Symbol('DIALOG_CONTEXT') as InjectionKey<DialogContext>

function useDialogContext(component: string) {
  const context = inject(DIALOG_CONTEXT, null)
  if (context === null) {
    const err = new Error(`<${component} /> is missing a parent <Dialog /> component.`)
    if (Error.captureStackTrace)
      Error.captureStackTrace(err, useDialogContext)
    throw err
  }
  return context
}

export const Dialog = defineComponent({
  name: 'Dialog',
  props: {
    id: { type: String, default: () => `${useId()}-unsc-dialog` },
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
      const dialogElement = document.querySelector(`#${props.id}`) as HTMLElement | null

      if (props.open && dialogElement) {
        // 初始聚焦 可使用Tab键聚焦dialog内部元素
        dialogElement.focus()
        dialogElement.addEventListener('keydown', handleKeydownExit)

        // 滚动锁定
        const { overflow } = document.body.style
        if (props.lockScroll && overflow !== 'hidden') {
          props.lockScroll && (document.body.style.overflow = 'hidden')
        }
      }
      else if (props.open === false && dialogElement) {
        dialogElement.blur()
        dialogElement.removeEventListener('keydown', handleKeydownExit)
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

    provide(DIALOG_CONTEXT, {
      close: () => emit('update:open', false),
    })

    const render = () => {
      return h(
        props.as,
        {
          'id': props.id,
          'hidden': !props.open,
          'tabindex': '0', // 可通过tab和js控制聚焦, -1只能js聚焦, 正值按照值递增而滞后聚焦
          'ref': 'dialogRef',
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

          'role': 'dialog',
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

export const DialogOverlay = defineComponent({
  name: 'DialogOverlay',
  props: {
    as: { type: String, default: 'div' },
  },
  setup(props, { slots }) {
    const api = useDialogContext('DialogOverlay')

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

export const DialogPanel = defineComponent({
  name: 'DialogPanel',
  props: {
    as: { type: String, default: 'div' },
  },
  setup(props, { slots }) {
    // const api = useDialogContext(DIALOG_CONTEXT, DialogPanel)
    return () => {
      return h(props.as, {}, slots)
    }
  },
})

export const DialogTitle = defineComponent({
  name: 'DialogTitle',
  props: {
    as: { type: String, default: 'header' },
  },
  setup(props, { slots }) {
    return () => {
      return h(props.as, {}, slots)
    }
  },
})

export const DialogContent = defineComponent({
  name: 'DialogContent',
  props: {
    as: { type: String, default: 'div' },
  },
  setup(props, { slots }) {
    return () => {
      return h(props.as, {}, slots)
    }
  },
})
