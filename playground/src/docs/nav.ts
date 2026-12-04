import type { Component } from 'vue'

export interface DocLink {
  title: string
  path: string
  component: () => Promise<Component | { default: Component }>
}

export interface DocSection {
  title: string
  links: DocLink[]
}

/** 侧边栏的分组与顺序，也是路由表和「上一篇 / 下一篇」的唯一来源。 */
export const sections: DocSection[] = [
  {
    title: '概览',
    links: [
      { title: '快速开始', path: '/overview/quick-start', component: () => import('./pages/quick-start.md') },
      { title: '编写样式', path: '/overview/styling', component: () => import('./pages/styling.md') },
      { title: '无障碍', path: '/overview/accessibility', component: () => import('./pages/accessibility.md') },
    ],
  },
  {
    title: '组件',
    links: [
      { title: 'Breadcrumb 面包屑', path: '/components/breadcrumb', component: () => import('./pages/breadcrumb.md') },
      { title: 'Checkbox 复选框', path: '/components/checkbox', component: () => import('./pages/checkbox.md') },
      { title: 'Modal 对话框', path: '/components/modal', component: () => import('./pages/modal.md') },
      { title: 'Select 选择器', path: '/components/select', component: () => import('./pages/select.md') },
      { title: 'Tabs 标签页', path: '/components/tabs', component: () => import('./pages/tabs.md') },
    ],
  },
  {
    title: '其他',
    links: [
      // 直接复用包里的 README，保证和 npm 上看到的一致
      { title: 'Web Components', path: '/other/web-components', component: () => import('../../../packages/elements/README.md') },
    ],
  },
]

export const links = sections.flatMap(section => section.links)
