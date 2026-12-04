<script setup lang="ts">
import { ref, watchEffect } from 'vue'

const KEY = 'unsc-docs-theme'
const dark = ref(
  localStorage.getItem(KEY)
    ? localStorage.getItem(KEY) === 'dark'
    : window.matchMedia('(prefers-color-scheme: dark)').matches,
)

watchEffect(() => {
  document.documentElement.dataset.theme = dark.value ? 'dark' : 'light'
  localStorage.setItem(KEY, dark.value ? 'dark' : 'light')
})
</script>

<template>
  <button
    type="button"
    class="theme-toggle"
    :aria-label="dark ? '切换到浅色主题' : '切换到深色主题'"
    @click="dark = !dark"
  >
    {{ dark ? '☀' : '☾' }}
  </button>
</template>

<style>
.theme-toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--doc-border);
  border-radius: 0.375rem;
  background: none;
  width: 2rem;
  height: 2rem;
  font-size: 1rem;
  color: var(--doc-fg);
  cursor: pointer;
}

.theme-toggle:hover {
  background: var(--doc-hover);
}
</style>
