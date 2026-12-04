// @vitest-environment node
import { renderToString } from '@vue/server-renderer'
import { describe, expect, it } from 'vitest'
import { createSSRApp, h } from 'vue'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  Checkbox,
  CheckboxGroup,
  CheckboxIndicator,
  Modal,
  ModalPanel,
  ModalTitle,
  Select,
  SelectOption,
  SelectOptions,
  SelectTrigger,
  SelectValue,
  Tab,
  TabList,
  TabPanel,
  TabPanels,
  Tabs,
} from '..'

// 服务端没有 `window` / `document`，组件在 setup 和渲染阶段都不能碰它们。
function render(component: () => ReturnType<typeof h>) {
  return renderToString(createSSRApp({ render: component }))
}

describe('ssr', () => {
  it('runs in an environment without window', () => {
    expect(typeof window).toBe('undefined')
    expect(typeof document).toBe('undefined')
  })

  it.each([false, true])('renders <Select /> with open=%s', async (open) => {
    const html = await render(() => h(Select, { modelValue: 'sh', open }, () => [
      h(SelectTrigger, null, () => h(SelectValue, { placeholder: '选择城市' })),
      h(SelectOptions, null, () => [
        h(SelectOption, { value: 'bj' }, () => '北京'),
        h(SelectOption, { value: 'sh' }, () => '上海'),
      ]),
    ]))

    expect(html).toContain('role="combobox"')
    if (open)
      expect(html).toContain('role="listbox"')
  })

  it.each([false, true])('renders <Modal /> with open=%s', async (open) => {
    const html = await render(() => h(Modal, { open }, () => h(ModalPanel, null, () => [
      h(ModalTitle, null, () => '标题'),
    ])))

    if (open)
      expect(html).toContain('标题')
  })

  it('renders <Tabs />', async () => {
    const html = await render(() => h(Tabs, null, () => [
      h(TabList, null, () => [
        h(Tab, { value: 'a' }, () => 'A'),
        h(Tab, { value: 'b' }, () => 'B'),
      ]),
      h(TabPanels, null, () => [
        h(TabPanel, { value: 'a' }, () => 'Panel A'),
        h(TabPanel, { value: 'b' }, () => 'Panel B'),
      ]),
    ]))

    expect(html).toContain('role="tablist"')
  })

  it('renders <Breadcrumb />', async () => {
    const html = await render(() => h(Breadcrumb, null, () => h(BreadcrumbList, null, () => [
      h(BreadcrumbItem, null, () => h(BreadcrumbLink, { href: '/' }, () => '首页')),
      h(BreadcrumbItem, null, () => h(BreadcrumbPage, null, () => '当前')),
    ])))

    expect(html).toContain('首页')
  })
})

describe('ssr: checkbox', () => {
  it('renders <Checkbox /> and <CheckboxGroup />', async () => {
    const html = await render(() => h(CheckboxGroup, { name: 'c', defaultValue: ['a'] }, () => [
      h(Checkbox, { value: 'a' }, () => h(CheckboxIndicator, null, () => '✓')),
      h(Checkbox, { value: 'b' }),
    ]))

    expect(html).toContain('role="checkbox"')
    expect(html).toContain('aria-checked="true"')
    expect(html).toContain('role="group"')
  })
})
