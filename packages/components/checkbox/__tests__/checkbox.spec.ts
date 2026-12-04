import type { CheckboxValue } from '../index'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { h, nextTick, ref } from 'vue'
import { Checkbox, CheckboxGroup, CheckboxIndicator } from '../index'

enableAutoUnmount(afterEach)

function keydown(el: Element, key: string) {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
  el.dispatchEvent(event)
  return event
}

describe('checkbox', () => {
  it('默认渲染 button role=checkbox，未勾选', () => {
    const wrapper = mount(Checkbox)
    expect(wrapper.element.tagName).toBe('BUTTON')
    expect(wrapper.attributes('type')).toBe('button')
    expect(wrapper.attributes('role')).toBe('checkbox')
    expect(wrapper.attributes('aria-checked')).toBe('false')
    expect(wrapper.attributes('data-state')).toBe('unchecked')
    expect(wrapper.attributes('data-unsc-checkbox')).toBe('')
  })

  it('非受控：点击切换并触发事件', async () => {
    const wrapper = mount(Checkbox)
    await wrapper.trigger('click')
    expect(wrapper.attributes('aria-checked')).toBe('true')
    expect(wrapper.attributes('data-state')).toBe('checked')
    expect(wrapper.emitted('update:modelValue')).toEqual([[true]])
    expect(wrapper.emitted('change')).toEqual([[true]])

    await wrapper.trigger('click')
    expect(wrapper.attributes('aria-checked')).toBe('false')
  })

  it('defaultChecked 决定初始状态', () => {
    expect(mount(Checkbox, { props: { defaultChecked: true } }).attributes('aria-checked')).toBe('true')
  })

  it('受控：状态只跟随 modelValue', async () => {
    const wrapper = mount(Checkbox, { props: { modelValue: false } })
    await wrapper.trigger('click')
    expect(wrapper.attributes('aria-checked')).toBe('false')
    expect(wrapper.emitted('update:modelValue')).toEqual([[true]])

    await wrapper.setProps({ modelValue: true })
    expect(wrapper.attributes('aria-checked')).toBe('true')
  })

  it('部分选中：aria-checked=mixed，点击后变为勾选', async () => {
    const wrapper = mount(Checkbox, { props: { defaultChecked: 'indeterminate' } })
    expect(wrapper.attributes('aria-checked')).toBe('mixed')
    expect(wrapper.attributes('data-state')).toBe('indeterminate')

    await wrapper.trigger('click')
    expect(wrapper.attributes('aria-checked')).toBe('true')
    expect(wrapper.emitted('update:modelValue')).toEqual([[true]])
  })

  it('enter 被拦下，不会切换', async () => {
    const wrapper = mount(Checkbox)
    const event = keydown(wrapper.element, 'Enter')
    await nextTick()
    expect(event.defaultPrevented).toBe(true)
    expect(wrapper.attributes('aria-checked')).toBe('false')
  })

  it('非 button 标签：补上 tabindex，Space 切换并阻止滚动', async () => {
    const wrapper = mount(Checkbox, { props: { as: 'span' } })
    expect(wrapper.attributes('tabindex')).toBe('0')
    expect(wrapper.attributes('type')).toBeUndefined()

    const event = keydown(wrapper.element, ' ')
    await nextTick()
    expect(event.defaultPrevented).toBe(true)
    expect(wrapper.attributes('aria-checked')).toBe('true')
  })

  it('禁用：button 用 disabled，其他标签用 aria-disabled 并退出 Tab 序列', async () => {
    const button = mount(Checkbox, { props: { disabled: true } })
    expect(button.attributes('disabled')).toBeDefined()
    expect(button.attributes('data-disabled')).toBe('')

    const span = mount(Checkbox, { props: { as: 'span', disabled: true } })
    expect(span.attributes('aria-disabled')).toBe('true')
    expect(span.attributes('tabindex')).toBeUndefined()
    await span.trigger('click')
    keydown(span.element, ' ')
    await nextTick()
    expect(span.attributes('aria-checked')).toBe('false')
    expect(span.emitted('update:modelValue')).toBeUndefined()
  })

  it('用户属性与 class 被合并', () => {
    const wrapper = mount(Checkbox, { attrs: { 'class': 'box', 'aria-label': '同意' } })
    expect(wrapper.classes()).toContain('box')
    expect(wrapper.attributes('aria-label')).toBe('同意')
  })

  it('写了 name 时渲染隐藏的原生 input 并同步状态', async () => {
    const wrapper = mount(() => h('form', [h(Checkbox, { name: 'agree', value: 'yes', required: true })]), { attachTo: document.body })
    const input = wrapper.find('input[data-unsc-checkbox-input]')
    const el = input.element as HTMLInputElement
    expect(el.type).toBe('checkbox')
    expect(el.name).toBe('agree')
    expect(el.value).toBe('yes')
    expect(el.required).toBe(true)
    expect(el.checked).toBe(false)
    expect(input.attributes('aria-hidden')).toBe('true')
    expect(input.attributes('tabindex')).toBe('-1')

    await wrapper.find('[data-unsc-checkbox]').trigger('click')
    expect(el.checked).toBe(true)
    expect(new FormData(wrapper.element as HTMLFormElement).get('agree')).toBe('yes')
  })

  it('表单重置时回到初始状态', async () => {
    const wrapper = mount(() => h('form', [h(Checkbox, { name: 'agree' })]), { attachTo: document.body })
    const box = wrapper.find('[data-unsc-checkbox]')
    await box.trigger('click')
    expect(box.attributes('aria-checked')).toBe('true')

    ;(wrapper.element as HTMLFormElement).reset()
    await nextTick()
    expect(box.attributes('aria-checked')).toBe('false')
  })
})

describe('checkboxIndicator', () => {
  it('只在勾选或部分选中时渲染，并对辅助技术隐藏', async () => {
    const wrapper = mount(() => h(Checkbox, null, () => h(CheckboxIndicator, null, () => '✓')))
    expect(wrapper.find('[data-unsc-checkbox-indicator]').exists()).toBe(false)

    await wrapper.find('[data-unsc-checkbox]').trigger('click')
    const indicator = wrapper.find('[data-unsc-checkbox-indicator]')
    expect(indicator.exists()).toBe(true)
    expect(indicator.attributes('aria-hidden')).toBe('true')
    expect(indicator.attributes('data-state')).toBe('checked')
    expect(indicator.text()).toBe('✓')
  })

  it('插槽参数区分部分选中，forceMount 时始终渲染', () => {
    const mixed = mount(() => h(Checkbox, { defaultChecked: 'indeterminate' }, () =>
      h(CheckboxIndicator, null, { default: ({ indeterminate }: { indeterminate: boolean }) => (indeterminate ? '−' : '✓') })))
    expect(mixed.find('[data-unsc-checkbox-indicator]').text()).toBe('−')

    const forced = mount(() => h(Checkbox, null, () => h(CheckboxIndicator, { forceMount: true })))
    expect(forced.find('[data-unsc-checkbox-indicator]').attributes('data-state')).toBe('unchecked')
  })
})

describe('checkboxGroup', () => {
  function mountGroup(props: Record<string, unknown> = {}) {
    const value = ref<CheckboxValue[]>(['a'])
    const wrapper = mount(() => h(CheckboxGroup, {
      'modelValue': value.value,
      'onUpdate:modelValue': (next: CheckboxValue[]) => { value.value = next },
      'aria-label': '选项',
      ...props,
    }, () => [
      h(Checkbox, { value: 'a' }),
      h(Checkbox, { value: 'b' }),
      h(Checkbox, { value: 'c', disabled: true }),
    ]))
    const boxes = () => wrapper.findAll('[data-unsc-checkbox]')
    return { wrapper, value, boxes }
  }

  it('渲染 role=group，并按 value 显示选中状态', () => {
    const { wrapper, boxes } = mountGroup()
    const group = wrapper.find('[data-unsc-checkbox-group]')
    expect(group.attributes('role')).toBe('group')
    expect(group.attributes('aria-label')).toBe('选项')
    expect(boxes().map(b => b.attributes('aria-checked'))).toEqual(['true', 'false', 'false'])
  })

  it('点击切换选中数组，禁用项不响应', async () => {
    const { value, boxes } = mountGroup()
    await boxes()[1].trigger('click')
    expect(value.value).toEqual(['a', 'b'])
    expect(boxes()[1].attributes('aria-checked')).toBe('true')

    await boxes()[0].trigger('click')
    expect(value.value).toEqual(['b'])

    await boxes()[2].trigger('click')
    expect(value.value).toEqual(['b'])
  })

  it('禁用整组', async () => {
    const { wrapper, value, boxes } = mountGroup({ disabled: true })
    expect(wrapper.find('[data-unsc-checkbox-group]').attributes('aria-disabled')).toBe('true')
    for (const box of boxes())
      expect(box.attributes('disabled')).toBeDefined()
    await boxes()[1].trigger('click')
    expect(value.value).toEqual(['a'])
  })

  it('非受控：defaultValue 决定初始值', async () => {
    const wrapper = mount(CheckboxGroup, {
      props: { defaultValue: ['x'] },
      slots: { default: () => [h(Checkbox, { value: 'x' }), h(Checkbox, { value: 'y' })] },
    })
    const boxes = wrapper.findAll('[data-unsc-checkbox]')
    expect(boxes[0].attributes('aria-checked')).toBe('true')
    await boxes[1].trigger('click')
    expect(wrapper.emitted('update:modelValue')).toEqual([[['x', 'y']]])
    expect(boxes[1].attributes('aria-checked')).toBe('true')
  })

  it('分组的 name 用于组内所有复选框的表单提交', async () => {
    const wrapper = mount(() => h('form', [h(CheckboxGroup, { name: 'channels', defaultValue: ['email'] }, () => [
      h(Checkbox, { value: 'email' }),
      h(Checkbox, { value: 'sms' }),
    ])]))
    const inputs = wrapper.findAll('input[data-unsc-checkbox-input]')
    expect(inputs).toHaveLength(2)
    for (const input of inputs)
      expect((input.element as HTMLInputElement).name).toBe('channels')

    await wrapper.findAll('[data-unsc-checkbox]')[1].trigger('click')
    expect(new FormData(wrapper.element as HTMLFormElement).getAll('channels')).toEqual(['email', 'sms'])
  })
})
