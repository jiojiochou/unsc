import type { UnscBreadcrumb } from '../index'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { defineUnscElements } from '../index'

beforeAll(() => defineUnscElements())
afterEach(() => {
  document.body.innerHTML = ''
})

const flush = () => new Promise(resolve => setTimeout(resolve))

function mount(attrs = '', separator = '') {
  document.body.innerHTML = `
    <unsc-breadcrumb ${attrs}>
      <unsc-breadcrumb-list>
        <unsc-breadcrumb-item><a href="/">首页</a></unsc-breadcrumb-item>
        <unsc-breadcrumb-separator>${separator}</unsc-breadcrumb-separator>
        <unsc-breadcrumb-item><a href="/docs">文档</a></unsc-breadcrumb-item>
        <unsc-breadcrumb-separator>${separator}</unsc-breadcrumb-separator>
        <unsc-breadcrumb-item><unsc-breadcrumb-page>面包屑</unsc-breadcrumb-page></unsc-breadcrumb-item>
      </unsc-breadcrumb-list>
    </unsc-breadcrumb>`
  const root = document.querySelector('unsc-breadcrumb') as UnscBreadcrumb
  const seps = Array.from(document.querySelectorAll('unsc-breadcrumb-separator')) as HTMLElement[]
  return { root, seps }
}

describe('unsc-breadcrumb', () => {
  it('用 ARIA role 补上 nav / list / listitem 语义', () => {
    const { root } = mount()
    expect(root.getAttribute('role')).toBe('navigation')
    expect(root.getAttribute('aria-label')).toBe('面包屑')
    expect(document.querySelector('unsc-breadcrumb-list')!.getAttribute('role')).toBe('list')
    for (const item of document.querySelectorAll('unsc-breadcrumb-item'))
      expect(item.getAttribute('role')).toBe('listitem')
    expect(document.querySelector('unsc-breadcrumb-page')!.getAttribute('aria-current')).toBe('page')
  })

  it('不覆盖用户的 aria-label / aria-labelledby', () => {
    expect(mount('aria-label="位置"').root.getAttribute('aria-label')).toBe('位置')
    const { root } = mount('aria-labelledby="h"')
    expect(root.hasAttribute('aria-label')).toBe(false)
  })

  it('空分隔符填入 /，并对辅助技术隐藏', () => {
    const { seps } = mount()
    for (const sep of seps) {
      expect(sep.textContent).toBe('/')
      expect(sep.getAttribute('role')).toBe('presentation')
      expect(sep.getAttribute('aria-hidden')).toBe('true')
    }
  })

  it('separator 属性改变默认分隔符，并随属性更新', () => {
    const { root, seps } = mount('separator=">"')
    expect(seps[0].textContent).toBe('>')
    root.separator = '›'
    expect(seps[0].textContent).toBe('›')
  })

  it('用户写了内容的分隔符保持原样', () => {
    const { root, seps } = mount('separator=">"', '<svg class="icon"></svg>')
    expect(seps[0].querySelector('svg.icon')).not.toBeNull()
    root.separator = '›'
    expect(seps[0].querySelector('svg.icon')).not.toBeNull()
  })

  it('动态插入的部件也会被处理', async () => {
    const { root } = mount('separator=">"')
    const list = root.querySelector('unsc-breadcrumb-list')!
    const sep = document.createElement('unsc-breadcrumb-separator')
    const item = document.createElement('unsc-breadcrumb-item')
    const ellipsis = document.createElement('unsc-breadcrumb-ellipsis')
    item.append(ellipsis)
    list.append(sep, item)
    await flush()
    expect(sep.textContent).toBe('>')
    expect(item.getAttribute('role')).toBe('listitem')
    expect(ellipsis.textContent).toBe('…')
    expect(ellipsis.getAttribute('aria-hidden')).toBe('true')
  })
})
