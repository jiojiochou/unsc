import type { UnscCheckbox, UnscCheckboxGroup } from '../index'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { defineUnscElements } from '../index'

beforeAll(() => defineUnscElements())
afterEach(() => {
  document.body.innerHTML = ''
})

const flush = () => new Promise(resolve => setTimeout(resolve))

function keydown(el: Element, key: string) {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
  el.dispatchEvent(event)
  return event
}

function mount(html: string) {
  document.body.innerHTML = html
  return document.querySelector('unsc-checkbox') as UnscCheckbox
}

describe('unsc-checkbox', () => {
  it('补上 role / tabindex / aria-checked', () => {
    const box = mount('<unsc-checkbox></unsc-checkbox>')
    expect(box.getAttribute('role')).toBe('checkbox')
    expect(box.getAttribute('tabindex')).toBe('0')
    expect(box.getAttribute('aria-checked')).toBe('false')
    expect(box.getAttribute('data-state')).toBe('unchecked')
    expect(box.value).toBe('on')
  })

  it('点击与 Space 切换并派发 change，Enter 不切换', () => {
    const box = mount('<unsc-checkbox value="x"></unsc-checkbox>')
    const onChange = vi.fn()
    box.addEventListener('change', onChange)

    box.click()
    expect(box.checked).toBe(true)
    expect(box.getAttribute('aria-checked')).toBe('true')
    expect(onChange.mock.calls[0][0].detail).toEqual({ checked: true, value: 'x' })

    expect(keydown(box, ' ').defaultPrevented).toBe(true)
    expect(box.checked).toBe(false)

    expect(keydown(box, 'Enter').defaultPrevented).toBe(true)
    expect(box.checked).toBe(false)
    expect(onChange).toHaveBeenCalledTimes(2)
  })

  it('checked / indeterminate 属性是初始值，部分选中点击后变为勾选', () => {
    expect(mount('<unsc-checkbox checked></unsc-checkbox>').checked).toBe(true)

    const box = mount('<unsc-checkbox indeterminate></unsc-checkbox>')
    expect(box.getAttribute('aria-checked')).toBe('mixed')
    expect(box.getAttribute('data-state')).toBe('indeterminate')
    box.click()
    expect(box.getAttribute('aria-checked')).toBe('true')

    box.indeterminate = true
    expect(box.indeterminate).toBe(true)
    box.indeterminate = false
    expect(box.checked).toBe(false)
  })

  it('禁用：退出 Tab 序列且不响应', () => {
    const box = mount('<unsc-checkbox disabled></unsc-checkbox>')
    expect(box.hasAttribute('tabindex')).toBe(false)
    expect(box.getAttribute('aria-disabled')).toBe('true')
    box.click()
    keydown(box, ' ')
    expect(box.checked).toBe(false)
  })

  it('包在 label 里：点击文字切换，并用 label 命名', () => {
    mount('<label><unsc-checkbox name="agree"></unsc-checkbox><span>同意</span></label>')
    const box = document.querySelector('unsc-checkbox') as UnscCheckbox
    const label = document.querySelector('label')!
    expect(box.getAttribute('aria-labelledby')).toBe(label.id)

    document.querySelector('span')!.click()
    expect(box.checked).toBe(true)
    // 点击复选框自身只切换一次，不会经由 label 转发给隐藏 input 再切换。
    box.click()
    expect(box.checked).toBe(false)
  })

  it('写了 name 时渲染隐藏 input 参与表单提交，重置回到初始状态', async () => {
    document.body.innerHTML = '<form><unsc-checkbox name="agree" value="yes" required></unsc-checkbox></form>'
    const form = document.querySelector('form')!
    const box = document.querySelector('unsc-checkbox') as UnscCheckbox
    const input = box.querySelector('input[data-unsc-checkbox-input]') as HTMLInputElement
    expect(input.name).toBe('agree')
    expect(input.required).toBe(true)
    expect(input.tabIndex).toBe(-1)
    expect(input.getAttribute('aria-hidden')).toBe('true')

    box.click()
    expect(new FormData(form).get('agree')).toBe('yes')

    form.reset()
    await flush()
    expect(box.checked).toBe(false)
    expect(input.checked).toBe(false)
  })

  it('indicator 只在勾选或部分选中时显示，force-mount 时保留', () => {
    const box = mount(`<unsc-checkbox>
      <unsc-checkbox-indicator>✓</unsc-checkbox-indicator>
      <unsc-checkbox-indicator force-mount></unsc-checkbox-indicator>
    </unsc-checkbox>`)
    const [plain, forced] = Array.from(box.querySelectorAll('unsc-checkbox-indicator'))
    expect(plain.hasAttribute('hidden')).toBe(true)
    expect(plain.getAttribute('aria-hidden')).toBe('true')
    expect(forced.hasAttribute('hidden')).toBe(false)
    expect(forced.getAttribute('data-state')).toBe('unchecked')

    box.click()
    expect(plain.hasAttribute('hidden')).toBe(false)
    expect(plain.getAttribute('data-state')).toBe('checked')
  })
})

describe('unsc-checkbox-group', () => {
  function mountGroup(attrs = '') {
    document.body.innerHTML = `<form>
      <unsc-checkbox-group name="channels" aria-label="通知方式" ${attrs}>
        <unsc-checkbox value="email" checked></unsc-checkbox>
        <unsc-checkbox value="sms"></unsc-checkbox>
        <unsc-checkbox value="push"></unsc-checkbox>
      </unsc-checkbox-group>
    </form>`
    const group = document.querySelector('unsc-checkbox-group') as UnscCheckboxGroup
    return { group, boxes: group.checkboxes, form: document.querySelector('form')! }
  }

  it('role=group，value 读写，name 共享给组内复选框', () => {
    const { group, boxes, form } = mountGroup()
    expect(group.getAttribute('role')).toBe('group')
    expect(group.value).toEqual(['email'])

    boxes[2].click()
    expect(group.value).toEqual(['email', 'push'])
    expect(new FormData(form).getAll('channels')).toEqual(['email', 'push'])

    group.value = ['sms']
    expect(boxes.map(box => box.checked)).toEqual([false, true, false])
  })

  it('组内 change 冒泡到分组', () => {
    const { group, boxes } = mountGroup()
    const onChange = vi.fn()
    group.addEventListener('change', onChange)
    boxes[1].click()
    expect(onChange).toHaveBeenCalledOnce()
  })

  it('禁用整组，并随属性更新', () => {
    const { group, boxes } = mountGroup('disabled')
    expect(group.getAttribute('aria-disabled')).toBe('true')
    boxes[1].click()
    expect(boxes[1].checked).toBe(false)
    expect(boxes[1].hasAttribute('tabindex')).toBe(false)

    group.disabled = false
    expect(boxes[1].getAttribute('tabindex')).toBe('0')
    boxes[1].click()
    expect(boxes[1].checked).toBe(true)
  })
})
