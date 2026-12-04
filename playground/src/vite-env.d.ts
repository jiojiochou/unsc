/// <reference types="vite/client" />

declare module '*.md' {
  import type { DefineComponent } from 'vue'

  const component: DefineComponent
  export default component
}

/** 构建期高亮好的源码，见 vite.config.ts 里的 highlightSource 插件。 */
declare module '*?highlight' {
  const source: { html: string, raw: string }
  export default source
}
