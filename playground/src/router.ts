import { createRouter, createWebHistory } from 'vue-router'
import { links } from './docs/nav'
import DocLayout from './layouts/doc-layout.vue'

export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', component: () => import('./layouts/home-page.vue') },
    {
      path: '/',
      component: DocLayout,
      children: links.map(link => ({
        path: link.path.slice(1),
        component: link.component,
        meta: { title: link.title },
      })),
    },
    { path: '/:pathMatch(.*)*', redirect: links[0].path },
  ],
  scrollBehavior(to, _from, saved) {
    if (saved)
      return saved
    if (to.hash)
      return { el: decodeURIComponent(to.hash), top: 80, behavior: 'smooth' }
    return { top: 0 }
  },
})

router.afterEach((to) => {
  const title = to.meta.title as string | undefined
  document.title = title ? `${title} · unsc` : 'unsc · 无样式 Vue 组件库'
})
