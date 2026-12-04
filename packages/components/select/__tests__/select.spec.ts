import type { Ref } from 'vue'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import { Modal, ModalPanel } from '../../modal'
import {
  Select,
  SelectGroup,
  SelectGroupLabel,
  SelectLabel,
  SelectOption,
  SelectOptions,
  SelectTrigger,
  SelectValue,
} from '../index'

enableAutoUnmount(afterEach)

afterEach(() => {
  document.body.innerHTML = ''
  vi.useRealTimers()
})

interface OptionSpec {
  value: string
  label?: string
  disabled?: boolean
}

const DEFAULT_OPTIONS: OptionSpec[] = [
  { value: 'bj', label: '北京' },
  { value: 'sh', label: '上海' },
  { value: 'gz', label: '广州' },
]

function defaultSlot(specs: OptionSpec[] = DEFAULT_OPTIONS) {
  return () => [
    h(SelectTrigger, {}, () => h(SelectValue)),
    h(SelectOptions, {}, () => specs.map(spec =>
      h(
        SelectOption,
        { key: spec.value, value: spec.value, disabled: spec.disabled },
        () => spec.label ?? spec.value,
      ),
    )),
  ]
}

/** 挂载一个选择器。传入 `modelValue` 时走受控模式。 */
function mountSelect(
  selectProps: Record<string, unknown> = {},
  slot: () => any = defaultSlot(),
) {
  const model = ref(selectProps.modelValue as any)
  const controlled = 'modelValue' in selectProps

  const Host = defineComponent({
    setup() {
      return () => {
        // 每次渲染都重新读取 `model`，受控模式下才能跟着外部状态更新。
        const props: Record<string, unknown> = {
          ...selectProps,
          ...(controlled
            ? {
                'modelValue': model.value,
                'onUpdate:modelValue': (value: any) => {
                  model.value = value
                },
              }
            : {}),
        }

        return h(Select, props, slot)
      }
    },
  })

  const wrapper = mount(Host, { attachTo: document.body })
  return { wrapper, model }
}

function trigger() {
  const el = document.querySelector<HTMLElement>('[role="combobox"]')
  if (!el)
    throw new Error('no trigger rendered')
  return el
}

function list() {
  return document.querySelector<HTMLElement>('[role="listbox"]')
}

function options() {
  return Array.from(document.querySelectorAll<HTMLElement>('[role="option"]'))
}

function optionByText(text: string) {
  const found = options().find(el => el.textContent === text)
  if (!found)
    throw new Error(`no option labelled "${text}"`)
  return found
}

function activeOption() {
  const id = trigger().getAttribute('aria-activedescendant')
  return id ? document.getElementById(id) : null
}

function selectedOptions() {
  return options().filter(el => el.getAttribute('aria-selected') === 'true')
}

function isOpen() {
  return trigger().getAttribute('aria-expanded') === 'true'
}

async function press(el: HTMLElement, key: string, init: KeyboardEventInit = {}) {
  el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }))
  await flushPromises()
}

async function click(el: HTMLElement) {
  el.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  await flushPromises()
}

async function pointerdown(el: HTMLElement | Node) {
  el.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }))
  await flushPromises()
}

/** 展开浮层：默认收起，绝大多数用例都要先来这一步。 */
async function open() {
  await click(trigger())
  await flushPromises()
}

async function setModel(model: Ref<any>, value: any) {
  model.value = value
  await flushPromises()
}

describe('select：展开与收起', () => {
  it('默认收起，选项不在 DOM 中', async () => {
    mountSelect()
    await flushPromises()

    expect(isOpen()).toBe(false)
    expect(list()).toBe(null)
  })

  it('点击触发器展开，再点收起', async () => {
    mountSelect()
    await open()

    expect(isOpen()).toBe(true)
    expect(options()).toHaveLength(3)

    await click(trigger())
    expect(isOpen()).toBe(false)
  })

  it('按 Escape 收起', async () => {
    mountSelect()
    await open()

    await press(trigger(), 'Escape')
    expect(isOpen()).toBe(false)
  })

  it(':close-on-escape="false" 时 Escape 不收起', async () => {
    mountSelect({ closeOnEscape: false })
    await open()

    await press(trigger(), 'Escape')
    expect(isOpen()).toBe(true)
  })

  it('点击外部收起', async () => {
    mountSelect()
    await open()

    await pointerdown(document.body)
    expect(isOpen()).toBe(false)
  })

  it('初始即展开（受控 open 为 true）时 时 Escape 同样生效', async () => {
    const { wrapper } = mountSelect({ 'open': true, 'onUpdate:open': () => {} })
    await flushPromises()
    expect(isOpen()).toBe(true)

    await press(trigger(), 'Escape')
    expect(wrapper.findComponent(Select).emitted('update:open')).toEqual([[false]])
  })

  it('点击组件内部不收起', async () => {
    mountSelect()
    await open()

    await pointerdown(optionByText('北京'))
    expect(isOpen()).toBe(true)
  })

  it('按 Tab 收起但不阻止焦点离开', async () => {
    mountSelect()
    await open()

    const event = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
    trigger().dispatchEvent(event)
    await flushPromises()

    expect(isOpen()).toBe(false)
    expect(event.defaultPrevented).toBe(false)
  })

  it('受控模式下由外部状态决定展开', async () => {
    const openRef = ref(false)
    const Host = defineComponent({
      setup() {
        return () => h(
          Select,
          { 'open': openRef.value, 'onUpdate:open': (v: boolean) => (openRef.value = v) },
          defaultSlot(),
        )
      },
    })
    mount(Host, { attachTo: document.body })
    await flushPromises()

    expect(isOpen()).toBe(false)

    openRef.value = true
    await flushPromises()
    expect(isOpen()).toBe(true)

    // 选中后组件请求收起，外部状态跟着变。
    await click(optionByText('北京'))
    expect(openRef.value).toBe(false)
  })

  it('禁用时无法展开', async () => {
    mountSelect({ disabled: true })
    await open()

    expect(isOpen()).toBe(false)
  })

  it('展开后被禁用会自动收起', async () => {
    const disabled = ref(false)
    const Host = defineComponent({
      setup() {
        return () => h(Select, { disabled: disabled.value }, defaultSlot())
      },
    })
    mount(Host, { attachTo: document.body })
    await open()
    expect(isOpen()).toBe(true)

    disabled.value = true
    await flushPromises()
    expect(isOpen()).toBe(false)
  })

  it('嵌在 Modal 里时 Escape 只收起浮层，不关掉弹窗', async () => {
    const modalOpen = ref(true)
    const Host = defineComponent({
      setup() {
        return () => h(
          Modal,
          { 'open': modalOpen.value, 'onUpdate:open': (v: boolean) => (modalOpen.value = v) },
          () => h(ModalPanel, {}, () => h(Select, {}, defaultSlot())),
        )
      },
    })
    mount(Host, { attachTo: document.body })
    await open()

    await press(trigger(), 'Escape')

    expect(isOpen()).toBe(false)
    expect(modalOpen.value).toBe(true)

    // 浮层收起后 Escape 才轮到弹窗
    await press(trigger(), 'Escape')
    expect(modalOpen.value).toBe(false)
  })
})

describe('select：选中状态', () => {
  it('点击选项选中并收起', async () => {
    const { wrapper } = mountSelect()
    await open()

    await click(optionByText('上海'))

    expect(isOpen()).toBe(false)
    expect(wrapper.findComponent(Select).emitted('update:modelValue')?.[0]).toEqual(['sh'])
  })

  it('尊重 default-value', async () => {
    mountSelect({ defaultValue: 'gz' })
    await open()

    expect(selectedOptions().map(el => el.textContent)).toEqual(['广州'])
  })

  it('受控模式下由外部状态决定选中项', async () => {
    const { model } = mountSelect({ modelValue: 'bj' })
    await open()

    expect(selectedOptions().map(el => el.textContent)).toEqual(['北京'])

    await setModel(model, 'gz')
    expect(selectedOptions().map(el => el.textContent)).toEqual(['广州'])
  })

  it('受控模式下点击会触发 update:modelValue', async () => {
    const { model } = mountSelect({ modelValue: 'bj' })
    await open()

    await click(optionByText('上海'))
    expect(model.value).toBe('sh')
  })

  it('点击禁用的选项没有反应', async () => {
    mountSelect({}, defaultSlot([
      { value: 'bj', label: '北京' },
      { value: 'sh', label: '上海', disabled: true },
    ]))
    await open()

    await click(optionByText('上海'))
    expect(isOpen()).toBe(true)
    expect(selectedOptions()).toHaveLength(0)
  })

  it('重复选中同一项不触发 change', async () => {
    const { wrapper } = mountSelect({ defaultValue: 'bj' })
    await open()

    await click(optionByText('北京'))
    expect(wrapper.findComponent(Select).emitted('change')).toBeUndefined()
  })
})

describe('select：多选', () => {
  it('多选时切换选中状态且不收起', async () => {
    const { wrapper } = mountSelect({ multiple: true })
    await open()

    await click(optionByText('北京'))
    expect(isOpen()).toBe(true)

    await click(optionByText('广州'))
    expect(selectedOptions().map(el => el.textContent)).toEqual(['北京', '广州'])

    // 再点一次取消选中
    await click(optionByText('北京'))
    expect(selectedOptions().map(el => el.textContent)).toEqual(['广州'])

    const emitted = wrapper.findComponent(Select).emitted('update:modelValue') ?? []
    expect(emitted[emitted.length - 1]).toEqual([['gz']])
  })

  it('多选时 modelValue 始终是数组', async () => {
    const { wrapper } = mountSelect({ multiple: true })
    await open()

    await click(optionByText('北京'))
    expect(wrapper.findComponent(Select).emitted('update:modelValue')?.[0]).toEqual([['bj']])
  })

  it(':close-on-select="true" 时多选也收起', async () => {
    mountSelect({ multiple: true, closeOnSelect: true })
    await open()

    await click(optionByText('北京'))
    expect(isOpen()).toBe(false)
  })

  it('单选时取消选中要靠重新选择，点自己不会清空', async () => {
    mountSelect({ defaultValue: 'bj' })
    await open()

    await click(optionByText('北京'))
    await open()
    expect(selectedOptions().map(el => el.textContent)).toEqual(['北京'])
  })
})

describe('select：键盘导航', () => {
  it('收起状态下按 ↓ 展开并高亮第一项', async () => {
    mountSelect()
    await press(trigger(), 'ArrowDown')
    await flushPromises()

    expect(isOpen()).toBe(true)
    expect(activeOption()?.textContent).toBe('北京')
  })

  it('收起状态下按 ↑ 展开并高亮最后一项', async () => {
    mountSelect()
    await press(trigger(), 'ArrowUp')
    await flushPromises()

    expect(isOpen()).toBe(true)
    expect(activeOption()?.textContent).toBe('广州')
  })

  it('有选中值时展开只高亮选中项，不多走一格', async () => {
    mountSelect({ defaultValue: 'sh' })
    await press(trigger(), 'ArrowDown')
    await flushPromises()

    expect(activeOption()?.textContent).toBe('上海')
  })

  it('方向键移动高亮项', async () => {
    mountSelect()
    await open()
    expect(activeOption()?.textContent).toBe('北京')

    await press(trigger(), 'ArrowDown')
    expect(activeOption()?.textContent).toBe('上海')

    await press(trigger(), 'ArrowUp')
    expect(activeOption()?.textContent).toBe('北京')
  })

  it('走到末尾后绕回第一个', async () => {
    mountSelect()
    await open()

    await press(trigger(), 'End')
    expect(activeOption()?.textContent).toBe('广州')

    await press(trigger(), 'ArrowDown')
    expect(activeOption()?.textContent).toBe('北京')
  })

  it(':loop="false" 时停在末尾', async () => {
    mountSelect({ loop: false })
    await open()

    await press(trigger(), 'End')
    await press(trigger(), 'ArrowDown')
    expect(activeOption()?.textContent).toBe('广州')
  })

  it('按 Home / End 跳到首尾', async () => {
    mountSelect()
    await open()

    await press(trigger(), 'End')
    expect(activeOption()?.textContent).toBe('广州')

    await press(trigger(), 'Home')
    expect(activeOption()?.textContent).toBe('北京')
  })

  it('方向键跳过禁用的选项', async () => {
    mountSelect({}, defaultSlot([
      { value: 'bj', label: '北京' },
      { value: 'sh', label: '上海', disabled: true },
      { value: 'gz', label: '广州' },
    ]))
    await open()

    await press(trigger(), 'ArrowDown')
    expect(activeOption()?.textContent).toBe('广州')
  })

  it('按 Enter 选中高亮项', async () => {
    const { wrapper } = mountSelect()
    await open()

    await press(trigger(), 'ArrowDown')
    await press(trigger(), 'Enter')

    expect(wrapper.findComponent(Select).emitted('update:modelValue')?.[0]).toEqual(['sh'])
    expect(isOpen()).toBe(false)
  })

  it('按 Space 选中高亮项', async () => {
    const { wrapper } = mountSelect()
    await open()

    await press(trigger(), ' ')
    expect(wrapper.findComponent(Select).emitted('update:modelValue')?.[0]).toEqual(['bj'])
  })

  it('收起状态下按 Space 只展开', async () => {
    const { wrapper } = mountSelect()
    await press(trigger(), ' ')
    await flushPromises()

    expect(isOpen()).toBe(true)
    expect(wrapper.findComponent(Select).emitted('update:modelValue')).toBeUndefined()
  })

  it('alt+↓ 只展开不移动高亮，Alt+↑ 收起', async () => {
    mountSelect({ defaultValue: 'gz' })
    await press(trigger(), 'ArrowDown', { altKey: true })
    await flushPromises()

    expect(isOpen()).toBe(true)
    // 展开时回到已选中的项，而不是被方向键推到下一个
    expect(activeOption()?.textContent).toBe('广州')

    await press(trigger(), 'ArrowUp', { altKey: true })
    expect(isOpen()).toBe(false)
  })

  it('展开时高亮已选中的项', async () => {
    mountSelect({ defaultValue: 'gz' })
    await open()

    expect(activeOption()?.textContent).toBe('广州')
  })

  it('收起后清掉高亮，重新展开回到选中项', async () => {
    mountSelect({ defaultValue: 'bj' })
    await open()

    await press(trigger(), 'End')
    expect(activeOption()?.textContent).toBe('广州')

    await press(trigger(), 'Escape')
    await open()
    expect(activeOption()?.textContent).toBe('北京')
  })

  it('鼠标移过选项时同步高亮', async () => {
    mountSelect()
    await open()

    optionByText('广州').dispatchEvent(new MouseEvent('pointermove', { bubbles: true }))
    await flushPromises()

    expect(activeOption()?.textContent).toBe('广州')
  })
})

describe('select：首字母跳转', () => {
  const LETTERS: OptionSpec[] = [
    { value: 'a', label: 'Apple' },
    { value: 'b', label: 'Banana' },
    { value: 'c', label: 'Blueberry' },
    { value: 'd', label: 'Cherry' },
  ]

  it('展开时按字母高亮匹配的选项', async () => {
    mountSelect({}, defaultSlot(LETTERS))
    await open()

    await press(trigger(), 'c')
    expect(activeOption()?.textContent).toBe('Cherry')
  })

  it('连续按键累积成查询串', async () => {
    mountSelect({}, defaultSlot(LETTERS))
    await open()

    await press(trigger(), 'b')
    expect(activeOption()?.textContent).toBe('Banana')

    await press(trigger(), 'l')
    expect(activeOption()?.textContent).toBe('Blueberry')
  })

  it('重复按同一个字母在候选项之间循环', async () => {
    mountSelect({}, defaultSlot(LETTERS))
    await open()

    await press(trigger(), 'b')
    expect(activeOption()?.textContent).toBe('Banana')

    await press(trigger(), 'b')
    expect(activeOption()?.textContent).toBe('Blueberry')

    await press(trigger(), 'b')
    expect(activeOption()?.textContent).toBe('Banana')
  })

  it('停顿超过间隔后重新开始一个查询串', async () => {
    vi.useFakeTimers()
    mountSelect({ typeaheadTimeout: 300 }, defaultSlot(LETTERS))
    await open()

    await press(trigger(), 'b')
    expect(activeOption()?.textContent).toBe('Banana')

    vi.advanceTimersByTime(400)

    // 查询串已经重置，这次的 'c' 是新的开头，而不是 'bc'
    await press(trigger(), 'c')
    expect(activeOption()?.textContent).toBe('Cherry')
  })

  it('收起状态下按字母展开并高亮匹配项', async () => {
    const { wrapper } = mountSelect({}, defaultSlot(LETTERS))
    await flushPromises()

    await press(trigger(), 'c')
    await flushPromises()

    // 选项收起时并不在 DOM 中，没有可匹配的文字，所以先展开再应用这次按键
    expect(isOpen()).toBe(true)
    expect(activeOption()?.textContent).toBe('Cherry')
    expect(wrapper.findComponent(Select).emitted('update:modelValue')).toBeUndefined()
  })

  it('跳过禁用的选项', async () => {
    mountSelect({}, defaultSlot([
      { value: 'a', label: 'Apple' },
      { value: 'b', label: 'Banana', disabled: true },
      { value: 'c', label: 'Blueberry' },
    ]))
    await open()

    await press(trigger(), 'b')
    expect(activeOption()?.textContent).toBe('Blueberry')
  })

  it('没有匹配项时不阻止默认行为', async () => {
    mountSelect({}, defaultSlot(LETTERS))
    await open()

    const event = new KeyboardEvent('keydown', { key: 'z', bubbles: true, cancelable: true })
    trigger().dispatchEvent(event)
    await flushPromises()

    expect(event.defaultPrevented).toBe(false)
  })
})

describe('select：SelectValue', () => {
  it('未选中时显示占位文字', async () => {
    mountSelect({ placeholder: '请选择城市' })
    await flushPromises()

    const value = document.querySelector('[data-unsc-select-value]')
    expect(value?.textContent).toBe('请选择城市')
    expect(value?.hasAttribute('data-placeholder')).toBe(true)
  })

  it('显示选中项的文字', async () => {
    mountSelect({ placeholder: '请选择城市' })
    await open()
    await click(optionByText('上海'))

    const value = document.querySelector('[data-unsc-select-value]')
    expect(value?.textContent).toBe('上海')
    expect(value?.hasAttribute('data-placeholder')).toBe(false)
  })

  it('浮层收起、选项被卸载后仍能显示文字', async () => {
    mountSelect()
    await open()
    await click(optionByText('广州'))

    // 选项此时已经不在 DOM 中了
    expect(options()).toHaveLength(0)
    expect(document.querySelector('[data-unsc-select-value]')?.textContent).toBe('广州')
  })

  it('多选时用分隔符连接各项文字', async () => {
    mountSelect({ multiple: true }, () => [
      h(SelectTrigger, {}, () => h(SelectValue, { separator: ' / ' })),
      h(SelectOptions, {}, () => DEFAULT_OPTIONS.map(spec =>
        h(SelectOption, { key: spec.value, value: spec.value }, () => spec.label),
      )),
    ])
    await open()

    await click(optionByText('北京'))
    await click(optionByText('广州'))

    expect(document.querySelector('[data-unsc-select-value]')?.textContent).toBe('北京 / 广州')
  })

  it('label prop 覆盖自动提取的文字', async () => {
    mountSelect({}, () => [
      h(SelectTrigger, {}, () => h(SelectValue)),
      h(SelectOptions, {}, () => [
        h(SelectOption, { value: 'bj', label: '北京市' }, () => '北京 🏙'),
      ]),
    ])
    await open()
    await click(optionByText('北京 🏙'))

    expect(document.querySelector('[data-unsc-select-value]')?.textContent).toBe('北京市')
  })

  it('插槽参数带上选中的值与文字', async () => {
    mountSelect({ defaultValue: 'sh' }, () => [
      h(SelectTrigger, {}, () => h(SelectValue, {}, {
        default: ({ selected, label }: any) => `${selected}:${label}`,
      })),
      h(SelectOptions, {}, () => DEFAULT_OPTIONS.map(spec =>
        h(SelectOption, { key: spec.value, value: spec.value }, () => spec.label),
      )),
    ])
    // 选项要挂载一次，文字才注册进来
    await open()
    await press(trigger(), 'Escape')

    expect(document.querySelector('[data-unsc-select-value]')?.textContent).toBe('sh:上海')
  })
})

describe('select：无障碍', () => {
  it('触发器带 combobox 语义', async () => {
    mountSelect()
    await flushPromises()

    const el = trigger()
    expect(el.getAttribute('aria-haspopup')).toBe('listbox')
    expect(el.getAttribute('aria-expanded')).toBe('false')
    // 浮层未挂载时不能指过去，否则是悬空引用
    expect(el.hasAttribute('aria-controls')).toBe(false)
  })

  it('展开后连接 aria-controls 与 aria-activedescendant', async () => {
    mountSelect()
    await open()

    expect(trigger().getAttribute('aria-controls')).toBe(list()?.id)
    expect(trigger().getAttribute('aria-activedescendant')).toBe(optionByText('北京').id)
  })

  it('收起后清掉 aria-activedescendant', async () => {
    mountSelect()
    await open()
    await press(trigger(), 'Escape')

    expect(trigger().hasAttribute('aria-activedescendant')).toBe(false)
  })

  it('selectLabel 接到触发器的 aria-labelledby', async () => {
    mountSelect({}, () => [
      h(SelectLabel, {}, () => '城市'),
      h(SelectTrigger, {}, () => h(SelectValue)),
      h(SelectOptions, {}, () => [h(SelectOption, { value: 'bj' }, () => '北京')]),
    ])
    await flushPromises()

    const label = document.querySelector('[data-unsc-select-label]')
    expect(trigger().getAttribute('aria-labelledby')).toBe(label?.id)
  })

  it('分组接到自己的标题', async () => {
    mountSelect({}, () => [
      h(SelectTrigger, {}, () => h(SelectValue)),
      h(SelectOptions, {}, () => [
        h(SelectGroup, {}, () => [
          h(SelectGroupLabel, {}, () => '华北'),
          h(SelectOption, { value: 'bj' }, () => '北京'),
        ]),
      ]),
    ])
    await open()

    const group = document.querySelector('[role="group"]')
    const label = document.querySelector('[data-unsc-select-group-label]')
    expect(group?.getAttribute('aria-labelledby')).toBe(label?.id)
  })

  it('禁用的选项保持在无障碍树中，用 aria-disabled 表达状态', async () => {
    mountSelect({}, defaultSlot([
      { value: 'bj', label: '北京' },
      { value: 'sh', label: '上海', disabled: true },
    ]))
    await open()

    const el = optionByText('上海')
    expect(el.getAttribute('aria-disabled')).toBe('true')
    expect(el.hasAttribute('disabled')).toBe(false)
  })

  it('多选时标记 aria-multiselectable', async () => {
    mountSelect({ multiple: true })
    await open()

    expect(list()?.getAttribute('aria-multiselectable')).toBe('true')
  })

  it('选项卸载后不留下悬空的 aria-activedescendant', async () => {
    const specs = ref<OptionSpec[]>([...DEFAULT_OPTIONS])
    const Host = defineComponent({
      setup() {
        return () => h(Select, {}, () => [
          h(SelectTrigger, {}, () => h(SelectValue)),
          h(SelectOptions, {}, () => specs.value.map(spec =>
            h(SelectOption, { key: spec.value, value: spec.value }, () => spec.label),
          )),
        ])
      },
    })
    mount(Host, { attachTo: document.body })
    await open()

    await press(trigger(), 'End')
    expect(activeOption()?.textContent).toBe('广州')

    specs.value = specs.value.filter(spec => spec.value !== 'gz')
    await flushPromises()

    const id = trigger().getAttribute('aria-activedescendant')
    expect(id === null || document.getElementById(id) !== null).toBe(true)
  })
})

describe('select：渲染', () => {
  it('暴露 data-state 样式钩子', async () => {
    mountSelect({ defaultValue: 'bj' })
    await open()

    expect(document.querySelector<HTMLElement>('[data-unsc-select]')?.dataset.state).toBe('open')
    expect(trigger().dataset.state).toBe('open')
    expect(optionByText('北京').dataset.state).toBe('selected')
    expect(optionByText('上海').dataset.state).toBe('unselected')
  })

  it('高亮与选中是两个独立的状态', async () => {
    mountSelect({ defaultValue: 'bj' })
    await open()

    await press(trigger(), 'ArrowDown')

    expect(optionByText('北京').dataset.state).toBe('selected')
    expect(optionByText('北京').hasAttribute('data-active')).toBe(false)
    expect(optionByText('上海').dataset.state).toBe('unselected')
    expect(optionByText('上海').hasAttribute('data-active')).toBe(true)
  })

  it(':unmount="false" 时保留浮层并标记 hidden', async () => {
    mountSelect({ unmount: false })
    await flushPromises()

    expect(list()).not.toBe(null)
    expect(list()?.hasAttribute('hidden')).toBe(true)
    // 浮层一直在 DOM 里，可以放心指过去
    expect(trigger().getAttribute('aria-controls')).toBe(list()?.id)

    await open()
    expect(list()?.hasAttribute('hidden')).toBe(false)
  })

  it('支持通过 as 更换标签', async () => {
    mountSelect({ as: 'section' }, () => [
      h(SelectTrigger, { as: 'div' }, () => h(SelectValue, { as: 'strong' })),
      h(SelectOptions, { as: 'ul' }, () => [
        h(SelectOption, { as: 'li', value: 'bj' }, () => '北京'),
      ]),
    ])
    await flushPromises()

    expect(document.querySelector('[data-unsc-select]')?.tagName).toBe('SECTION')
    expect(trigger().tagName).toBe('DIV')
    expect(document.querySelector('[data-unsc-select-value]')?.tagName).toBe('STRONG')

    await open()
    expect(list()?.tagName).toBe('UL')
    expect(options()[0].tagName).toBe('LI')
  })

  it('非按钮触发器补上 tabindex', async () => {
    mountSelect({}, () => [
      h(SelectTrigger, { as: 'div' }, () => h(SelectValue)),
      h(SelectOptions, {}, () => [h(SelectOption, { value: 'bj' }, () => '北京')]),
    ])
    await flushPromises()

    expect(trigger().getAttribute('tabindex')).toBe('0')
  })

  it('用户事件处理器追加在内置处理器之后', async () => {
    let clicked = false
    mountSelect({}, () => [
      h(SelectTrigger, { onClick: () => (clicked = true) }, () => h(SelectValue)),
      h(SelectOptions, {}, () => [h(SelectOption, { value: 'bj' }, () => '北京')]),
    ])
    await flushPromises()

    await click(trigger())
    expect(clicked).toBe(true)
    expect(isOpen()).toBe(true)
  })

  it('缺少父级 Select 时抛出明确错误', () => {
    expect(() => mount(SelectTrigger))
      .toThrow(/<SelectTrigger \/> is missing a parent <Select \/> component\./)
  })

  it('缺少父级 SelectGroup 时抛出明确错误', () => {
    expect(() => mount(SelectGroupLabel))
      .toThrow(/<SelectGroupLabel \/> is missing a parent <SelectGroup \/> component\./)
  })
})

describe('select：动态选项', () => {
  it('中途插入的选项按文档顺序参与键盘导航', async () => {
    const specs = ref<OptionSpec[]>([
      { value: 'bj', label: '北京' },
      { value: 'gz', label: '广州' },
    ])
    const Host = defineComponent({
      setup() {
        return () => h(Select, {}, () => [
          h(SelectTrigger, {}, () => h(SelectValue)),
          h(SelectOptions, {}, () => specs.value.map(spec =>
            h(SelectOption, { key: spec.value, value: spec.value }, () => spec.label),
          )),
        ])
      },
    })
    mount(Host, { attachTo: document.body })
    await open()

    specs.value = [
      { value: 'bj', label: '北京' },
      { value: 'sh', label: '上海' },
      { value: 'gz', label: '广州' },
    ]
    await flushPromises()

    await press(trigger(), 'ArrowDown')
    expect(activeOption()?.textContent).toBe('上海')
  })

  it('选项文字变化后 SelectValue 跟着更新', async () => {
    const label = ref('北京')
    const Host = defineComponent({
      setup() {
        return () => h(Select, { defaultValue: 'bj' }, () => [
          h(SelectTrigger, {}, () => h(SelectValue)),
          h(SelectOptions, { }, () => [
            h(SelectOption, { value: 'bj' }, () => label.value),
          ]),
        ])
      },
    })
    mount(Host, { attachTo: document.body })
    await open()

    expect(document.querySelector('[data-unsc-select-value]')?.textContent).toBe('北京')

    label.value = '北京市'
    await flushPromises()

    expect(document.querySelector('[data-unsc-select-value]')?.textContent).toBe('北京市')
  })
})
