import type { UnscTab, UnscTabs } from '../index'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { defineUnscElements } from '../index'

beforeAll(() => defineUnscElements())
afterEach(() => {
  document.body.innerHTML = ''
})

const flush = () => new Promise(resolve => setTimeout(resolve))

function mount(attrs = '', extra = '') {
  document.body.innerHTML = `
    <unsc-tabs ${attrs}>
      <unsc-tab-list aria-label="设置">
        <unsc-tab value="a">A</unsc-tab>
        <unsc-tab value="b">B</unsc-tab>
        <unsc-tab value="c" ${extra}>C</unsc-tab>
      </unsc-tab-list>
      <unsc-tab-panels>
        <unsc-tab-panel value="a">panel a</unsc-tab-panel>
        <unsc-tab-panel value="b">panel b</unsc-tab-panel>
        <unsc-tab-panel value="c">panel c</unsc-tab-panel>
      </unsc-tab-panels>
    </unsc-tabs>`
  const root = document.querySelector('unsc-tabs') as UnscTabs
  const tabs = Array.from(document.querySelectorAll('unsc-tab')) as UnscTab[]
  const panels = Array.from(document.querySelectorAll('unsc-tab-panel')) as HTMLElement[]
  return { root, tabs, panels }
}

function key(el: Element, k: string) {
  el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }))
}

describe('unsc-tabs', () => {
  it('默认选中第一个标签，并连接 ARIA', () => {
    const { root, tabs, panels } = mount()
    expect(root.value).toBe('a')
    expect(tabs[0].getAttribute('role')).toBe('tab')
    expect(tabs[0].getAttribute('aria-selected')).toBe('true')
    expect(tabs[0].getAttribute('tabindex')).toBe('0')
    expect(tabs[1].getAttribute('tabindex')).toBe('-1')
    expect(tabs[0].getAttribute('aria-controls')).toBe(panels[0].id)
    expect(panels[0].getAttribute('aria-labelledby')).toBe(tabs[0].id)
    expect(panels[0].hasAttribute('hidden')).toBe(false)
    expect(panels[1].hasAttribute('hidden')).toBe(true)
    expect(document.querySelector('unsc-tab-list')!.getAttribute('role')).toBe('tablist')
  })

  it('value 属性决定初始选中项', () => {
    const { tabs } = mount('value="b"')
    expect(tabs[1].dataset.state).toBe('active')
  })

  it('点击切换并派发 change', () => {
    const { root, tabs, panels } = mount()
    const onChange = vi.fn()
    root.addEventListener('change', onChange)
    tabs[2].click()
    expect(root.value).toBe('c')
    expect(root.getAttribute('value')).toBe('c')
    expect(panels[2].dataset.state).toBe('active')
    expect(onChange).toHaveBeenCalledOnce()
    expect(onChange.mock.calls[0][0].detail).toEqual({ value: 'c' })
  })

  it('方向键移动焦点并自动激活，两端绕回', () => {
    const { root, tabs } = mount()
    tabs[0].focus()
    key(tabs[0], 'ArrowRight')
    expect(document.activeElement).toBe(tabs[1])
    expect(root.value).toBe('b')
    key(tabs[1], 'End')
    expect(root.value).toBe('c')
    key(tabs[2], 'ArrowRight')
    expect(root.value).toBe('a')
    key(tabs[0], 'ArrowLeft')
    expect(root.value).toBe('c')
  })

  it('manual 模式下方向键只移动焦点，Enter 才切换', () => {
    const { root, tabs } = mount('activation-mode="manual"')
    tabs[0].focus()
    key(tabs[0], 'ArrowRight')
    expect(document.activeElement).toBe(tabs[1])
    expect(root.value).toBe('a')
    key(tabs[1], 'Enter')
    expect(root.value).toBe('b')
  })

  it('纵向时使用上下方向键', () => {
    const { root, tabs } = mount('orientation="vertical"')
    expect(document.querySelector('unsc-tab-list')!.getAttribute('aria-orientation')).toBe('vertical')
    key(tabs[0], 'ArrowRight')
    expect(root.value).toBe('a')
    key(tabs[0], 'ArrowDown')
    expect(root.value).toBe('b')
  })

  it('跳过禁用标签，点击禁用标签无效', () => {
    const { root, tabs } = mount('value="b"', 'disabled')
    expect(tabs[2].getAttribute('aria-disabled')).toBe('true')
    key(tabs[1], 'ArrowRight')
    expect(root.value).toBe('a')
    tabs[2].click()
    expect(root.value).toBe('a')
  })

  it('loop="false" 时停在两端', () => {
    const { root, tabs } = mount('loop="false"')
    key(tabs[0], 'ArrowLeft')
    expect(root.value).toBe('a')
  })

  it('选中的标签被禁用或移除后回退到第一个可用标签', async () => {
    const { root, tabs } = mount('value="b"')
    tabs[1].disabled = true
    await flush()
    expect(root.value).toBe('a')

    tabs[2].click()
    tabs[2].remove()
    await flush()
    expect(root.value).toBe('a')
    expect(tabs[0].getAttribute('tabindex')).toBe('0')
  })

  it('动态插入的标签按文档顺序参与导航', async () => {
    const { root, tabs } = mount()
    const inserted = document.createElement('unsc-tab')
    inserted.setAttribute('value', 'x')
    tabs[0].after(inserted)
    await flush()
    key(tabs[0], 'ArrowRight')
    expect(root.value).toBe('x')
  })

  it('嵌套的 tabs 互不干扰', () => {
    document.body.innerHTML = `
      <unsc-tabs id="outer">
        <unsc-tab-list><unsc-tab value="o1">o1</unsc-tab><unsc-tab value="o2">o2</unsc-tab></unsc-tab-list>
        <unsc-tab-panel value="o1">
          <unsc-tabs id="inner">
            <unsc-tab-list><unsc-tab value="i1">i1</unsc-tab><unsc-tab value="i2">i2</unsc-tab></unsc-tab-list>
          </unsc-tabs>
        </unsc-tab-panel>
      </unsc-tabs>`
    const outer = document.querySelector('#outer') as UnscTabs
    const inner = document.querySelector('#inner') as UnscTabs
    expect(outer.tabs).toHaveLength(2)
    ;(inner.tabs[1] as UnscTab).click()
    expect(inner.value).toBe('i2')
    expect(outer.value).toBe('o1')
  })
})
