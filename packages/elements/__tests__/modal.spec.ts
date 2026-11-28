import type { UnscModal } from '../index'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { defineUnscElements } from '../index'

beforeAll(() => defineUnscElements())
afterEach(() => {
  document.body.innerHTML = ''
  document.body.removeAttribute('style')
})

function mount(attrs = '', inner = '') {
  document.body.innerHTML = `
    <main id="app"><button id="opener">open</button></main>
    <unsc-modal ${attrs}>
      <unsc-modal-overlay></unsc-modal-overlay>
      <unsc-modal-panel>
        <unsc-modal-title>标题</unsc-modal-title>
        <unsc-modal-description>描述</unsc-modal-description>
        <unsc-modal-content>
          <input id="first">
          <button id="second">second</button>
          ${inner}
        </unsc-modal-content>
        <unsc-modal-close>知道了</unsc-modal-close>
      </unsc-modal-panel>
    </unsc-modal>`
  const modal = document.querySelector('unsc-modal') as UnscModal
  const opener = document.querySelector('#opener') as HTMLButtonElement
  return { modal, opener }
}

function key(el: Element, k: string, init: KeyboardEventInit = {}) {
  const event = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init })
  el.dispatchEvent(event)
  return event
}

describe('unsc-modal', () => {
  it('关闭时 hidden，打开后连接 ARIA', () => {
    const { modal } = mount()
    expect(modal.hasAttribute('hidden')).toBe(true)
    expect(modal.dataset.state).toBe('closed')
    modal.open = true
    const title = document.querySelector('unsc-modal-title')!
    const desc = document.querySelector('unsc-modal-description')!
    expect(modal.hasAttribute('hidden')).toBe(false)
    expect(modal.getAttribute('role')).toBe('dialog')
    expect(modal.getAttribute('aria-modal')).toBe('true')
    expect(modal.getAttribute('aria-labelledby')).toBe(title.id)
    expect(modal.getAttribute('aria-describedby')).toBe(desc.id)
    expect(document.querySelector('unsc-modal-panel')!.getAttribute('data-state')).toBe('open')
  })

  it('打开时聚焦第一个可聚焦元素，关闭后还原焦点', () => {
    const { modal, opener } = mount()
    opener.focus()
    modal.show()
    expect(document.activeElement!.id).toBe('first')
    modal.close()
    expect(document.activeElement).toBe(opener)
  })

  it('initial-focus 指定初始焦点', () => {
    const { modal } = mount('initial-focus="#second"')
    modal.show()
    expect(document.activeElement!.id).toBe('second')
  })

  it('锁定滚动并隐藏背景，关闭后恢复', () => {
    const { modal } = mount()
    const app = document.querySelector('#app')!
    modal.show()
    expect(document.body.style.overflow).toBe('hidden')
    expect(app.getAttribute('aria-hidden')).toBe('true')
    modal.close()
    expect(document.body.style.overflow).toBe('')
    expect(app.hasAttribute('aria-hidden')).toBe(false)
  })

  it('lock-scroll="false" / inert-background="false" 关闭对应副作用', () => {
    const { modal } = mount('lock-scroll="false" inert-background="false"')
    modal.show()
    expect(document.body.style.overflow).toBe('')
    expect(document.querySelector('#app')!.hasAttribute('aria-hidden')).toBe(false)
  })

  it('escape 关闭，并派发 openchange 与 closed', () => {
    const { modal } = mount()
    const onOpenChange = vi.fn()
    const onClosed = vi.fn()
    modal.addEventListener('openchange', onOpenChange)
    modal.addEventListener('closed', onClosed)
    modal.show()
    key(document.body, 'Escape')
    expect(modal.open).toBe(false)
    expect(onOpenChange.mock.calls.map(c => c[0].detail.open)).toEqual([true, false])
    expect(onClosed).toHaveBeenCalledOnce()
  })

  it('openchange 被取消时保持打开', () => {
    const { modal } = mount()
    modal.show()
    modal.addEventListener('openchange', e => e.preventDefault())
    key(document.body, 'Escape')
    expect(modal.open).toBe(true)
  })

  it('点击遮罩自身关闭，close-on-overlay-click="false" 时不关', () => {
    const { modal } = mount()
    modal.show()
    ;(document.querySelector('unsc-modal-overlay') as HTMLElement).click()
    expect(modal.open).toBe(false)

    modal.setAttribute('close-on-overlay-click', 'false')
    modal.show()
    ;(document.querySelector('unsc-modal-overlay') as HTMLElement).click()
    expect(modal.open).toBe(true)
  })

  it('unsc-modal-close 与 [data-modal-close] 都能关闭，支持 Enter', () => {
    const { modal } = mount('', '<button id="native" data-modal-close>x</button>')
    const close = document.querySelector('unsc-modal-close') as HTMLElement
    expect(close.getAttribute('role')).toBe('button')
    modal.show()
    close.click()
    expect(modal.open).toBe(false)

    modal.show()
    ;(document.querySelector('#native') as HTMLElement).click()
    expect(modal.open).toBe(false)

    modal.show()
    key(close, 'Enter')
    expect(modal.open).toBe(false)
  })

  it('tab 在弹窗内循环', () => {
    const { modal } = mount()
    modal.show()
    const close = document.querySelector('unsc-modal-close') as HTMLElement
    close.focus()
    expect(key(close, 'Tab').defaultPrevented).toBe(true)
    expect(document.activeElement!.id).toBe('first')
    key(document.activeElement!, 'Tab', { shiftKey: true })
    expect(document.activeElement).toBe(close)
  })

  it('焦点被移到外部时拉回弹窗', () => {
    const { modal, opener } = mount('inert-background="false"')
    modal.show()
    opener.focus()
    expect(modal.contains(document.activeElement)).toBe(true)
  })

  it('animated 模式关闭时只加 inert 不加 hidden', () => {
    const { modal } = mount('animated')
    expect(modal.hasAttribute('hidden')).toBe(false)
    expect(modal.hasAttribute('inert')).toBe(true)
    modal.show()
    expect(modal.hasAttribute('inert')).toBe(false)
  })

  it('嵌套：Escape 只关最上层，滚动锁引用计数', () => {
    document.body.innerHTML = `
      <unsc-modal id="outer">
        <button>outer</button>
        <unsc-modal id="inner"><button>inner</button></unsc-modal>
      </unsc-modal>`
    const outer = document.querySelector('#outer') as UnscModal
    const inner = document.querySelector('#inner') as UnscModal
    outer.show()
    inner.show()
    key(document.body, 'Escape')
    expect(inner.open).toBe(false)
    expect(outer.open).toBe(true)
    expect(document.body.style.overflow).toBe('hidden')
    key(document.body, 'Escape')
    expect(outer.open).toBe(false)
    expect(document.body.style.overflow).toBe('')
  })

  it('打开状态下被移除会释放滚动锁', () => {
    const { modal } = mount()
    modal.show()
    modal.remove()
    expect(document.body.style.overflow).toBe('')
  })

  it('展开中的 select 先吃掉 Escape', async () => {
    const { modal } = mount('', `
      <unsc-select>
        <unsc-select-trigger id="trigger"></unsc-select-trigger>
        <unsc-select-options><unsc-select-option value="a">a</unsc-select-option></unsc-select-options>
      </unsc-select>`)
    modal.show()
    const trigger = document.querySelector('#trigger') as HTMLElement
    trigger.click()
    key(trigger, 'Escape')
    expect((document.querySelector('unsc-select') as any).open).toBe(false)
    expect(modal.open).toBe(true)
    key(trigger, 'Escape')
    expect(modal.open).toBe(false)
  })
})
