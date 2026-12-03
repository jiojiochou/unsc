import { computed, defineComponent, h, mergeProps, provide } from 'vue'
import { BREADCRUMB_CONTEXT } from './context'

/**
 * Breadcrumb（根组件）
 *
 * 无样式且符合无障碍规范的面包屑导航。组件不提供自己的样式，只负责语义：
 *
 * - 根节点渲染为 `<nav aria-label="面包屑">`，读屏可以把它当作地标快速跳转
 * - 列表渲染为 `<ol>`，读屏会报出「共 N 项」与当前是第几项
 * - 当前页通过 `aria-current="page"` 标出
 * - 分隔符对辅助技术隐藏，不会被逐个读成「斜杠」
 *
 * @example
 * ```vue
 * <Breadcrumb>
 *   <BreadcrumbList>
 *     <BreadcrumbItem>
 *       <BreadcrumbLink href="/">首页</BreadcrumbLink>
 *     </BreadcrumbItem>
 *     <BreadcrumbSeparator />
 *     <BreadcrumbItem>
 *       <BreadcrumbLink href="/docs">文档</BreadcrumbLink>
 *     </BreadcrumbItem>
 *     <BreadcrumbSeparator />
 *     <BreadcrumbItem>
 *       <BreadcrumbPage>面包屑</BreadcrumbPage>
 *     </BreadcrumbItem>
 *   </BreadcrumbList>
 * </Breadcrumb>
 * ```
 */
export const Breadcrumb = defineComponent({
  name: 'Breadcrumb',
  inheritAttrs: false,
  props: {
    /** 要渲染的 HTML 标签，默认值为 `nav`。 */
    as: { type: String, default: 'nav' },
    /**
     * 默认分隔符，默认值为 `/`。
     *
     * 只作用于没有写插槽内容的 `<BreadcrumbSeparator />`，
     * 需要图标时直接往分隔符的插槽里放。
     */
    separator: { type: String, default: '/' },
  },
  setup(props, { slots, attrs }) {
    provide(BREADCRUMB_CONTEXT, {
      separator: computed(() => props.separator),
    })

    return () => h(
      props.as,
      mergeProps(
        {
          'data-unsc-breadcrumb': '',
          // 页面上通常不止一个 `<nav>`，没有名称时读屏只会报「导航」，分不清是哪个。
          // 用户传入的 `aria-label` / `aria-labelledby` 会在下面的合并中覆盖它。
          'aria-label': attrs['aria-labelledby'] ? undefined : '面包屑',
        },
        attrs,
      ),
      slots.default?.(),
    )
  },
})
