<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { sections } from '../docs/nav'
import ThemeToggle from './theme-toggle.vue'

const components = sections.find(section => section.title === '组件')?.links ?? []
</script>

<template>
  <div class="home">
    <header class="home__header">
      <span class="home__logo">unsc</span>
      <ThemeToggle />
    </header>

    <section class="home__hero">
      <h1 class="home__title">
        无样式、可访问的 Vue 组件
      </h1>
      <p class="home__lead">
        unsc 只负责行为与语义 —— 键盘交互、焦点管理、ARIA —— 不带一行 CSS。
        外观完全交给你，用 <code>data-state</code> 等属性就能写样式。
      </p>
      <div class="home__actions">
        <RouterLink to="/overview/quick-start" class="home__btn home__btn--primary">
          快速开始
        </RouterLink>
        <RouterLink to="/components/tabs" class="home__btn">
          浏览组件
        </RouterLink>
      </div>
    </section>

    <section class="home__grid" aria-label="组件列表">
      <RouterLink v-for="link in components" :key="link.path" :to="link.path" class="home__card">
        {{ link.title }}
      </RouterLink>
    </section>
  </div>
</template>

<style lang="less">
.home {
  margin: 0 auto;
  padding: 0 1.5rem 5rem;
  max-width: 64rem;

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: 3.5rem;
  }

  &__logo {
    font-weight: 700;
  }

  &__hero {
    padding: 6rem 0 4rem;
  }

  &__title {
    font-size: clamp(2rem, 5vw, 3.25rem);
    font-weight: 700;
    letter-spacing: -0.03em;
    line-height: 1.15;
  }

  &__lead {
    margin: 1.25rem 0 2rem;
    max-width: 38rem;
    font-size: 1.125rem;
    line-height: 1.7;
    color: var(--doc-muted);
  }

  &__actions {
    display: flex;
    gap: 0.75rem;
  }

  &__btn {
    border: 1px solid var(--doc-border);
    border-radius: 0.5rem;
    padding: 0.625rem 1.125rem;
    font-size: 0.9375rem;
    font-weight: 500;
    color: var(--doc-fg);
    text-decoration: none;

    &:hover {
      background: var(--doc-hover);
    }

    &--primary {
      border-color: var(--doc-fg);
      background: var(--doc-fg);
      color: var(--doc-bg);

      &:hover {
        background: var(--doc-fg);
        opacity: 0.88;
      }
    }
  }

  &__grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(14rem, 1fr));
    gap: 0.75rem;
  }

  &__card {
    border: 1px solid var(--doc-border);
    border-radius: 0.75rem;
    padding: 1.25rem;
    font-weight: 500;
    color: var(--doc-fg);
    text-decoration: none;

    &:hover {
      background: var(--doc-hover);
    }
  }
}
</style>
