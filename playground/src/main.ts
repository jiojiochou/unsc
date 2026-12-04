import { createApp } from 'vue'
import App from './App.vue'
import DocDemo from './components/doc-demo.vue'
import DocPage from './components/doc-page.vue'
import { router } from './router'

import 'virtual:uno.css'
import '@/assets/style/index.less'

createApp(App)
  .use(router)
  // Markdown 页面里直接用，不必每页 import
  .component('DocPage', DocPage)
  .component('Demo', DocDemo)
  .mount('#app')
