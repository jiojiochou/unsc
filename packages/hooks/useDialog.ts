import { ref } from 'vue'

export function useDialog() {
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

  return {
    state,
    loading,
    open,
    close,
  }
}
