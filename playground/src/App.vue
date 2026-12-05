<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import DocIcon from './docs/DocIcon.vue'
import MarkupBlock from './docs/MarkupBlock.vue'
import { pages, type PageId } from './docs/pages'

const route = useRoute()
const id = computed(() => route.name as PageId)
const page = computed(() => pages[id.value])
const showCode = ref(false)
const sections = [
  { id: 'preview', title: '交互预览' },
  { id: 'anatomy', title: '组件结构' },
  { id: 'examples', title: '使用示例' },
  { id: 'api', title: '常用属性' },
]
const currentSection = ref('preview')
function updateSection() {
  const visible = sections.filter(section => {
    const element = document.getElementById(section.id)
    return element && element.getBoundingClientRect().top <= 80
  })
  currentSection.value = visible[visible.length - 1]?.id ?? 'preview'
  if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2)
    currentSection.value = 'api'
}
watch(page, (value) => {
  document.title = `${value.name} ${value.label} · UNSC 组件文档`
  showCode.value = false
  currentSection.value = 'preview'
}, { immediate: true })
onMounted(() => {
  updateSection()
  window.addEventListener('scroll', updateSection, { passive: true })
})
onUnmounted(() => window.removeEventListener('scroll', updateSection))
</script>

<template>
  <header class="masthead">
    <div class="masthead-inner">
      <RouterLink to="/tabs" class="brand" aria-label="UNSC 文档首页">
        <span class="brand-symbol"><DocIcon name="layers" /></span>UNSC
      </RouterLink>
      <span class="masthead-divider"></span>
      <span class="docs-label">组件文档</span>
      <span class="package-name">@unsc/components</span>
      <span class="framework"><svg aria-hidden="true" width="15" height="14" viewBox="0 0 24 21"><path fill="#42a47e" d="M0 0h5l7 12 7-12h5L12 21z"/><path fill="#344f48" d="M5 0h5l2 4 2-4h5l-7 12z"/></svg>Vue 3</span>
    </div>
  </header>
  <div class="docs-layout">
    <aside class="sidebar">
      <nav aria-label="组件目录">
        <h2 class="rail-title">组件目录</h2>
        <RouterLink v-for="(item, key) in pages" :key="key" :to="{ name: key }" class="component-link" :aria-current="key === id ? 'page' : undefined">
          <DocIcon :name="key" /><span>{{ item.name }}</span><small>{{ item.label }}</small>
        </RouterLink>
      </nav>
    </aside>

    <main :key="id" class="article">
      <div class="breadcrumb"><DocIcon name="book" />组件文档 <span>/</span> <strong>{{ page.name }}</strong></div>
      <h1>{{ page.name }} <span>{{ page.label }}</span></h1>
      <p class="lead">{{ page.description }}</p>

      <section id="preview" class="preview-box" aria-label="交互预览">
        <div class="preview-toolbar">
          <div class="view-switch" role="group" aria-label="示例视图">
            <button :aria-pressed="!showCode" @click="showCode = false"><DocIcon name="eye" />预览</button>
            <button :aria-pressed="showCode" @click="showCode = true"><DocIcon name="code" />源码</button>
          </div>
          <span class="filename">{{ page.name }}Preview.vue</span>
        </div>
        <div v-show="!showCode" class="preview-stage">
          <component :is="page.preview" />
        </div>
        <pre v-if="showCode" tabindex="0" class="full-source" :aria-label="page.name + ' 示例源码'"><code>{{ page.source.trim() }}</code></pre>
        <div class="preview-foot"><DocIcon name="keyboard" /><span>键盘操作</span><kbd v-for="key in page.keys" :key="key">{{ key }}</kbd>{{ page.keyHint }}</div>
      </section>

      <section id="anatomy" class="doc-section">
        <h2>组件结构</h2>
        <p>{{ page.anatomyHint }}</p>
        <MarkupBlock :markup="page.anatomy" />
      </section>
      <section id="examples" class="doc-section">
        <h2>使用示例</h2>
        <div class="examples" :class="{ 'modal-examples': id === 'modal' }"><component :is="page.demo" /></div>
      </section>
      <section id="api" class="doc-section">
        <h2>常用属性</h2>
        <p>以下属性用于 <code>{{ page.name }}</code> 根组件。</p>
        <div class="table-wrap" tabindex="0" aria-label="常用属性表">
          <table><thead><tr><th>属性</th><th>类型</th><th>说明</th></tr></thead>
            <tbody><tr v-for="[prop, type, detail] in page.props" :key="prop"><th scope="row"><code>{{ prop }}</code></th><td><code>{{ type }}</code></td><td>{{ detail }}</td></tr></tbody>
          </table>
        </div>
      </section>
    </main>

    <aside class="page-outline">
      <nav aria-label="本页目录">
        <h2 class="rail-title"><DocIcon name="list" />本页目录</h2>
        <RouterLink v-for="section in sections" :key="section.id" :to="{ name: id, hash: '#' + section.id }" :aria-current="currentSection === section.id ? 'location' : undefined">
          {{ section.title }}
        </RouterLink>
      </nav>
    </aside>
  </div>
</template>
