import type { Ref } from 'vue'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import {
  Modal,
  ModalClose,
  ModalContent,
  ModalDescription,
  ModalOverlay,
  ModalPanel,
  ModalTitle,
} from '../index'

enableAutoUnmount(afterEach)

beforeEach(() => {
  document.body.style.overflow = ''
  document.body.style.paddingRight = ''
})

afterEach(() => {
  document.body.innerHTML = ''
})

/** 遮罩 + 主体 + 标题 + 描述 + 两个可聚焦按钮。 */
function defaultSlot() {
  return [
    h(ModalOverlay, { class: 'overlay' }),
    h(ModalPanel, { class: 'panel' }, () => [
      h(ModalTitle, {}, () => 'Payment received'),
      h(ModalDescription, {}, () => 'We emailed you a receipt.'),
      h(ModalContent, {}, () => [
        h('button', { class: 'first' }, 'first'),
        h('button', { class: 'last' }, 'last'),
      ]),
    ]),
  ]
}

/**
 * 按实际使用方式，在触发按钮后挂载 `<Modal />`。
 * 返回 `open` ref，方便测试直接驱动弹窗状态。
 */
function mountModal(
  modalProps: Record<string, unknown> = {},
  slot: () => any = defaultSlot,
) {
  const open = ref(false)

  const Host = defineComponent({
    setup() {
      return () => h('div', { class: 'host' }, [
        h('button', { class: 'trigger' }, 'trigger'),
        h(Modal, {
          'open': open.value,
          'onUpdate:open': (value: boolean) => {
            open.value = value
          },
          ...modalProps,
        }, slot),
      ])
    },
  })

  const wrapper = mount(Host, { attachTo: document.body })
  return { wrapper, open }
}

async function setOpen(open: Ref<boolean>, value: boolean) {
  open.value = value
  await flushPromises()
}

function dialog() {
  return document.querySelector('[role="dialog"]')
}

function query(selector: string) {
  const el = document.querySelector<HTMLElement>(selector)
  if (!el)
    throw new Error(`expected to find ${selector} in the document`)
  return el
}

describe('modal — mounting', () => {
  it('renders nothing while closed and mounts on open', async () => {
    const { open } = mountModal()

    expect(dialog()).toBeNull()

    await setOpen(open, true)
    expect(dialog()).not.toBeNull()

    await setOpen(open, false)
    expect(dialog()).toBeNull()
  })

  it('stays mounted and inert with data-state when unmount is false', async () => {
    const { open } = mountModal({ unmount: false })

    const el = query('[role="dialog"]')
    expect(el.hasAttribute('inert')).toBe(true)
    // `hidden` 等同于 display:none，会让此模式所需的 CSS 过渡失效。
    expect(el.hasAttribute('hidden')).toBe(false)
    expect(el.getAttribute('data-state')).toBe('closed')

    await setOpen(open, true)
    expect(el.hasAttribute('inert')).toBe(false)
    expect(el.getAttribute('data-state')).toBe('open')
    expect(el.getAttribute('aria-modal')).toBe('true')
  })
})

describe('modal — styling hooks', () => {
  const PARTS = [
    '[data-unsc-overlay]',
    '[data-unsc-panel]',
    '[data-unsc-title]',
    '[data-unsc-description]',
    '[data-unsc-content]',
  ]

  it('exposes data-state on the root and on every part', async () => {
    const { open } = mountModal({ unmount: false })

    expect(query('[role="dialog"]').getAttribute('data-state')).toBe('closed')
    for (const part of PARTS)
      expect(query(part).getAttribute('data-state')).toBe('closed')

    await setOpen(open, true)

    expect(query('[role="dialog"]').getAttribute('data-state')).toBe('open')
    for (const part of PARTS)
      expect(query(part).getAttribute('data-state')).toBe('open')
  })

  it('merges user classes and attributes onto the root', async () => {
    const { open } = mountModal({ 'class': 'my-modal', 'data-testid': 'pay' })
    await setOpen(open, true)

    const el = query('[role="dialog"]')
    expect(el.classList.contains('my-modal')).toBe(true)
    expect(el.getAttribute('data-testid')).toBe('pay')
    // 组件自身的语义属性在合并后仍然保留。
    expect(el.getAttribute('role')).toBe('dialog')
  })

  it('keeps a user keydown handler alongside the focus trap', async () => {
    const seen: string[] = []
    const { open } = mountModal({
      onKeydown: (event: KeyboardEvent) => seen.push(event.key),
    })
    await setOpen(open, true)

    const last = query('.last')
    last.focus()
    last.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }))

    expect(seen).toEqual(['Tab'])
    // ……焦点陷阱仍然正常循环。
    expect(document.activeElement).toBe(query('.first'))
  })

  it('passes open state to the default slot', async () => {
    const seen: boolean[] = []
    const { open } = mountModal({ unmount: false }, () => [
      h(ModalPanel, {}, {
        default: ({ open: isOpen }: { open: boolean }) => {
          seen.push(isOpen)
          return [h('span', String(isOpen))]
        },
      }),
    ])

    await setOpen(open, true)
    expect(seen).toContain(false)
    expect(seen).toContain(true)
    expect(query('[data-unsc-panel]').textContent).toBe('true')
  })
})

describe('modal — aria wiring', () => {
  it('points aria-labelledby / aria-describedby at the title and description', async () => {
    const { open } = mountModal()
    await setOpen(open, true)

    const title = query('[data-unsc-title]')
    const description = query('[data-unsc-description]')

    expect(title.id).toBeTruthy()
    expect(dialog()!.getAttribute('aria-labelledby')).toBe(title.id)
    expect(dialog()!.getAttribute('aria-describedby')).toBe(description.id)
  })

  it('drops the references when the title and description unmount', async () => {
    const showLabels = ref(true)
    const { open } = mountModal({ unmount: false }, () => [
      h(ModalPanel, {}, () => (showLabels.value
        ? [h(ModalTitle, {}, () => 'Title'), h(ModalDescription, {}, () => 'Desc')]
        : [])),
    ])

    await setOpen(open, true)
    expect(dialog()!.hasAttribute('aria-labelledby')).toBe(true)
    expect(dialog()!.hasAttribute('aria-describedby')).toBe(true)

    showLabels.value = false
    await flushPromises()

    expect(dialog()!.hasAttribute('aria-labelledby')).toBe(false)
    expect(dialog()!.hasAttribute('aria-describedby')).toBe(false)
  })

  it('hides the rest of the page from screen readers while open', async () => {
    const { open } = mountModal()
    const trigger = query('.trigger')

    await setOpen(open, true)
    expect(trigger.getAttribute('aria-hidden')).toBe('true')

    await setOpen(open, false)
    expect(trigger.hasAttribute('aria-hidden')).toBe(false)
  })

  it('leaves the background alone when inertBackground is false', async () => {
    const { open } = mountModal({ inertBackground: false })
    await setOpen(open, true)
    expect(query('.trigger').hasAttribute('aria-hidden')).toBe(false)
  })
})

describe('modal — keyboard', () => {
  it('closes on Escape even when focus has fallen back to the body', async () => {
    const { open } = mountModal()
    await setOpen(open, true)

    // 点击遮罩后焦点会留在 <body>，容器范围内的 Escape 监听器会漏掉这个按键。
    ;(document.activeElement as HTMLElement | null)?.blur()
    expect(document.activeElement).toBe(document.body)

    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await flushPromises()

    expect(open.value).toBe(false)
  })

  it('ignores Escape when closeOnEscape is false', async () => {
    const { open } = mountModal({ closeOnEscape: false })
    await setOpen(open, true)

    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await flushPromises()

    expect(open.value).toBe(true)
  })

  it('wraps focus with Tab and Shift+Tab', async () => {
    const { open } = mountModal()
    await setOpen(open, true)

    const first = query('.first')
    const last = query('.last')

    last.focus()
    last.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }))
    expect(document.activeElement).toBe(first)

    first.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true }))
    expect(document.activeElement).toBe(last)
  })

  it('pulls focus back when it escapes the modal', async () => {
    const { open } = mountModal()
    await setOpen(open, true)

    // 移开接收初始焦点的元素，避免下面的断言意外通过。
    query('.last').focus()
    expect(document.activeElement).toBe(query('.last'))

    // 弹窗外部的元素绕过 Tab 导航抢走了焦点。
    query('.trigger').focus()
    expect(document.activeElement).toBe(query('.first'))
  })
})

describe('modal — focus management', () => {
  it('moves focus to the first focusable element on open', async () => {
    const { open } = mountModal()
    await setOpen(open, true)
    expect(document.activeElement).toBe(query('.first'))
  })

  it('honours the initialFocus selector', async () => {
    const { open } = mountModal({ initialFocus: '.last' })
    await setOpen(open, true)
    expect(document.activeElement).toBe(query('.last'))
  })

  it('restores focus to the trigger on close', async () => {
    const { open } = mountModal()
    const trigger = query('.trigger')
    trigger.focus()

    await setOpen(open, true)
    expect(document.activeElement).not.toBe(trigger)

    await setOpen(open, false)
    expect(document.activeElement).toBe(trigger)
  })
})

describe('modal — dismissal', () => {
  it('closes when the overlay itself is clicked', async () => {
    const { open } = mountModal()
    await setOpen(open, true)

    query('[data-unsc-overlay]').click()
    await flushPromises()

    expect(open.value).toBe(false)
  })

  it('does not close when a descendant of the overlay is clicked', async () => {
    const { open } = mountModal({}, () => [
      h(ModalOverlay, {}, () => [
        h(ModalPanel, {}, () => [h('button', { class: 'inside' }, 'inside')]),
      ]),
    ])
    await setOpen(open, true)

    query('.inside').click()
    await flushPromises()

    expect(open.value).toBe(true)
  })

  it('ignores overlay clicks when closeOnOverlayClick is false', async () => {
    const { open } = mountModal({ closeOnOverlayClick: false })
    await setOpen(open, true)

    query('[data-unsc-overlay]').click()
    await flushPromises()

    expect(open.value).toBe(true)
  })

  it('closes when ModalClose is clicked', async () => {
    const { open } = mountModal({}, () => [
      h(ModalPanel, {}, () => [h(ModalClose, {}, () => 'ok')]),
    ])
    await setOpen(open, true)

    const button = query('[data-unsc-close]')
    expect(button.tagName).toBe('BUTTON')
    expect(button.getAttribute('type')).toBe('button')

    button.click()
    await flushPromises()

    expect(open.value).toBe(false)
  })

  it('keeps a non-button ModalClose keyboard operable', async () => {
    const { open } = mountModal({}, () => [
      h(ModalPanel, {}, () => [h(ModalClose, { as: 'span' }, () => 'ok')]),
    ])
    await setOpen(open, true)

    const el = query('[data-unsc-close]')
    expect(el.tagName).toBe('SPAN')
    expect(el.getAttribute('role')).toBe('button')
    expect(el.getAttribute('tabindex')).toBe('0')

    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
    await flushPromises()

    expect(open.value).toBe(false)
  })

  it('emits closed after a real open/close cycle', async () => {
    const { wrapper, open } = mountModal()
    const modal = wrapper.findComponent(Modal)

    expect(modal.emitted('closed')).toBeUndefined()

    await setOpen(open, true)
    await setOpen(open, false)

    expect(modal.emitted('closed')).toHaveLength(1)
  })
})

describe('modal — scroll lock', () => {
  it('locks the body while open and restores the previous value', async () => {
    document.body.style.overflow = 'auto'

    const { open } = mountModal()
    await setOpen(open, true)
    expect(document.body.style.overflow).toBe('hidden')

    await setOpen(open, false)
    expect(document.body.style.overflow).toBe('auto')
  })

  it('leaves the body alone when lockScroll is false', async () => {
    const { open } = mountModal({ lockScroll: false })
    await setOpen(open, true)
    expect(document.body.style.overflow).toBe('')
  })

  it('sets up a modal that is open on first mount', async () => {
    const { wrapper } = mountModal({ open: true })
    await flushPromises()
    expect(document.body.style.overflow).toBe('hidden')
    expect(document.activeElement).toBe(query('.first'))

    wrapper.unmount()
    expect(document.body.style.overflow).toBe('')
  })

  it('unlocks if the modal is torn down while still open', async () => {
    const { wrapper, open } = mountModal()
    await setOpen(open, true)
    expect(document.body.style.overflow).toBe('hidden')

    wrapper.unmount()
    expect(document.body.style.overflow).toBe('')
  })
})

describe('modal — nesting', () => {
  function mountNested() {
    const outer = ref(false)
    const inner = ref(false)

    const Host = defineComponent({
      setup() {
        return () => h('div', [
          h(Modal, {
            'open': outer.value,
            'onUpdate:open': (v: boolean) => {
              outer.value = v
            },
          }, () => [
            h(ModalPanel, {}, () => [
              h('button', { class: 'outer-btn' }, 'outer'),
              h(Modal, {
                'open': inner.value,
                'onUpdate:open': (v: boolean) => {
                  inner.value = v
                },
              }, () => [
                h(ModalPanel, {}, () => [h('button', { class: 'inner-btn' }, 'inner')]),
              ]),
            ]),
          ]),
        ])
      },
    })

    mount(Host, { attachTo: document.body })
    return { outer, inner }
  }

  it('keeps the scroll lock until the outermost modal closes', async () => {
    const { outer, inner } = mountNested()

    await setOpen(outer, true)
    await setOpen(inner, true)
    expect(document.body.style.overflow).toBe('hidden')

    await setOpen(inner, false)
    expect(document.body.style.overflow).toBe('hidden')

    await setOpen(outer, false)
    expect(document.body.style.overflow).toBe('')
  })

  it('routes Escape to the top-most modal only', async () => {
    const { outer, inner } = mountNested()

    await setOpen(outer, true)
    await setOpen(inner, true)

    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await flushPromises()

    expect(inner.value).toBe(false)
    expect(outer.value).toBe(true)

    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await flushPromises()

    expect(outer.value).toBe(false)
  })
})
