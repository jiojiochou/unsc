<script setup lang="ts">
import type { Component } from 'vue'
import { ref } from 'vue'

const props = defineProps<{
  /** 要渲染的示例组件。 */
  component: Component
  /** `import x from './demo.vue?highlight'` 得到的源码。 */
  source: { html: string, raw: string }
  /** 示例用到的样式表，可选。 */
  styles?: { html: string, raw: string }
}>()

const tab = ref<'vue' | 'css'>('vue')
const copied = ref(false)

async function copy() {
  const current = tab.value === 'css' && props.styles ? props.styles : props.source
  await navigator.clipboard.writeText(current.raw)
  copied.value = true
  setTimeout(() => (copied.value = false), 1500)
}
</script>

<template>
  <div class="demo">
    <div class="demo__preview">
      <component :is="component" />
    </div>
    <details class="demo__code">
      <summary class="demo__summary">
        <span>查看代码</span>
        <button type="button" class="demo__copy" @click.prevent="copy">
          {{ copied ? '已复制' : '复制' }}
        </button>
      </summary>
      <div v-if="styles" class="demo__tabs" role="group" aria-label="源码文件">
        <button type="button" class="demo__tab" :aria-pressed="tab === 'vue'" @click="tab = 'vue'">
          index.vue
        </button>
        <button type="button" class="demo__tab" :aria-pressed="tab === 'css'" @click="tab = 'css'">
          styles.less
        </button>
      </div>
      <div class="demo__source" v-html="tab === 'css' && styles ? styles.html : source.html" />
    </details>
  </div>
</template>

<style lang="less">
.demo {
  margin: 1.25rem 0 1.75rem;
  border: 1px solid var(--doc-border);
  border-radius: 0.75rem;
  overflow: hidden;

  &__preview {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 2.5rem 1.5rem;
    min-height: 8rem;
    background-color: var(--doc-demo-bg);
    background-image: radial-gradient(var(--doc-demo-dot) 1px, transparent 1px);
    background-size: 16px 16px;
  }

  &__code {
    border-top: 1px solid var(--doc-border);
    background: var(--doc-code-bg);
  }

  &__summary {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0.5rem 0.875rem;
    font-size: 0.8125rem;
    color: var(--doc-muted);
    cursor: pointer;
    user-select: none;

    &:hover {
      color: var(--doc-fg);
    }
  }

  &__copy {
    border: 1px solid var(--doc-border);
    border-radius: 0.375rem;
    background: var(--doc-bg);
    padding: 0.125rem 0.5rem;
    font: inherit;
    font-size: 0.75rem;
    color: var(--doc-muted);
    cursor: pointer;
  }

  &__tabs {
    display: flex;
    gap: 0.25rem;
    border-top: 1px solid var(--doc-border);
    padding: 0.375rem 0.625rem;
  }

  &__tab {
    border: none;
    border-radius: 0.375rem;
    background: none;
    padding: 0.1875rem 0.5rem;
    font: inherit;
    font-size: 0.75rem;
    color: var(--doc-muted);
    cursor: pointer;

    &[aria-pressed='true'] {
      background: var(--doc-hover);
      color: var(--doc-fg);
    }
  }

  &__source pre {
    max-height: 32rem;
    margin: 0;
    border-top: 1px solid var(--doc-border);
    border-radius: 0;
  }
}
</style>
