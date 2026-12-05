import { createApp } from 'vue'
import { createRouter, createWebHashHistory, RouterView } from 'vue-router'
import App from './App.vue'
import { pages } from './docs/pages'

import 'virtual:uno.css'
import '@/assets/style/index.less'

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    ...Object.keys(pages).map(id => ({ path: `/${id}`, name: id, component: App })),
    { path: '/:pathMatch(.*)*', redirect: '/tabs' },
  ],
  scrollBehavior(to, _from, saved) {
    if (saved) return saved
    if (['#preview', '#anatomy', '#examples', '#api'].includes(to.hash))
      return { el: to.hash, top: 24 }
    return { top: 0 }
  },
})

createApp(RouterView).use(router).mount('#app')
