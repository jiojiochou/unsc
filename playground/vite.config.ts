import type { Plugin } from 'vite'
import { readFile } from 'node:fs/promises'
import { fromHighlighter } from '@shikijs/markdown-it/core'
import vue from '@vitejs/plugin-vue'
import anchor from 'markdown-it-anchor'
import { createHighlighter } from 'shiki'
import UnoCSS from 'unocss/vite'
import Markdown from 'unplugin-vue-markdown/vite'
import { defineConfig } from 'vite'
import vueDevTools from 'vite-plugin-vue-devtools'

const themes = { light: 'github-light', dark: 'github-dark' } as const

const highlighter = await createHighlighter({
  themes: Object.values(themes),
  langs: ['vue', 'ts', 'js', 'css', 'less', 'html', 'bash', 'json'],
})

/** 标题锚点：保留中文，空白换成 `-`，去掉标点。 */
function slugify(text: string) {
  return text
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^\p{L}\p{N}-]/gu, '')
}

/**
 * `import source from './x.vue?highlight'` → `{ html, raw }`：构建期用 shiki 高亮好的 HTML 和原始源码。
 * 文档里的示例源码不用在浏览器里再跑一遍高亮。
 */
function highlightSource(): Plugin {
  const PREFIX = '\0unsc-highlight:'
  return {
    name: 'unsc:highlight-source',
    enforce: 'pre',
    async resolveId(source, importer) {
      if (!source.endsWith('?highlight'))
        return
      const resolved = await this.resolve(source.slice(0, -'?highlight'.length), importer, { skipSelf: true })
      // 加个 `.js` 后缀，免得被 vue 插件当成 SFC 去编译
      return resolved && `${PREFIX}${resolved.id}.js`
    },
    async load(id) {
      if (!id.startsWith(PREFIX))
        return
      const file = id.slice(PREFIX.length, -'.js'.length)
      this.addWatchFile(file)
      const code = (await readFile(file, 'utf8')).trimEnd()
      const lang = file.split('.').pop() ?? 'text'
      const html = highlighter.codeToHtml(code, { lang, themes, defaultColor: false })
      return `export default ${JSON.stringify({ html, raw: code })}`
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    highlightSource(),
    vue({ include: [/\.vue$/, /\.md$/] }),
    Markdown({
      headEnabled: false,
      wrapperComponent: 'DocPage',
      wrapperClasses: 'doc-content',
      markdownSetup(md) {
        md.use(anchor as any, {
          slugify,
          level: [2, 3],
          permalink: anchor.permalink.headerLink(),
        })
        md.use(fromHighlighter(highlighter, { themes, defaultColor: false }) as any)
      },
    }),
    UnoCSS(),
    vueDevTools(),
  ],
  resolve: {
    alias: {
      '@': '/src',
    },
  },
})
