import type { Ref } from 'vue'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import { Tab, TabList, TabPanel, TabPanels, Tabs } from '../index'

enableAutoUnmount(afterEach)

afterEach(() => {
  document.body.innerHTML = ''
})

interface TabSpec {
  value: string
  disabled?: boolean
}

const DEFAULT_TABS: TabSpec[] = [
  { value: 'account' },
  { value: 'password' },
  { value: 'team' },
]

function defaultSlot(specs: TabSpec[] = DEFAULT_TABS) {
  return () => [
    h(TabList, {}, () => specs.map(spec =>
      h(Tab, { value: spec.value, disabled: spec.disabled }, () => spec.value),
    )),
    h(TabPanels, {}, () => specs.map(spec =>
      h(TabPanel, { value: spec.value }, () => `${spec.value} panel`),
    )),
  ]
}

/** 挂载一组标签页。传入 `modelValue` 时走受控模式。 */
function mountTabs(
  tabsProps: Record<string, unknown> = {},
  slot: () => any = defaultSlot(),
) {
  const model = ref<string | undefined>(tabsProps.modelValue as string | undefined)
  const controlled = 'modelValue' in tabsProps

  const Host = defineComponent({
    setup() {
      return () => {
        // 每次渲染都重新读取 `model`，受控模式下才能跟着外部状态更新。
        const props: Record<string, unknown> = {
          ...tabsProps,
          ...(controlled
            ? {
                'modelValue': model.value,
                'onUpdate:modelValue': (value: string) => {
                  model.value = value
                },
              }
            : {}),
        }

        return h(Tabs, props, slot)
      }
    },
  })

  const wrapper = mount(Host, { attachTo: document.body })
  return { wrapper, model }
}

function tabs() {
  return Array.from(document.querySelectorAll<HTMLElement>('[role="tab"]'))
}

function tabByText(text: string) {
  const found = tabs().find(el => el.textContent === text)
  if (!found)
    throw new Error(`no tab labelled "${text}"`)
  return found
}

function panels() {
  return Array.from(document.querySelectorAll<HTMLElement>('[role="tabpanel"]'))
}

function selectedTab() {
  return document.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')
}

async function press(el: HTMLElement, key: string) {
  el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
  await flushPromises()
}

async function click(el: HTMLElement) {
  el.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  await flushPromises()
}

async function setModel(model: Ref<string | undefined>, value: string) {
  model.value = value
  await flushPromises()
}

describe('tabs：选中状态', () => {
  it('未给初始值时选中第一个标签', async () => {
    mountTabs()
    await flushPromises()

    expect(selectedTab()?.textContent).toBe('account')
  })

  it('尊重 default-value', async () => {
    mountTabs({ defaultValue: 'team' })
    await flushPromises()

    expect(selectedTab()?.textContent).toBe('team')
  })

  it('点击标签切换面板', async () => {
    mountTabs()
    await flushPromises()

    await click(tabByText('password'))

    expect(selectedTab()?.textContent).toBe('password')
    expect(panels()).toHaveLength(1)
    expect(panels()[0].textContent).toBe('password panel')
  })

  it('受控模式下由外部状态决定选中项', async () => {
    const { model } = mountTabs({ modelValue: 'account' })
    await flushPromises()

    await setModel(model, 'team')
    expect(selectedTab()?.textContent).toBe('team')
  })

  it('受控模式下点击会触发 update:modelValue', async () => {
    const { model } = mountTabs({ modelValue: 'account' })
    await flushPromises()

    await click(tabByText('password'))
    expect(model.value).toBe('password')
  })

  it('选中同一个标签不会重复触发 change', async () => {
    const { wrapper } = mountTabs()
    await flushPromises()

    await click(tabByText('account'))

    const emitted = wrapper.findComponent(Tabs).emitted('change') ?? []
    expect(emitted).toHaveLength(1) // 只有初始自动选中的那一次
  })

  it('跳过禁用的标签自动选中第一个可用的', async () => {
    mountTabs({}, defaultSlot([
      { value: 'account', disabled: true },
      { value: 'password' },
    ]))
    await flushPromises()

    expect(selectedTab()?.textContent).toBe('password')
  })

  it('点击禁用的标签没有反应', async () => {
    mountTabs({}, defaultSlot([
      { value: 'account' },
      { value: 'password', disabled: true },
    ]))
    await flushPromises()

    await click(tabByText('password'))
    expect(selectedTab()?.textContent).toBe('account')
  })
})

describe('tabs：键盘导航', () => {
  it('方向键在标签之间移动焦点并切换面板', async () => {
    mountTabs()
    await flushPromises()

    await press(tabByText('account'), 'ArrowRight')

    expect(document.activeElement).toBe(tabByText('password'))
    expect(selectedTab()?.textContent).toBe('password')
  })

  it('走到末尾后绕回第一个', async () => {
    mountTabs({ defaultValue: 'team' })
    await flushPromises()

    await press(tabByText('team'), 'ArrowRight')
    expect(selectedTab()?.textContent).toBe('account')
  })

  it(':loop="false" 时停在末尾', async () => {
    mountTabs({ defaultValue: 'team', loop: false })
    await flushPromises()

    await press(tabByText('team'), 'ArrowRight')
    expect(selectedTab()?.textContent).toBe('team')
  })

  it('纵向排列时改用上下方向键', async () => {
    mountTabs({ orientation: 'vertical' })
    await flushPromises()

    await press(tabByText('account'), 'ArrowRight')
    expect(selectedTab()?.textContent).toBe('account')

    await press(tabByText('account'), 'ArrowDown')
    expect(selectedTab()?.textContent).toBe('password')
  })

  it('按 Home / End 跳到首尾', async () => {
    mountTabs({ defaultValue: 'password' })
    await flushPromises()

    await press(tabByText('password'), 'End')
    expect(selectedTab()?.textContent).toBe('team')

    await press(tabByText('team'), 'Home')
    expect(selectedTab()?.textContent).toBe('account')
  })

  it('方向键跳过禁用的标签', async () => {
    mountTabs({}, defaultSlot([
      { value: 'account' },
      { value: 'password', disabled: true },
      { value: 'team' },
    ]))
    await flushPromises()

    await press(tabByText('account'), 'ArrowRight')
    expect(selectedTab()?.textContent).toBe('team')
  })

  it('手动模式下方向键只移动焦点', async () => {
    mountTabs({ activationMode: 'manual' })
    await flushPromises()

    await press(tabByText('account'), 'ArrowRight')

    expect(document.activeElement).toBe(tabByText('password'))
    expect(selectedTab()?.textContent).toBe('account')

    await press(tabByText('password'), 'Enter')
    expect(selectedTab()?.textContent).toBe('password')
  })
})

describe('tabs：无障碍', () => {
  it('连接 tab 与 panel 的 ARIA 属性', async () => {
    mountTabs()
    await flushPromises()

    const tab = tabByText('account')
    const panel = panels()[0]

    expect(tab.getAttribute('aria-controls')).toBe(panel.id)
    expect(panel.getAttribute('aria-labelledby')).toBe(tab.id)
    expect(document.querySelector('[role="tablist"]')?.getAttribute('aria-orientation'))
      .toBe('horizontal')
  })

  it('面板被卸载时不留下悬空的 aria-controls', async () => {
    mountTabs()
    await flushPromises()

    // 未选中的面板默认不在 DOM 中，指过去就是无效引用。
    expect(tabByText('password').hasAttribute('aria-controls')).toBe(false)

    await click(tabByText('password'))
    expect(tabByText('password').getAttribute('aria-controls')).toBe(panels()[0].id)
    expect(tabByText('account').hasAttribute('aria-controls')).toBe(false)
  })

  it(':unmount="false" 时所有标签都接上 aria-controls', async () => {
    mountTabs({ unmount: false })
    await flushPromises()

    const ids = new Set(panels().map(panel => panel.id))
    for (const tab of tabs())
      expect(ids.has(tab.getAttribute('aria-controls') ?? '')).toBe(true)
  })

  it('使用漫游 tabindex', async () => {
    mountTabs()
    await flushPromises()

    expect(tabByText('account').getAttribute('tabindex')).toBe('0')
    expect(tabByText('password').getAttribute('tabindex')).toBe('-1')

    await click(tabByText('password'))
    expect(tabByText('account').getAttribute('tabindex')).toBe('-1')
    expect(tabByText('password').getAttribute('tabindex')).toBe('0')
  })

  it('禁用的标签保持可聚焦，用 aria-disabled 表达状态', async () => {
    mountTabs({}, defaultSlot([
      { value: 'account' },
      { value: 'password', disabled: true },
    ]))
    await flushPromises()

    const tab = tabByText('password')
    expect(tab.getAttribute('aria-disabled')).toBe('true')
    expect(tab.hasAttribute('disabled')).toBe(false)
  })
})

describe('tabs：渲染', () => {
  it('默认只渲染选中的面板', async () => {
    mountTabs()
    await flushPromises()

    expect(panels()).toHaveLength(1)
  })

  it(':unmount="false" 时保留所有面板并标记 hidden', async () => {
    mountTabs({ unmount: false })
    await flushPromises()

    const all = panels()
    expect(all).toHaveLength(3)
    expect(all[0].hasAttribute('hidden')).toBe(false)
    expect(all[1].hasAttribute('hidden')).toBe(true)
  })

  it('暴露 data-state 样式钩子', async () => {
    mountTabs()
    await flushPromises()

    expect(tabByText('account').dataset.state).toBe('active')
    expect(tabByText('password').dataset.state).toBe('inactive')
    expect(panels()[0].dataset.state).toBe('active')
  })

  it('支持通过 as 更换标签', async () => {
    mountTabs({ as: 'section' }, () => [
      h(TabList, { as: 'nav' }, () => [
        h(Tab, { as: 'a', value: 'account' }, () => 'account'),
      ]),
      h(TabPanel, { as: 'article', value: 'account' }, () => 'panel'),
    ])
    await flushPromises()

    expect(document.querySelector('[data-unsc-tabs]')?.tagName).toBe('SECTION')
    expect(document.querySelector('[role="tablist"]')?.tagName).toBe('NAV')
    expect(document.querySelector('[role="tab"]')?.tagName).toBe('A')
    expect(document.querySelector('[role="tabpanel"]')?.tagName).toBe('ARTICLE')
  })

  it('用户事件处理器追加在内置处理器之后', async () => {
    let clicked = false
    mountTabs({}, () => [
      h(TabList, {}, () => [
        h(Tab, { value: 'account', onClick: () => (clicked = true) }, () => 'account'),
        h(Tab, { value: 'password' }, () => 'password'),
      ]),
    ])
    await flushPromises()

    await click(tabByText('account'))
    expect(clicked).toBe(true)
  })

  it('缺少父级 Tabs 时抛出明确错误', () => {
    expect(() => mount(Tab, { props: { value: 'a' } }))
      .toThrow(/<Tab \/> is missing a parent <Tabs \/> component\./)
  })
})

describe('tabs：动态标签', () => {
  it('选中的标签被移除后回退到第一个可用标签', async () => {
    const specs = ref<TabSpec[]>([...DEFAULT_TABS])

    const Host = defineComponent({
      setup() {
        return () => h(Tabs, { defaultValue: 'team' }, () => [
          h(TabList, {}, () => specs.value.map(spec =>
            h(Tab, { key: spec.value, value: spec.value }, () => spec.value),
          )),
        ])
      },
    })

    mount(Host, { attachTo: document.body })
    await flushPromises()
    expect(selectedTab()?.textContent).toBe('team')

    specs.value = specs.value.filter(spec => spec.value !== 'team')
    await flushPromises()

    expect(selectedTab()?.textContent).toBe('account')
  })

  it('选中的标签变为禁用后回退', async () => {
    const disabled = ref(false)

    const Host = defineComponent({
      setup() {
        return () => h(Tabs, { defaultValue: 'account' }, () => [
          h(TabList, {}, () => [
            h(Tab, { value: 'account', disabled: disabled.value }, () => 'account'),
            h(Tab, { value: 'password' }, () => 'password'),
          ]),
        ])
      },
    })

    mount(Host, { attachTo: document.body })
    await flushPromises()

    disabled.value = true
    await flushPromises()

    expect(selectedTab()?.textContent).toBe('password')
  })

  it('中途插入的标签按文档顺序参与键盘导航', async () => {
    const specs = ref<TabSpec[]>([{ value: 'account' }, { value: 'team' }])

    const Host = defineComponent({
      setup() {
        return () => h(Tabs, {}, () => [
          h(TabList, {}, () => specs.value.map(spec =>
            h(Tab, { key: spec.value, value: spec.value }, () => spec.value),
          )),
        ])
      },
    })

    mount(Host, { attachTo: document.body })
    await flushPromises()

    specs.value = [{ value: 'account' }, { value: 'password' }, { value: 'team' }]
    await flushPromises()

    await press(tabByText('account'), 'ArrowRight')
    expect(selectedTab()?.textContent).toBe('password')
  })
})
