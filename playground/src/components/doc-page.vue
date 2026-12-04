<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'

interface Heading { id: string, text: string, level: number }

const root = ref<HTMLElement>()
const headings = ref<Heading[]>([])
const activeId = ref('')
let observer: IntersectionObserver | undefined

onMounted(async () => {
  await nextTick()
  const els = Array.from(root.value?.querySelectorAll<HTMLElement>('h2[id], h3[id]') ?? [])
  headings.value = els.map(el => ({ id: el.id, text: el.textContent?.trim() ?? '', level: Number(el.tagName[1]) }))

  // 当前阅读位置：最靠上的、已进入视口顶部区域的标题
  observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting)
        activeId.value = entry.target.id
    }
  }, { rootMargin: '-64px 0px -70% 0px' })
  els.forEach(el => observer!.observe(el))
})

onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <div class="doc-page">
    <article ref="root" class="doc-page__body">
      <slot />
    </article>
    <aside v-if="headings.length" class="doc-page__toc">
      <p class="doc-page__toc-title">
        本页目录
      </p>
      <nav aria-label="本页目录">
        <a
          v-for="h in headings"
          :key="h.id"
          :href="`#${h.id}`"
          class="doc-page__toc-link"
          :data-level="h.level"
          :aria-current="activeId === h.id ? 'location' : undefined"
        >{{ h.text }}</a>
      </nav>
    </aside>
  </div>
</template>

<style lang="less">
.doc-page {
  display: flex;
  gap: 3rem;

  &__body {
    flex: 1;
    min-width: 0;
    max-width: 48rem;
  }

  &__toc {
    position: sticky;
    top: 5rem;
    align-self: flex-start;
    flex: none;
    width: 12rem;
    max-height: calc(100vh - 6rem);
    overflow-y: auto;
    font-size: 0.8125rem;

    @media (max-width: 1200px) {
      display: none;
    }
  }

  &__toc-title {
    margin: 0 0 0.5rem;
    font-weight: 600;
    color: var(--doc-fg);
  }

  &__toc-link {
    display: block;
    padding: 0.25rem 0;
    color: var(--doc-muted);
    text-decoration: none;

    &[data-level='3'] {
      padding-left: 0.875rem;
    }

    &:hover,
    &[aria-current] {
      color: var(--doc-fg);
    }

    &[aria-current] {
      font-weight: 500;
    }
  }
}
</style>
