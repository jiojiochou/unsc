import type { Component, Ref, VNode } from 'vue'
import type { JSX } from 'vue/jsx-runtime'

interface Options {
  title?: string
  content?: string
  props?: Record<string, unknown>
  slot?: Component
  render?: () => JSX.Element | VNode
}

interface _ExposeUse {
  state: Ref<boolean>
  loading: Ref<boolean>
  open: () => void
  close: () => void
  toggle: () => void
}

export function useDialog() {
  const open = (_parmas: Options) => {

  }

  return {
    open,
  }
}
