<script setup lang="ts">
import type { TabValue } from '@unsc/components'
import { Tab, TabList, TabPanel, TabPanels, Tabs } from '@unsc/components'
import { computed, ref } from 'vue'

// 1. 受控用法：选中项就是外面这个 ref，可以随时从外部改。
const account = ref<TabValue>('profile')

// 3. 手动激活：面板内容要请求接口时用，避免方向键路过的标签也触发加载。
//    初始选中项由根组件在挂载时自动选中，那次 change 早于这里的监听器，
//    所以先把它记进去，计数才和页面上看到的一致。
const loaded = ref<Record<string, boolean>>({ overview: true })
const loadCount = computed(() => Object.keys(loaded.value).length)
function onManualChange(value: TabValue) {
  loaded.value = { ...loaded.value, [String(value)]: true }
}

// 5. 动态标签：验证中途增删后，键盘导航仍按文档顺序走，
//    删掉当前选中项会自动回退。
let nextId = 4
const files = ref([
  { id: 'f1', name: 'index.ts' },
  { id: 'f2', name: 'utils.ts' },
  { id: 'f3', name: 'types.ts' },
])
const activeFile = ref<TabValue>('f1')

function addFile() {
  files.value = [...files.value, { id: `f${nextId}`, name: `module-${nextId}.ts` }]
  nextId++
}

function closeFile(id: string) {
  files.value = files.value.filter(file => file.id !== id)
}
</script>

<template>
  <div class="demo-stack">
    <!-- 1. 基础用法：受控 + 横向 + 自动激活 -->
    <section class="card">
      <h3 class="card__title">
        基础用法
      </h3>
      <p class="card__hint">
        点一下标签，然后用 ← → 方向键切换，<kbd>Home</kbd> / <kbd>End</kbd> 跳到首尾。
        整组标签在 Tab 序列里只占一个位置 —— 按 Tab 会直接跳到面板，而不是逐个标签走过去。
      </p>

      <Tabs v-model="account" class="tabs">
        <TabList aria-label="账户设置" class="tabs__list">
          <Tab value="profile" class="tabs__tab">
            个人资料
          </Tab>
          <Tab value="password" class="tabs__tab">
            密码
          </Tab>
          <!-- 禁用的标签：方向键会跳过，但仍可聚焦，读屏能读到它的存在 -->
          <Tab value="billing" disabled class="tabs__tab">
            账单（禁用）
          </Tab>
          <Tab value="danger" class="tabs__tab">
            危险操作
          </Tab>
        </TabList>

        <TabPanels class="tabs__panels">
          <TabPanel value="profile" class="tabs__panel">
            昵称、头像、个人简介都在这里改。
          </TabPanel>
          <TabPanel value="password" class="tabs__panel">
            修改密码需要先验证当前密码。
          </TabPanel>
          <TabPanel value="billing" class="tabs__panel">
            这个面板选不中 —— 对应的标签是禁用的。
          </TabPanel>
          <TabPanel value="danger" class="tabs__panel">
            注销账号、转移所有权……
          </TabPanel>
        </TabPanels>
      </Tabs>

      <p class="card__state">
        v-model 当前值：<code>{{ account }}</code>
        <button class="mini-btn" @click="account = 'danger'">
          从外部切到「危险操作」
        </button>
      </p>
    </section>

    <!-- 2. 纵向排列 -->
    <section class="card">
      <h3 class="card__title">
        纵向排列
      </h3>
      <p class="card__hint">
        <code>orientation="vertical"</code>：改用 ↑ ↓ 方向键，同时写入 <code>aria-orientation</code>。
        每个部件都带 <code>data-orientation</code>，一套样式就能适配两种方向。
      </p>

      <Tabs orientation="vertical" default-value="general" class="tabs tabs--vertical">
        <TabList aria-label="偏好设置" class="tabs__list">
          <Tab value="general" class="tabs__tab">
            通用
          </Tab>
          <Tab value="appearance" class="tabs__tab">
            外观
          </Tab>
          <Tab value="shortcuts" class="tabs__tab">
            快捷键
          </Tab>
        </TabList>

        <TabPanels class="tabs__panels">
          <TabPanel value="general" class="tabs__panel">
            语言、时区、启动行为。
          </TabPanel>
          <TabPanel value="appearance" class="tabs__panel">
            主题、字号、紧凑模式。
          </TabPanel>
          <TabPanel value="shortcuts" class="tabs__panel">
            自定义键位绑定。
          </TabPanel>
        </TabPanels>
      </Tabs>
    </section>

    <!-- 3. 手动激活 -->
    <section class="card">
      <h3 class="card__title">
        手动激活
      </h3>
      <p class="card__hint">
        <code>activation-mode="manual"</code>：方向键只移动焦点，按
        <kbd>Enter</kbd> / <kbd>Space</kbd> 或点击才真正切换。
        下面用 <code>change</code> 事件记录「这个面板被打开过」，模拟按需加载 ——
        用方向键快速划过时，计数不会跟着涨。
      </p>

      <Tabs
        activation-mode="manual"
        default-value="overview"
        class="tabs"
        @change="onManualChange"
      >
        <TabList aria-label="报表" class="tabs__list">
          <Tab value="overview" class="tabs__tab">
            概览
          </Tab>
          <Tab value="traffic" class="tabs__tab">
            流量
          </Tab>
          <Tab value="revenue" class="tabs__tab">
            收入
          </Tab>
          <Tab value="retention" class="tabs__tab">
            留存
          </Tab>
        </TabList>

        <TabPanels class="tabs__panels">
          <TabPanel value="overview" class="tabs__panel">
            概览数据已加载。
          </TabPanel>
          <TabPanel value="traffic" class="tabs__panel">
            流量数据已加载。
          </TabPanel>
          <TabPanel value="revenue" class="tabs__panel">
            收入数据已加载。
          </TabPanel>
          <TabPanel value="retention" class="tabs__panel">
            留存数据已加载。
          </TabPanel>
        </TabPanels>
      </Tabs>

      <p class="card__state">
        实际加载过的面板数：<code>{{ loadCount }}</code>
      </p>
    </section>

    <!-- 4. :unmount="false" -->
    <section class="card">
      <h3 class="card__title">
        保留面板状态
      </h3>
      <p class="card__hint">
        默认未选中的面板会从 DOM 移除，里面输入的内容也就没了。设
        <code>:unmount="false"</code> 后节点保留（标记 <code>hidden</code> +
        <code>data-state="inactive"</code>），输入框的内容和滚动位置都还在。
        在下面两个面板里各打点字，来回切换试试。
      </p>

      <Tabs :unmount="false" default-value="draft" class="tabs">
        <TabList aria-label="草稿" class="tabs__list">
          <Tab value="draft" class="tabs__tab">
            正文
          </Tab>
          <Tab value="notes" class="tabs__tab">
            备注
          </Tab>
        </TabList>

        <TabPanels class="tabs__panels">
          <TabPanel value="draft" class="tabs__panel">
            <textarea class="field" rows="3" placeholder="在这里写点什么……" />
          </TabPanel>
          <TabPanel value="notes" class="tabs__panel">
            <textarea class="field" rows="3" placeholder="备注也试试……" />
          </TabPanel>
        </TabPanels>
      </Tabs>
    </section>

    <!-- 5. 动态标签 -->
    <section class="card">
      <h3 class="card__title">
        动态增删
      </h3>
      <p class="card__hint">
        新增的标签会按文档顺序接进键盘导航。关掉当前选中的标签时，
        选中项自动回退到第一个可用标签 —— 否则整组标签会退出 Tab 序列，键盘用户就再也进不来了。
      </p>

      <Tabs v-model="activeFile" class="tabs">
        <TabList aria-label="打开的文件" class="tabs__list">
          <Tab
            v-for="file in files"
            :key="file.id"
            :value="file.id"
            class="tabs__tab tabs__tab--closable"
          >
            {{ file.name }}
            <!--
              关闭按钮嵌在标签里。这里必须 stop：不然点「关闭」会冒泡到
              Tab 的 click，先把这个标签选中一遍。
            -->
            <span
              class="tabs__close"
              role="button"
              :aria-label="`关闭 ${file.name}`"
              @click.stop="closeFile(file.id)"
            >×</span>
          </Tab>
        </TabList>

        <TabPanels class="tabs__panels">
          <TabPanel
            v-for="file in files"
            :key="file.id"
            :value="file.id"
            class="tabs__panel"
          >
            {{ file.name }} 的内容……
          </TabPanel>
        </TabPanels>
      </Tabs>

      <p class="card__state">
        当前文件：<code>{{ activeFile ?? '（没有打开的文件）' }}</code>
        <button class="mini-btn" @click="addFile">
          新增标签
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

.field {
  box-sizing: border-box;
  border: 1px solid #e5e7eb;
  border-radius: 0.375rem;
  padding: 0.5rem;
  width: 100%;
  font: inherit;
  font-size: 0.8125rem;
  resize: vertical;
}

/*
  组件本身不带任何样式，下面全部由 data-state / data-orientation 驱动。
  这些子组件的根节点是本组件模板的一部分，所以 scoped 样式能作用到它们上。
*/
.tabs {
  &__list {
    display: flex;
    gap: 0.25rem;
    border-bottom: 1px solid #e5e7eb;
  }

  &__tab {
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
    border: none;
    border-bottom: 2px solid transparent;
    background: none;
    padding: 0.5rem 0.75rem;
    font: inherit;
    font-size: 0.875rem;
    color: #6b7280;
    cursor: pointer;
    white-space: nowrap;

    // 组件把选中状态写在 data-state 上，不需要额外的 JS 绑定 class
    &[data-state='active'] {
      border-bottom-color: #2563eb;
      color: #111827;
      font-weight: 500;
    }

    // 禁用的标签用 aria-disabled 表达，不是原生 disabled —— 它仍然可以聚焦
    &[data-disabled] {
      color: #d1d5db;
      cursor: not-allowed;
    }

    &:hover:not([data-disabled], [data-state='active']) {
      color: #374151;
    }

    &:focus-visible {
      outline: 2px solid #3b82f6;
      outline-offset: -2px;
    }
  }

  &__close {
    border-radius: 0.1875rem;
    padding: 0 0.1875rem;
    line-height: 1;
    color: #9ca3af;

    &:hover {
      background: #e5e7eb;
      color: #374151;
    }
  }

  &__panel {
    padding: 0.875rem 0.25rem;
    font-size: 0.875rem;
    color: #374151;

    &:focus-visible {
      outline: 2px solid #3b82f6;
      outline-offset: 2px;
      border-radius: 0.25rem;
    }
  }

  /*
    纵向：同一套类名，靠 data-orientation 切换布局。
    这些属性是组件渲染上去的，不用自己往模板里塞 class。
  */
  &--vertical[data-orientation='vertical'] {
    display: flex;
    gap: 1rem;
  }

  &__list[data-orientation='vertical'] {
    flex-direction: column;
    gap: 0;
    border-bottom: none;
    border-right: 1px solid #e5e7eb;
    min-width: 7rem;
  }

  &__tab[data-orientation='vertical'] {
    border-bottom: none;
    border-right: 2px solid transparent;

    &[data-state='active'] {
      border-right-color: #2563eb;
    }
  }

  &__panels[data-orientation='vertical'] {
    flex: 1;
  }

  &__panel[data-orientation='vertical'] {
    padding-top: 0.5rem;
  }
}
</style>
