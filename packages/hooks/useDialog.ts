import type { Component, Ref } from 'vue'
import type { JSX } from 'vue/jsx-runtime'
import { createApp, ref, useId, watchEffect } from 'vue'

interface Options {
  slot: Component
  render: () => JSX.Element | Component
}

interface ExposeUse {
  state: Ref<boolean>
  loading: Ref<boolean>
  open: () => void
  close: () => void
  toggle: () => void
}

export function useDialog(component: Component | (() => JSX.Element | Component)): ExposeUse
export function useDialog(option: Options): ExposeUse
export function useDialog(params: Options | Component | (() => JSX.Element)): ExposeUse {
  // dialog的开启关闭状态
  const state = ref(false)
  // loading
  const loading = ref(false)

  const open = () => {
    state.value = true
  }

  const close = () => {
    state.value = false
  }

  const toggle = () => {
    state.value = !state.value
  }

  // const currentComponentInstance = getCurrentInstance()
  // const $Dialog = h(() => )

  const id = `${useId()}-unsc-useDialog`
  let app: ReturnType<typeof createApp> | null = null

  watchEffect(() => {
    if (state.value) {
      const div = document.createElement('div')
      div.id = id
      document.body.append(div)
      !app && (app = createApp(params))

      app.mount(`#${id}`)
    }
    else {
      app && app.unmount()
      app = null
      document.querySelector(`#${id}`)?.remove()
    }
  })

  return {
    state,
    loading,
    open,
    close,
    toggle,
  }
}
