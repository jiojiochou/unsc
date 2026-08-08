import type { InjectionKey, Ref } from 'vue'
import {
  defineComponent,
  h,
  inject,
  nextTick,
  onUnmounted,
  provide,
  ref,
  Teleport,
  useId,
  watch,
} from 'vue'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface ModalContext {
  close: () => void
  titleId: Ref<string | undefined>
  descriptionId: Ref<string | undefined>
  registerTitleId: (id: string) => void
  registerDescriptionId: (id: string) => void
}

// ---------------------------------------------------------------------------
// Context
// ---------------------------------------------------------------------------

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

// ---------------------------------------------------------------------------
// Focus-trap helpers
// ---------------------------------------------------------------------------

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
  'details',
  'embed',
  'object',
  'iframe',
  'audio[controls]',
  'video[controls]',
  '[contenteditable]:not([contenteditable="false"])',
].join(',')

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(
    container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
  ).filter((el) => {
    const style = window.getComputedStyle(el)
    return (
      style.visibility !== 'hidden'
      && style.display !== 'none'
    )
  })
}

// ---------------------------------------------------------------------------
// Components
// ---------------------------------------------------------------------------

/**
 * Modal (root)
 *
 * A headless, accessible dialog/modal container. Provides context for all
 * sub-components (`ModalOverlay`, `ModalPanel`, `ModalTitle`, …) and manages:
 * - focus trapping (Tab / Shift+Tab cycle inside the modal)
 * - focus restoration (returns focus to the trigger element on close)
 * - Escape-key dismissal
 * - scroll locking
 * - ARIA attributes wired to `ModalTitle` and `ModalDescription`
 */
export const Modal = defineComponent({
  name: 'Modal',
  props: {
    /** HTML id for the container element. Auto-generated when omitted. */
    id: { type: String, default: () => `${useId()}-unsc-modal` },
    /** HTML tag to render. Default: `div`. */
    as: { type: String, default: 'div' },
    /** Whether the modal is visible. Use with `v-model:open`. */
    open: { type: Boolean, default: false },
    /** CSS selector for the Teleport target (e.g. `"body"`, `"#app"`). */
    appendTo: { type: String, default: '' },
    /** Lock body scroll while the modal is open. Default: `true`. */
    lockScroll: { type: Boolean, default: true },
    /**
     * CSS selector for the element that should receive initial focus.
     * When empty (default) the first focusable element inside the modal is used.
     */
    initialFocus: { type: String, default: '' },
    /** Dismiss the modal when the Escape key is pressed. Default: `true`. */
    closeOnEscape: { type: Boolean, default: true },
  },
  emits: {
    'update:open': (_value: boolean) => true,
    'closed': () => true,
  },
  setup(props, { slots, emit }) {
    const modalRef = ref<HTMLElement>()
    const titleId = ref<string>()
    const descriptionId = ref<string>()
    const previouslyFocused = ref<HTMLElement | null>(null)
    let firstOpen = 0

    // -- Provide -------------------------------------------------------

    const close = () => {
      emit('update:open', false)
    }

    provide(MODAL_CONTEXT, {
      close,
      titleId,
      descriptionId,
      registerTitleId: (id: string) => {
        titleId.value = id
      },
      registerDescriptionId: (id: string) => {
        descriptionId.value = id
      },
    })

    // -- Focus trap & Escape handler -----------------------------------

    function handleKeydown(e: KeyboardEvent) {
      if (!modalRef.value)
        return

      // Escape
      if (props.closeOnEscape && e.key === 'Escape') {
        e.stopPropagation()
        close()
        return
      }

      // Tab / Shift+Tab — trap focus inside the modal
      if (e.key === 'Tab') {
        const focusable = getFocusableElements(modalRef.value)

        if (focusable.length === 0) {
          e.preventDefault()
          return
        }

        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        const active = document.activeElement
        const outsideModal = !modalRef.value.contains(active)

        if (e.shiftKey) {
          if (active === first || outsideModal) {
            e.preventDefault()
            last.focus()
          }
        }
        else {
          if (active === last || outsideModal) {
            e.preventDefault()
            first.focus()
          }
        }
      }
    }

    // -- Open / close side-effects -------------------------------------

    watch(
      () => props.open,
      (open) => {
        if (open) {
          // Remember the currently focused element so we can restore later
          previouslyFocused.value = document.activeElement as HTMLElement | null

          // Lock body scroll
          if (props.lockScroll) {
            document.body.style.overflow = 'hidden'
          }

          // Focus management (after the DOM has been updated)
          nextTick(() => {
            if (!modalRef.value)
              return

            // Respect `initialFocus` prop when provided
            if (props.initialFocus) {
              const target = modalRef.value.querySelector<HTMLElement>(props.initialFocus)
              if (target) {
                target.focus()
                return
              }
            }

            // Otherwise focus the first focusable element (or the modal itself)
            const focusable = getFocusableElements(modalRef.value)
            if (focusable.length > 0) {
              focusable[0].focus()
            }
            else {
              modalRef.value.focus()
            }
          })
        }
        else {
          // Restore body scroll
          if (props.lockScroll) {
            document.body.style.overflow = ''
          }

          // Restore focus to the previously focused element
          if (previouslyFocused.value) {
            const el = previouslyFocused.value
            previouslyFocused.value = null
            // Only restore if the element is still in the DOM and visible
            if (el.isConnected && el.offsetParent !== null) {
              el.focus()
            }
          }
        }
      },
    )

    // -- `closed` emit (fires once open transitions to false after first open) --

    watch(
      () => props.open,
      (open) => {
        if (open) {
          firstOpen++
        }
        else if (firstOpen >= 1) {
          emit('closed')
        }
      },
    )

    // -- Cleanup -------------------------------------------------------

    onUnmounted(() => {
      if (props.lockScroll) {
        document.body.style.overflow = ''
      }
    })

    // -- Render --------------------------------------------------------

    function render() {
      return h(
        props.as,
        {
          'id': props.id,
          'ref': modalRef,

          // Visibility
          'hidden': !props.open || undefined,

          // Data attribute for user-land CSS (Radix-style)
          'data-state': props.open ? 'open' : 'closed',

          // Focusability — -1 so JS can focus it but Tab won't (focus trap
          // explicitly cycles through focusable descendants instead).
          'tabindex': '-1',

          // ARIA
          'role': 'dialog',
          'aria-modal': props.open ? 'true' : undefined,
          'aria-labelledby': titleId.value || undefined,
          'aria-describedby': descriptionId.value || undefined,

          // Keyboard
          'onKeydown': handleKeydown,
        },
        slots,
      )
    }

    return () => {
      if (props.appendTo) {
        return h(Teleport, { to: props.appendTo }, render())
      }
      return render()
    }
  },
})

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

/**
 * A scrim / backdrop that sits behind the modal panel.
 *
 * Clicking the overlay itself (not its children) calls `close` on the parent
 * `Modal`, so users can dismiss the modal by clicking outside the panel.
 */
export const ModalOverlay = defineComponent({
  name: 'ModalOverlay',
  props: {
    /** HTML tag to render. Default: `div`. */
    as: { type: String, default: 'div' },
  },
  setup(props, { slots }) {
    const api = useModalContext('ModalOverlay')

    function handleClick(event: MouseEvent) {
      // Only react to clicks on the overlay itself, not its descendants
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
          'data-unsc-overlay': '',
          'onClick': handleClick,
        },
        slots,
      )
    }
  },
})

/**
 * The visible modal panel that holds title, content, actions, etc.
 *
 * Usually placed inside `ModalOverlay` so the overlay absorbs outside clicks.
 */
export const ModalPanel = defineComponent({
  name: 'ModalPanel',
  props: {
    /** HTML tag to render. Default: `div`. */
    as: { type: String, default: 'div' },
  },
  setup(props, { slots }) {
    useModalContext('ModalPanel')
    return () => {
      return h(
        props.as,
        { 'data-unsc-panel': '' },
        slots,
      )
    }
  },
})

/**
 * The modal title.
 *
 * Generates a unique `id` and registers it with the parent `Modal` so it can
 * be wired to `aria-labelledby`. Use this (or `aria-label` on `Modal`) to give
 * screen-reader users a descriptive name for the dialog.
 */
export const ModalTitle = defineComponent({
  name: 'ModalTitle',
  props: {
    /** HTML tag to render. Default: `h2`. */
    as: { type: String, default: 'h2' },
  },
  setup(props, { slots }) {
    const api = useModalContext('ModalTitle')
    const id = useId()

    api.registerTitleId(id)

    return () => {
      return h(
        props.as,
        { 'id': id, 'data-unsc-title': '' },
        slots,
      )
    }
  },
})

/**
 * A longer text description of the modal's purpose.
 *
 * Generates a unique `id` and registers it with the parent `Modal` so it can
 * be wired to `aria-describedby`.
 */
export const ModalDescription = defineComponent({
  name: 'ModalDescription',
  props: {
    /** HTML tag to render. Default: `p`. */
    as: { type: String, default: 'p' },
  },
  setup(props, { slots }) {
    const api = useModalContext('ModalDescription')
    const id = useId()

    api.registerDescriptionId(id)

    return () => {
      return h(
        props.as,
        { 'id': id, 'data-unsc-description': '' },
        slots,
      )
    }
  },
})

/**
 * A generic body container for the modal's scrollable content.
 */
export const ModalContent = defineComponent({
  name: 'ModalContent',
  props: {
    /** HTML tag to render. Default: `div`. */
    as: { type: String, default: 'div' },
  },
  setup(props, { slots }) {
    useModalContext('ModalContent')
    return () => {
      return h(
        props.as,
        { 'data-unsc-content': '' },
        slots,
      )
    }
  },
})

/**
 * A convenience close button.
 *
 * Renders a `<button>` that calls `close()` on the parent `Modal` when
 * activated. Accepts an `aria-label` prop (defaults to `"Close"`) so you can
 * localise the label or override it with `aria-labelledby`.
 */
export const ModalClose = defineComponent({
  name: 'ModalClose',
  props: {
    /**
     * Accessible label for the close button.
     * Default: `"Close"`.
     */
    ariaLabel: { type: String, default: 'Close' },
  },
  setup(props, { slots }) {
    const api = useModalContext('ModalClose')
    return () => {
      return h(
        'button',
        {
          'type': 'button',
          'data-unsc-close': '',
          'aria-label': props.ariaLabel,
          'onClick': api.close,
        },
        slots,
      )
    }
  },
})
