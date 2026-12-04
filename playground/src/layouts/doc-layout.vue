<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, RouterView, useRoute } from 'vue-router'
import { links, sections } from '../docs/nav'
import ThemeToggle from './theme-toggle.vue'

const route = useRoute()
const menuOpen = ref(false)
watch(() => route.path, () => (menuOpen.value = false))

const index = computed(() => links.findIndex(link => link.path === route.path))
const prev = computed(() => links[index.value - 1])
const next = computed(() => links[index.value + 1])
</script>

<template>
  <div class="layout">
    <header class="layout__header">
      <button type="button" class="layout__menu" :aria-expanded="menuOpen" aria-controls="doc-sidebar" @click="menuOpen = !menuOpen">
        菜单
      </button>
      <RouterLink to="/" class="layout__logo">
        unsc
      </RouterLink>
      <div class="layout__header-right">
        <a href="https://github.com/jiojiochou/unsc" target="_blank" rel="noreferrer" class="layout__header-link">GitHub</a>
        <ThemeToggle />
      </div>
    </header>

    <aside id="doc-sidebar" class="layout__sidebar" :data-open="menuOpen ? '' : undefined">
      <nav aria-label="文档">
        <div v-for="section in sections" :key="section.title" class="layout__section">
          <p class="layout__section-title">
            {{ section.title }}
          </p>
          <RouterLink
            v-for="link in section.links"
            :key="link.path"
            :to="link.path"
            class="layout__link"
          >
            {{ link.title }}
          </RouterLink>
        </div>
      </nav>
    </aside>

    <main class="layout__main">
      <RouterView :key="route.path" />

      <nav v-if="prev || next" class="layout__pager" aria-label="翻页">
        <RouterLink v-if="prev" :to="prev.path" class="layout__pager-link">
          <span>上一篇</span>{{ prev.title }}
        </RouterLink>
        <span v-else />
        <RouterLink v-if="next" :to="next.path" class="layout__pager-link layout__pager-link--next">
          <span>下一篇</span>{{ next.title }}
        </RouterLink>
      </nav>
    </main>
  </div>
</template>

<style lang="less">
.layout {
  --header-h: 3.5rem;
  --sidebar-w: 15rem;

  &__header {
    position: sticky;
    top: 0;
    z-index: 20;
    display: flex;
    align-items: center;
    gap: 1rem;
    border-bottom: 1px solid var(--doc-border);
    background: var(--doc-bg);
    padding: 0 1.5rem;
    height: var(--header-h);
  }

  &__logo {
    font-size: 1.0625rem;
    font-weight: 700;
    letter-spacing: -0.02em;
    color: var(--doc-fg);
    text-decoration: none;
  }

  &__header-right {
    display: flex;
    align-items: center;
    gap: 1rem;
    margin-left: auto;
  }

  &__header-link {
    font-size: 0.875rem;
    color: var(--doc-muted);
    text-decoration: none;

    &:hover {
      color: var(--doc-fg);
    }
  }

  &__menu {
    display: none;
    border: 1px solid var(--doc-border);
    border-radius: 0.375rem;
    background: none;
    padding: 0.25rem 0.625rem;
    font: inherit;
    font-size: 0.8125rem;
    color: var(--doc-fg);
    cursor: pointer;
  }

  &__sidebar {
    position: fixed;
    top: var(--header-h);
    bottom: 0;
    left: 0;
    z-index: 10;
    box-sizing: border-box;
    border-right: 1px solid var(--doc-border);
    background: var(--doc-bg);
    padding: 1.5rem 1rem;
    width: var(--sidebar-w);
    overflow-y: auto;
  }

  &__section + &__section {
    margin-top: 1.5rem;
  }

  &__section-title {
    margin: 0 0 0.375rem;
    padding: 0 0.625rem;
    font-size: 0.75rem;
    font-weight: 600;
    color: var(--doc-muted);
  }

  &__link {
    display: block;
    border-radius: 0.375rem;
    padding: 0.375rem 0.625rem;
    font-size: 0.875rem;
    color: var(--doc-fg);
    text-decoration: none;

    &:hover {
      background: var(--doc-hover);
    }

    &.router-link-exact-active {
      background: var(--doc-hover);
      font-weight: 600;
    }
  }

  &__main {
    box-sizing: border-box;
    margin-left: var(--sidebar-w);
    padding: 2.5rem 3rem 4rem;
    max-width: 72rem;
  }

  &__pager {
    display: flex;
    justify-content: space-between;
    gap: 1rem;
    margin-top: 4rem;
    border-top: 1px solid var(--doc-border);
    padding-top: 1.5rem;
    max-width: 48rem;
  }

  &__pager-link {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    font-weight: 500;
    color: var(--doc-fg);
    text-decoration: none;

    span {
      font-size: 0.75rem;
      font-weight: 400;
      color: var(--doc-muted);
    }

    &--next {
      text-align: right;
    }

    &:hover {
      text-decoration: underline;
    }
  }

  @media (max-width: 860px) {
    &__menu {
      display: inline-block;
    }

    &__sidebar {
      display: none;

      &[data-open] {
        display: block;
        width: 100%;
      }
    }

    &__main {
      margin-left: 0;
      padding: 1.5rem 1.25rem 3rem;
    }
  }
}
</style>
