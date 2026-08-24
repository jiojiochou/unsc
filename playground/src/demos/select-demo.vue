<script setup lang="ts">
import type { SelectOptionValue } from '@unos/components'
import {
  Select,
  SelectGroup,
  SelectGroupLabel,
  SelectLabel,
  SelectOption,
  SelectOptions,
  SelectTrigger,
  SelectValue,
} from '@unos/components'
import { computed, ref } from 'vue'

// 1. 基础用法：受控单选
const city = ref<SelectOptionValue>('sh')

// 2. 多选：选中值是数组，默认不收起浮层
const cities = ref<SelectOptionValue[]>(['bj', 'gz'])

// 3. 分组 + 自定义回显
const framework = ref<SelectOptionValue>()

// 4. 展开状态也受控，顺便演示禁用
const open = ref(false)
const disabled = ref(false)

// 5. 动态选项：异步加载时，值往往先于选项存在
const loaded = ref(false)
const user = ref<SelectOptionValue>('u2')
const users = computed(() => (loaded.value
  ? [
      { id: 'u1', name: '张伟' },
      { id: 'u2', name: '李娜' },
      { id: 'u3', name: '王芳' },
    ]
  : []))
</script>

<template>
  <div class="demo-stack">
    <!-- 1. 基础用法 -->
    <section class="card">
      <h3 class="card__title">
        基础用法
      </h3>
      <p class="card__hint">
        点开后用 ↑ ↓ 移动高亮，<kbd>Enter</kbd> 选中，<kbd>Esc</kbd> 关闭。
        焦点始终留在触发器上 —— 高亮项靠 <code>aria-activedescendant</code> 播报，
        所以 <kbd>Tab</kbd> 的行为和原生 <code>&lt;select&gt;</code> 一样。
        直接敲「广」或「g」还能首字母跳转。
      </p>

      <Select v-model="city" placeholder="选择城市" class="select">
        <SelectLabel class="select__label">
          城市
        </SelectLabel>

        <SelectTrigger class="select__trigger">
          <SelectValue />
          <span class="select__arrow" aria-hidden="true">▾</span>
        </SelectTrigger>

        <SelectOptions class="select__options">
          <SelectOption value="bj" class="select__option">
            北京
          </SelectOption>
          <SelectOption value="sh" class="select__option">
            上海
          </SelectOption>
          <SelectOption value="gz" class="select__option">
            广州
          </SelectOption>
          <!-- 禁用的选项：方向键和首字母跳转都会跳过，但读屏能读到它的存在 -->
          <SelectOption value="sz" disabled class="select__option">
            深圳（暂不支持）
          </SelectOption>
        </SelectOptions>
      </Select>

      <p class="card__state">
        v-model 当前值：<code>{{ city }}</code>
        <button class="mini-btn" @click="city = 'gz'">
          从外部切到「广州」
        </button>
      </p>
    </section>

    <!-- 2. 多选 -->
    <section class="card">
      <h3 class="card__title">
        多选
      </h3>
      <p class="card__hint">
        <code>multiple</code>：点击在选中 / 取消之间切换，选中值变成数组。
        此时默认不收起浮层 —— 连着选好几项时，每选一次就关掉反而碍事。
        注意「高亮」和「选中」是两套样式：鼠标划过的是浅蓝底，已选中的是加粗 + 勾。
      </p>

      <Select v-model="cities" multiple placeholder="选择城市" class="select">
        <SelectTrigger class="select__trigger" aria-label="城市（可多选）">
          <!-- 插槽自定义回显：多选时连成一串太长，改成计数 -->
          <SelectValue v-slot="{ labels, placeholder }">
            {{ labels.length ? `已选 ${labels.length} 项：${labels.join('、')}` : placeholder }}
          </SelectValue>
          <span class="select__arrow" aria-hidden="true">▾</span>
        </SelectTrigger>

        <SelectOptions class="select__options">
          <SelectOption
            v-for="item in [
              { value: 'bj', label: '北京' },
              { value: 'sh', label: '上海' },
              { value: 'gz', label: '广州' },
              { value: 'cd', label: '成都' },
              { value: 'hz', label: '杭州' },
            ]"
            :key="item.value"
            v-slot="{ selected }"
            :value="item.value"
            class="select__option"
          >
            <span>{{ item.label }}</span>
            <span v-if="selected" class="select__check" aria-hidden="true">✓</span>
          </SelectOption>
        </SelectOptions>
      </Select>

      <p class="card__state">
        v-model 当前值：<code>{{ cities }}</code>
      </p>
    </section>

    <!-- 3. 分组 -->
    <section class="card">
      <h3 class="card__title">
        分组
      </h3>
      <p class="card__hint">
        <code>SelectGroup</code> + <code>SelectGroupLabel</code>：读屏软件进入分组时会播报组名。
        分组标题本身不是选项，方向键会跳过它。
      </p>

      <Select v-model="framework" placeholder="选择框架" class="select">
        <SelectTrigger class="select__trigger" aria-label="前端框架">
          <SelectValue />
          <span class="select__arrow" aria-hidden="true">▾</span>
        </SelectTrigger>

        <SelectOptions class="select__options">
          <SelectGroup>
            <SelectGroupLabel class="select__group-label">
              渐进式
            </SelectGroupLabel>
            <SelectOption value="vue" class="select__option">
              Vue
            </SelectOption>
            <SelectOption value="svelte" class="select__option">
              Svelte
            </SelectOption>
          </SelectGroup>

          <SelectGroup>
            <SelectGroupLabel class="select__group-label">
              全家桶
            </SelectGroupLabel>
            <SelectOption value="react" class="select__option">
              React
            </SelectOption>
            <SelectOption value="angular" class="select__option">
              Angular
            </SelectOption>
          </SelectGroup>
        </SelectOptions>
      </Select>
    </section>

    <!-- 4. 展开受控 + 禁用 -->
    <section class="card">
      <h3 class="card__title">
        展开受控与禁用
      </h3>
      <p class="card__hint">
        选中状态和展开状态各自独立受控。下面用 <code>v-model:open</code> 把浮层的开关拿到外面，
        可以从按钮控制。禁用后不可展开 —— 已经展开着被禁用的话会自动收起。
      </p>

      <Select
        v-model:open="open"
        :disabled="disabled"
        default-value="light"
        class="select"
      >
        <SelectTrigger class="select__trigger" aria-label="主题">
          <SelectValue />
          <span class="select__arrow" aria-hidden="true">▾</span>
        </SelectTrigger>

        <SelectOptions class="select__options">
          <SelectOption value="light" class="select__option">
            浅色
          </SelectOption>
          <SelectOption value="dark" class="select__option">
            深色
          </SelectOption>
          <SelectOption value="system" class="select__option">
            跟随系统
          </SelectOption>
        </SelectOptions>
      </Select>

      <p class="card__state">
        展开状态：<code>{{ open }}</code>
        <button class="mini-btn" @click="open = !open">
          从外部{{ open ? '收起' : '展开' }}
        </button>
        <button class="mini-btn" @click="disabled = !disabled">
          {{ disabled ? '解除禁用' : '禁用' }}
        </button>
      </p>
    </section>

    <!-- 5. 动态选项 -->
    <section class="card">
      <h3 class="card__title">
        异步选项
      </h3>
      <p class="card__hint">
        选项还没加载时，<code>v-model</code> 里已经有值了 —— 这在编辑表单里很常见。
        此时 <code>SelectValue</code> 回退到显示值本身（<code>u2</code>），
        选项到位后自动换成对应的名字。选中值不会因为选项不存在就被清空。
      </p>

      <Select v-model="user" placeholder="选择成员" class="select">
        <SelectTrigger class="select__trigger" aria-label="成员">
          <SelectValue />
          <span class="select__arrow" aria-hidden="true">▾</span>
        </SelectTrigger>

        <SelectOptions class="select__options">
          <SelectOption
            v-for="item in users"
            :key="item.id"
            :value="item.id"
            class="select__option"
          >
            {{ item.name }}
          </SelectOption>
          <p v-if="!users.length" class="select__empty">
            选项加载中……
          </p>
        </SelectOptions>
      </Select>

      <p class="card__state">
        v-model 当前值：<code>{{ user }}</code>
        <button class="mini-btn" @click="loaded = !loaded">
          {{ loaded ? '清空选项' : '加载选项' }}
        </button>
      </p>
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
    flex-wrap: wrap;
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

/*
  组件本身不带任何样式，下面全部由 data-state / data-active 驱动。
  这些子组件的根节点是本组件模板的一部分，所以 scoped 样式能作用到它们上。
*/
.select {
  // 组件不负责定位，浮层就是个普通元素 —— 这里用最省事的绝对定位
  position: relative;
  width: 18rem;

  &__label {
    display: block;
    margin-bottom: 0.25rem;
    font-size: 0.8125rem;
    color: #374151;
  }

  &__trigger {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    box-sizing: border-box;
    border: 1px solid #d1d5db;
    border-radius: 0.375rem;
    background: #fff;
    padding: 0.5rem 0.75rem;
    width: 100%;
    font: inherit;
    font-size: 0.875rem;
    text-align: left;
    color: #111827;
    cursor: pointer;

    // 未选中时把占位文字调淡
    &[data-placeholder] {
      color: #9ca3af;
    }

    &[data-state='open'] {
      border-color: #2563eb;
    }

    // 禁用用 aria-disabled 表达，元素仍然可以聚焦
    &[data-disabled] {
      background: #f9fafb;
      color: #9ca3af;
      cursor: not-allowed;
    }

    &:focus-visible {
      outline: 2px solid #3b82f6;
      outline-offset: 2px;
    }
  }

  &__arrow {
    flex: none;
    font-size: 0.75rem;
    color: #6b7280;
    transition: transform 150ms;

    .select__trigger[data-state='open'] & {
      transform: rotate(180deg);
    }
  }

  &__options {
    position: absolute;
    top: calc(100% + 0.25rem);
    left: 0;
    z-index: 10;
    box-sizing: border-box;
    border: 1px solid #e5e7eb;
    border-radius: 0.375rem;
    background: #fff;
    padding: 0.25rem;
    width: 100%;
    max-height: 14rem;
    overflow-y: auto;
    box-shadow: 0 10px 15px rgb(0 0 0 / 10%);
  }

  &__option {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    border-radius: 0.25rem;
    padding: 0.375rem 0.5rem;
    font-size: 0.875rem;
    color: #374151;
    cursor: pointer;

    // 高亮（键盘走到 / 鼠标划过）
    &[data-active] {
      background: #eff6ff;
      color: #1e3a8a;
    }

    // 选中（当前的值）—— 和高亮是两件独立的事
    &[data-state='selected'] {
      font-weight: 600;
      color: #111827;
    }

    &[data-disabled] {
      color: #d1d5db;
      cursor: not-allowed;

      &[data-active] {
        background: none;
      }
    }
  }

  &__check {
    flex: none;
    color: #2563eb;
  }

  &__group-label {
    padding: 0.375rem 0.5rem 0.25rem;
    font-size: 0.75rem;
    font-weight: 600;
    color: #9ca3af;
  }

  &__empty {
    margin: 0;
    padding: 0.5rem;
    font-size: 0.8125rem;
    color: #9ca3af;
  }
}
</style>
