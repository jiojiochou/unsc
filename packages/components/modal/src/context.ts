import type { InjectionKey, Ref } from 'vue'
import { inject } from 'vue'

/**
 * 根节点 `<Modal />` 与各子组件共享的所有内容。
 */
export interface ModalContext {
  /** 弹窗当前是否打开，驱动所有 `data-state` 属性。 */
  open: Ref<boolean>
  /** 请求关闭弹窗，会在根节点 `<Modal />` 上触发 `update:open: false`。 */
  close: () => void
  /** 点击 `<ModalOverlay />` 是否应关闭弹窗。 */
  closeOnOverlayClick: Ref<boolean>
  /** 已挂载 `<ModalTitle />` 的 ID，连接到 `aria-labelledby`。 */
  titleId: Ref<string | undefined>
  /** 已挂载 `<ModalDescription />` 的 ID，连接到 `aria-describedby`。 */
  descriptionId: Ref<string | undefined>
  registerTitleId: (id: string) => void
  unregisterTitleId: (id: string) => void
  registerDescriptionId: (id: string) => void
  unregisterDescriptionId: (id: string) => void
}

export const MODAL_CONTEXT = Symbol('MODAL_CONTEXT') as InjectionKey<ModalContext>

export function useModalContext(component: string) {
  const context = inject(MODAL_CONTEXT, null)
  if (context === null) {
    const err = new Error(`<${component} /> is missing a parent <Modal /> component.`)
    if (Error.captureStackTrace)
      Error.captureStackTrace(err, useModalContext)
    throw err
  }
  return context
}
