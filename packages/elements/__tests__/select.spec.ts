import type { UnosSelect, UnosSelectOption } from '../index'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { defineUnosElements } from '../index'

beforeAll(() => defineUnosElements())
afterEach(() => {
  document.body.innerHTML = ''
})

const flush = () => new Promise(resolve => setTimeout(resolve))

function mount(attrs = '', items?: string) {
  document.body.innerHTML = `
    <button id="outside">outside</button>
    <unos-select placeholder="选择城市" ${attrs}>
      <unos-select-label>城市</unos-select-label>
      <unos-select-trigger><unos-select-value></unos-select-value></unos-select-trigger>
      <unos-select-options>
        ${items ?? `
        <unos-select-option value="bj">Beijing</unos-select-option>
        <unos-select-option value="sh">Shanghai</unos-select-option>
        <unos-select-option value="sz" disabled>Shenzhen</unos-select-option>
        <unos-select-option value="gz">Guangzhou</unos-select-option>`}
      </unos-select-options>
    </unos-select>`
  const root = document.querySelector('unos-select') as UnosSelect
  const trigger = document.querySelector('unos-select-trigger') as HTMLElement
  const display = document.querySelector('unos-select-value') as HTMLElement
  const listbox = document.querySelector('unos-select-options') as HTMLElement
  const options = Array.from(document.querySelectorAll('unos-select-option')) as UnosSelectOption[]
  return { root, trigger, display, listbox, options }
}

function key(el: Element, k: string, init: KeyboardEventInit = {}) {
  const event = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init })
  el.dispatchEvent(event)
  return event
}

describe('unos-select', () => {
  it('渲染 ARIA 结构，收起时浮层 hidden', () => {
    const { trigger, listbox, options, display } = mount()
    const label = document.querySelector('unos-select-label')!
    expect(trigger.getAttribute('role')).toBe('combobox')
    expect(trigger.getAttribute('aria-expanded')).toBe('false')
    expect(trigger.getAttribute('aria-controls')).toBe(listbox.id)
    expect(trigger.getAttribute('aria-labelledby')).toBe(label.id)
    expect(listbox.getAttribute('role')).toBe('listbox')
    expect(listbox.hasAttribute('hidden')).toBe(true)
    expect(options[0].getAttribute('role')).toBe('option')
    expect(options[2].getAttribute('aria-disabled')).toBe('true')
    expect(display.textContent).toBe('选择城市')
    expect(display.hasAttribute('data-placeholder')).toBe(true)
  })

  it('点击触发器展开，点击选项选中并收起', () => {
    const { root, trigger, listbox, options, display } = mount()
    const onChange = vi.fn()
    root.addEventListener('change', onChange)

    trigger.click()
    expect(root.open).toBe(true)
    expect(listbox.hasAttribute('hidden')).toBe(false)
    expect(trigger.getAttribute('aria-expanded')).toBe('true')

    options[1].click()
    expect(root.value).toBe('sh')
    expect(display.textContent).toBe('Shanghai')
    expect(options[1].getAttribute('aria-selected')).toBe('true')
    expect(options[1].dataset.state).toBe('selected')
    expect(root.open).toBe(false)
    expect(onChange.mock.calls[0][0].detail).toEqual({ value: 'sh' })
  })

  it('value 属性作为初始值', () => {
    const { root, display } = mount('value="gz"')
    expect(root.value).toBe('gz')
    expect(display.textContent).toBe('Guangzhou')
  })

  it('点击禁用选项无效', () => {
    const { root, trigger, options } = mount()
    trigger.click()
    options[2].click()
    expect(root.value).toBe(null)
    expect(root.open).toBe(true)
  })

  it('键盘：↓ 展开并高亮，方向键跳过禁用项，Enter 选中', () => {
    const { root, trigger, options } = mount()
    key(trigger, 'ArrowDown')
    expect(root.open).toBe(true)
    expect(trigger.getAttribute('aria-activedescendant')).toBe(options[0].id)
    expect(options[0].hasAttribute('data-active')).toBe(true)

    key(trigger, 'ArrowDown')
    key(trigger, 'ArrowDown')
    expect(trigger.getAttribute('aria-activedescendant')).toBe(options[3].id)

    key(trigger, 'Enter')
    expect(root.value).toBe('gz')
    expect(root.open).toBe(false)
    expect(trigger.hasAttribute('aria-activedescendant')).toBe(false)
  })

  it('展开时高亮落在已选中项上，不额外移动', () => {
    const { trigger, options } = mount('value="sh"')
    key(trigger, 'ArrowDown')
    expect(trigger.getAttribute('aria-activedescendant')).toBe(options[1].id)
  })

  it('没有选中值时 ↑ 展开落在最后一项，Home / End 跳到首尾', () => {
    const { trigger, options } = mount()
    key(trigger, 'ArrowUp')
    expect(trigger.getAttribute('aria-activedescendant')).toBe(options[3].id)
    key(trigger, 'Home')
    expect(trigger.getAttribute('aria-activedescendant')).toBe(options[0].id)
    key(trigger, 'End')
    expect(trigger.getAttribute('aria-activedescendant')).toBe(options[3].id)
  })

  it('escape 收起并阻止冒泡', () => {
    const { root, trigger } = mount()
    trigger.click()
    const onDocKeydown = vi.fn()
    document.addEventListener('keydown', onDocKeydown)
    const event = key(trigger, 'Escape')
    document.removeEventListener('keydown', onDocKeydown)
    expect(root.open).toBe(false)
    expect(event.defaultPrevented).toBe(true)
    expect(onDocKeydown).not.toHaveBeenCalled()
  })

  it('tab 收起但不阻止默认行为', () => {
    const { root, trigger } = mount()
    trigger.click()
    const event = key(trigger, 'Tab')
    expect(root.open).toBe(false)
    expect(event.defaultPrevented).toBe(false)
  })

  it('点击外部收起', () => {
    const { root, trigger } = mount()
    trigger.click()
    document.querySelector('#outside')!.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    expect(root.open).toBe(false)
  })

  it('openchange 可被取消', () => {
    const { root, trigger } = mount()
    root.addEventListener('openchange', e => e.preventDefault())
    trigger.click()
    expect(root.open).toBe(false)
  })

  it('首字母跳转：累积查询与同字母循环', () => {
    const { trigger, options } = mount()
    key(trigger, 's')
    expect(trigger.getAttribute('aria-activedescendant')).toBe(options[1].id)
    key(trigger, 'h')
    expect(trigger.getAttribute('aria-activedescendant')).toBe(options[1].id)
  })

  it('首字母连按同一字母在候选项之间循环', () => {
    const { trigger, options } = mount('', `
      <unos-select-option value="1">Banana</unos-select-option>
      <unos-select-option value="2">Berry</unos-select-option>
      <unos-select-option value="3">Cherry</unos-select-option>`)
    key(trigger, 'b')
    expect(trigger.getAttribute('aria-activedescendant')).toBe(options[0].id)
    key(trigger, 'b')
    expect(trigger.getAttribute('aria-activedescendant')).toBe(options[1].id)
    key(trigger, 'b')
    expect(trigger.getAttribute('aria-activedescendant')).toBe(options[0].id)
  })

  it('多选：切换选中且默认不收起', () => {
    const { root, trigger, options, display, listbox } = mount('multiple')
    expect(listbox.getAttribute('aria-multiselectable')).toBe('true')
    trigger.click()
    options[0].click()
    options[1].click()
    expect(root.value).toEqual(['bj', 'sh'])
    expect(root.getAttribute('value')).toBe('bj,sh')
    expect(display.textContent).toBe('Beijing, Shanghai')
    expect(root.open).toBe(true)
    options[0].click()
    expect(root.value).toEqual(['sh'])
  })

  it('多选的 value 属性在 multiple 之前也能正确解析', () => {
    const { root } = mount('value="bj,gz" multiple')
    expect(root.value).toEqual(['bj', 'gz'])
  })

  it('formatValue 自定义回显', () => {
    const { root, display } = mount('multiple value="bj,sh"')
    root.formatValue = labels => `已选 ${labels.length} 项`
    expect(display.textContent).toBe('已选 2 项')
  })

  it('禁用时不响应且收起', () => {
    const { root, trigger } = mount()
    trigger.click()
    root.disabled = true
    expect(root.open).toBe(false)
    expect(trigger.getAttribute('aria-disabled')).toBe('true')
    trigger.click()
    expect(root.open).toBe(false)
  })

  it('选项文字变化后回显同步；选项移除后回退显示值本身', async () => {
    const { display, options } = mount('value="bj"')
    options[0].textContent = '北京'
    await flush()
    expect(display.textContent).toBe('北京')
    options[0].remove()
    await flush()
    expect(display.textContent).toBe('bj')
  })

  it('分组连接 aria-labelledby', () => {
    mount('', `
      <unos-select-group>
        <unos-select-group-label>华北</unos-select-group-label>
        <unos-select-option value="bj">Beijing</unos-select-option>
      </unos-select-group>`)
    const group = document.querySelector('unos-select-group')!
    const title = document.querySelector('unos-select-group-label')!
    expect(group.getAttribute('role')).toBe('group')
    expect(group.getAttribute('aria-labelledby')).toBe(title.id)
  })
})
