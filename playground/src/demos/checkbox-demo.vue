<script setup lang="ts">
import type { CheckboxCheckedState, CheckboxValue } from '@unsc/components'
import { Checkbox, CheckboxGroup, CheckboxIndicator } from '@unsc/components'
import { computed, ref } from 'vue'

// 1. 基础用法：受控，勾选状态就是外面这个 ref。
const agreed = ref<CheckboxCheckedState>(false)

// 2. 分组 + 全选：全选框不放进分组，根据选中数量算出 true / false / 'indeterminate'。
const fruits = [
  { value: 'apple', label: '苹果' },
  { value: 'banana', label: '香蕉' },
  { value: 'cherry', label: '樱桃' },
]
const picked = ref<CheckboxValue[]>(['banana'])
const allState = computed<CheckboxCheckedState>(() => {
  if (picked.value.length === 0)
    return false
  if (picked.value.length === fruits.length)
    return true
  return 'indeterminate'
})
function onAllChange(checked: boolean) {
  // 部分选中时点击会得到 true（组件约定），即「把剩下的也选上」。
  picked.value = checked ? fruits.map(f => f.value) : []
}

// 3. 表单：name 让隐藏的原生 input 参与提交 / required 校验 / reset。
const submitted = ref('')
function onSubmit(event: Event) {
  const data = new FormData(event.target as HTMLFormElement)
  submitted.value = JSON.stringify({
    terms: data.get('terms'),
    channels: data.getAll('channels'),
  })
}
</script>

<template>
  <div class="demo-stack">
    <!-- 1. 基础 -->
    <section class="card">
      <h3 class="card__title">
        基础用法
      </h3>
      <p class="card__hint">
        用 <code>&lt;label&gt;</code> 包住即可关联文字，点文字也能切换。只有 <kbd>Space</kbd> 切换，<kbd>Enter</kbd> 不会。
      </p>

      <label class="row">
        <Checkbox v-model="agreed" class="box">
          <CheckboxIndicator class="box__mark">✓</CheckboxIndicator>
        </Checkbox>
        我已阅读并同意用户协议
      </label>

      <label class="row">
        <Checkbox disabled default-checked class="box">
          <CheckboxIndicator class="box__mark">✓</CheckboxIndicator>
        </Checkbox>
        禁用（不可点击、不可聚焦）
      </label>

      <p class="card__state">
        agreed：<code>{{ agreed }}</code>
      </p>
    </section>

    <!-- 2. 分组 + 全选 -->
    <section class="card">
      <h3 class="card__title">
        分组与全选
      </h3>
      <p class="card__hint">
        全选框是独立的 <code>Checkbox</code>，状态由选中数量算出；只选一部分时显示为「部分选中」，
        再点一下会全部选上。
      </p>

      <label class="row">
        <Checkbox :model-value="allState" class="box" @update:model-value="onAllChange">
          <CheckboxIndicator v-slot="{ indeterminate }" class="box__mark">
            {{ indeterminate ? '−' : '✓' }}
          </CheckboxIndicator>
        </Checkbox>
        全选
      </label>

      <CheckboxGroup v-model="picked" aria-label="水果" class="group">
        <label v-for="fruit in fruits" :key="fruit.value" class="row">
          <Checkbox :value="fruit.value" class="box">
            <CheckboxIndicator class="box__mark">✓</CheckboxIndicator>
          </Checkbox>
          {{ fruit.label }}
        </label>
      </CheckboxGroup>

      <p class="card__state">
        picked：<code>{{ picked }}</code>
      </p>
    </section>

    <!-- 3. 表单 -->
    <section class="card">
      <h3 class="card__title">
        表单提交
      </h3>
      <p class="card__hint">
        写了 <code>name</code> 会渲染隐藏的原生 input：不勾「条款」直接提交会被浏览器拦下并提示；
        点「重置」回到初始状态。
      </p>

      <form class="form" @submit.prevent="onSubmit" @reset="submitted = ''">
        <label class="row">
          <Checkbox name="terms" value="accepted" required class="box">
            <CheckboxIndicator class="box__mark">✓</CheckboxIndicator>
          </Checkbox>
          接受服务条款（必填）
        </label>

        <CheckboxGroup name="channels" :default-value="['email']" aria-label="通知方式" class="group">
          <label class="row">
            <Checkbox value="email" class="box">
              <CheckboxIndicator class="box__mark">✓</CheckboxIndicator>
            </Checkbox>
            邮件
          </label>
          <label class="row">
            <Checkbox value="sms" class="box">
              <CheckboxIndicator class="box__mark">✓</CheckboxIndicator>
            </Checkbox>
            短信
          </label>
        </CheckboxGroup>

        <div class="card__state">
          <button type="submit" class="mini-btn">
            提交
          </button>
          <button type="reset" class="mini-btn">
            重置
          </button>
          <code v-if="submitted">{{ submitted }}</code>
        </div>
      </form>
    </section>
  </div>
</template>

<style lang="less" scoped>
.demo-stack {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  width: 100%;
  max-width: 44rem;
}

.card {
  border-radius: 0.75rem;
  background: #fff;
  padding: 1.25rem;
  box-shadow: 0 10px 20px rgb(0 0 0 / 8%);

  &__title {
    font-size: 1rem;
    font-weight: 600;
    color: #111827;
  }

  &__hint {
    margin: 0.375rem 0 0.875rem;
    font-size: 0.8125rem;
    line-height: 1.6;
    color: #6b7280;
  }

  &__state {
    margin: 0.875rem 0 0;
    display: flex;
    align-items: center;
    gap: 0.5rem;
    font-size: 0.8125rem;
    color: #6b7280;
  }
}

code {
  border-radius: 0.25rem;
  background: #f3f4f6;
  padding: 0.0625rem 0.25rem;
  font-size: 0.8125em;
  color: #1f2937;
}

kbd {
  border: 1px solid #d1d5db;
  border-bottom-width: 2px;
  border-radius: 0.25rem;
  background: #f9fafb;
  padding: 0 0.25rem;
  font-size: 0.75em;
}

.mini-btn {
  border: 1px solid #e5e7eb;
  border-radius: 0.25rem;
  background: #fff;
  padding: 0.125rem 0.5rem;
  font-size: 0.75rem;
  color: #374151;
  cursor: pointer;

  &:hover {
    background: #f9fafb;
  }
}

.row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.25rem 0;
  font-size: 0.875rem;
  color: #374151;
  cursor: pointer;
}

.group {
  padding-left: 1.5rem;
}

/* 组件本身不带样式，下面全部由 data-state / data-disabled 驱动。 */
.box {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  box-sizing: border-box;
  border: 1.5px solid #9ca3af;
  border-radius: 0.25rem;
  background: #fff;
  padding: 0;
  width: 1.125rem;
  height: 1.125rem;
  cursor: pointer;

  &[data-state='checked'],
  &[data-state='indeterminate'] {
    border-color: #2563eb;
    background: #2563eb;
  }

  &[data-disabled] {
    opacity: 0.45;
    cursor: not-allowed;
  }

  &:focus-visible {
    outline: 2px solid #3b82f6;
    outline-offset: 2px;
  }

  &__mark {
    font-size: 0.75rem;
    font-weight: 700;
    line-height: 1;
    color: #fff;
  }
}
</style>
