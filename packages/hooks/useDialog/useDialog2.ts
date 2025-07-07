import type { Component, Ref } from 'vue'
import { createApp, h, onUnmounted, ref, useId, watch } from 'vue'

interface UseDialogOptions {
  component: Component
  props?: Record<string, any>
}

interface UseDialogReturn {
  state: Ref<boolean>
  open: () => void
  close: () => void
  toggle: () => void
}

export function useDialog({ component, props = {} }: UseDialogOptions): UseDialogReturn {
  const state = ref(false)
  let appInstance: ReturnType<typeof createApp> | null = null
  const container = document.createElement('div')
  container.id = `${useId()}dialog-${Math.random().toString(36).slice(2)}`
  document.body.appendChild(container)

  const open = () => (state.value = true)
  const close = () => (state.value = false)
  const toggle = () => (state.value = !state.value)

  watch(state, (visible) => {
    if (visible) {
      if (!appInstance) {
        appInstance = createApp({
          render: () => h(component, {
            ...props,
            onClose: close, // 可选：让子组件通过 props 调用 close()
          }),
        })
        appInstance.mount(container)
      }
    }
    else {
      if (appInstance) {
        appInstance.unmount()
        appInstance = null
        container.innerHTML = ''
      }
    }
  })

  onUnmounted(() => {
    if (appInstance) {
      appInstance.unmount()
      appInstance = null
    }
    container.remove()
  })

  return {
    state,
    open,
    close,
    toggle,
  }
}
