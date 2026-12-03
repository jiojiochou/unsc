import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import {
  Breadcrumb,
  BreadcrumbEllipsis,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '../index'

enableAutoUnmount(afterEach)

function mountBreadcrumb(rootProps: Record<string, unknown> = {}, separatorSlot?: () => any) {
  const sep = () => h(BreadcrumbSeparator, {}, separatorSlot ? { default: separatorSlot } : undefined)
  return mount(() => h(Breadcrumb, rootProps, () =>
    h(BreadcrumbList, {}, () => [
      h(BreadcrumbItem, {}, () => h(BreadcrumbLink, { href: '/' }, () => '首页')),
      sep(),
      h(BreadcrumbItem, {}, () => h(BreadcrumbLink, { href: '/docs' }, () => '文档')),
      sep(),
      h(BreadcrumbItem, {}, () => h(BreadcrumbPage, {}, () => '面包屑')),
    ])))
}

describe('breadcrumb', () => {
  it('渲染 nav > ol > li 结构，并带默认 aria-label', () => {
    const wrapper = mountBreadcrumb()
    const nav = wrapper.find('nav')
    expect(nav.attributes('aria-label')).toBe('面包屑')
    expect(nav.attributes('data-unsc-breadcrumb')).toBe('')
    expect(wrapper.find('nav > ol').exists()).toBe(true)
    expect(wrapper.findAll('ol > li')).toHaveLength(5)
    expect(wrapper.findAll('a')).toHaveLength(2)
  })

  it('用户的 aria-label 覆盖默认值，写了 aria-labelledby 时不再加默认值', () => {
    expect(mountBreadcrumb({ 'aria-label': '位置' }).find('nav').attributes('aria-label')).toBe('位置')

    const nav = mountBreadcrumb({ 'aria-labelledby': 'heading' }).find('nav')
    expect(nav.attributes('aria-labelledby')).toBe('heading')
    expect(nav.attributes('aria-label')).toBeUndefined()
  })

  it('当前页带 aria-current="page"，链接不带', () => {
    const wrapper = mountBreadcrumb()
    expect(wrapper.find('[data-unsc-breadcrumb-page]').attributes('aria-current')).toBe('page')
    for (const link of wrapper.findAll('a'))
      expect(link.attributes('aria-current')).toBeUndefined()
  })

  it('分隔符对辅助技术隐藏，默认内容为 /', () => {
    const seps = mountBreadcrumb().findAll('[data-unsc-breadcrumb-separator]')
    expect(seps).toHaveLength(2)
    for (const sep of seps) {
      expect(sep.element.tagName).toBe('LI')
      expect(sep.attributes('role')).toBe('presentation')
      expect(sep.attributes('aria-hidden')).toBe('true')
      expect(sep.text()).toBe('/')
    }
  })

  it('根节点 separator 改变默认分隔符，插槽内容优先', () => {
    expect(mountBreadcrumb({ separator: '>' }).find('[data-unsc-breadcrumb-separator]').text()).toBe('>')

    const custom = mountBreadcrumb({ separator: '>' }, () => h('svg', { class: 'icon' }))
    const sep = custom.find('[data-unsc-breadcrumb-separator]')
    expect(sep.find('svg.icon').exists()).toBe(true)
    expect(sep.text()).toBe('')
  })

  it('脱离根节点时分隔符回退到 /', () => {
    expect(mount(BreadcrumbSeparator).text()).toBe('/')
  })

  it('breadcrumbLink current 时补上 aria-current 与 data-current', () => {
    const link = mount(BreadcrumbLink, { props: { current: true }, attrs: { href: '/x' } })
    expect(link.attributes('aria-current')).toBe('page')
    expect(link.attributes('data-current')).toBe('')
  })

  it('breadcrumbLink 的 as 可以是组件，属性与插槽透传', () => {
    const FakeRouterLink = defineComponent({
      props: { to: { type: String, required: true } },
      setup(props, { slots }) {
        return () => h('a', { href: props.to, class: 'router-link' }, slots.default?.())
      },
    })
    const link = mount(BreadcrumbLink, {
      props: { as: FakeRouterLink },
      attrs: { to: '/docs' },
      slots: { default: () => '文档' },
    })
    expect(link.find('a.router-link').attributes('href')).toBe('/docs')
    expect(link.text()).toBe('文档')
  })

  it('用户事件处理器与 class 被合并', async () => {
    const onClick = vi.fn()
    const link = mount(BreadcrumbLink, { attrs: { href: '#', class: 'crumb', onClick } })
    await link.trigger('click')
    expect(onClick).toHaveBeenCalledOnce()
    expect(link.classes()).toContain('crumb')
  })

  it('as 可以替换标签', () => {
    const wrapper = mount(() => h(Breadcrumb, { as: 'div' }, () =>
      h(BreadcrumbList, { as: 'ul' }, () => h(BreadcrumbItem, { as: 'span' }, () => 'x'))))
    expect(wrapper.find('div > ul > span').exists()).toBe(true)
  })

  it('省略号默认渲染 … 并对辅助技术隐藏', () => {
    const el = mount(BreadcrumbEllipsis)
    expect(el.text()).toBe('…')
    expect(el.attributes('aria-hidden')).toBe('true')
  })
})
