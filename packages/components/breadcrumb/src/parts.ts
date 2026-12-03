import type { Component, PropType } from 'vue'
import { defineComponent, h, mergeProps } from 'vue'
import { useBreadcrumbContext } from './context'

/**
 * 面包屑的有序列表，默认渲染为 `<ol>`。
 *
 * 用有序列表而不是一串 `<a>`：读屏会报出「列表，共 N 项」以及当前是第几项，
 * 用户能直接知道自己处在第几层。
 */
export const BreadcrumbList = defineComponent({
  name: 'BreadcrumbList',
  inheritAttrs: false,
  props: {
    /** 要渲染的 HTML 标签，默认值为 `ol`。 */
    as: { type: String, default: 'ol' },
  },
  setup(props, { slots, attrs }) {
    return () => h(
      props.as,
      mergeProps({ 'data-unsc-breadcrumb-list': '' }, attrs),
      slots.default?.(),
    )
  },
})

/** 单个层级，默认渲染为 `<li>`。里面放 `<BreadcrumbLink />` 或 `<BreadcrumbPage />`。 */
export const BreadcrumbItem = defineComponent({
  name: 'BreadcrumbItem',
  inheritAttrs: false,
  props: {
    /** 要渲染的 HTML 标签，默认值为 `li`。 */
    as: { type: String, default: 'li' },
  },
  setup(props, { slots, attrs }) {
    return () => h(
      props.as,
      mergeProps({ 'data-unsc-breadcrumb-item': '' }, attrs),
      slots.default?.(),
    )
  },
})

/**
 * 指向上级页面的链接，默认渲染为 `<a>`。
 *
 * `as` 可以传组件，例如 vue-router 的 `RouterLink`：
 * `<BreadcrumbLink :as="RouterLink" to="/docs">`，其余属性原样透传给它。
 *
 * 最后一级仍需可点击（例如点击刷新当前页）时，给它加 `current`，
 * 会补上 `aria-current="page"`；否则用 `<BreadcrumbPage />`。
 */
export const BreadcrumbLink = defineComponent({
  name: 'BreadcrumbLink',
  inheritAttrs: false,
  props: {
    /** 要渲染的标签或组件，默认值为 `a`。 */
    as: { type: [String, Object, Function] as PropType<string | Component>, default: 'a' },
    /** 标记此链接指向当前页面。 */
    current: { type: Boolean, default: false },
  },
  setup(props, { slots, attrs }) {
    return () => h(
      props.as as any,
      mergeProps(
        {
          'data-unsc-breadcrumb-link': '',
          'data-current': props.current ? '' : undefined,
          'aria-current': props.current ? 'page' : undefined,
        },
        attrs,
      ),
      // 组件（如 RouterLink）需要函数插槽，原生标签传函数也一样能渲染。
      { default: () => slots.default?.({ current: props.current }) },
    )
  },
})

/**
 * 当前页面，默认渲染为 `<span>`，带 `aria-current="page"`。
 *
 * 当前页不应该是可点击的链接 —— 点过去只会原地刷新，
 * 读屏用户也会误以为这是一个还没去过的地方。
 */
export const BreadcrumbPage = defineComponent({
  name: 'BreadcrumbPage',
  inheritAttrs: false,
  props: {
    /** 要渲染的 HTML 标签，默认值为 `span`。 */
    as: { type: String, default: 'span' },
  },
  setup(props, { slots, attrs }) {
    return () => h(
      props.as,
      mergeProps(
        {
          'data-unsc-breadcrumb-page': '',
          'aria-current': 'page',
        },
        attrs,
      ),
      slots.default?.(),
    )
  },
})

/**
 * 层级之间的分隔符，默认渲染为 `<li>`。
 *
 * 没有插槽内容时显示根节点 `separator` 的值（默认 `/`）。
 * 分隔符纯属装饰：带 `role="presentation"` 与 `aria-hidden`，
 * 读屏既不会读出「斜杠」，也不会把它算进列表项数。
 */
export const BreadcrumbSeparator = defineComponent({
  name: 'BreadcrumbSeparator',
  inheritAttrs: false,
  props: {
    /**
     * 要渲染的 HTML 标签，默认值为 `li`。
     *
     * 放在 `<BreadcrumbList />`（`<ol>`）里时必须是 `li`，否则 HTML 不合法；
     * 放在 `<BreadcrumbItem />` 内部时可以改成 `span`。
     */
    as: { type: String, default: 'li' },
  },
  setup(props, { slots, attrs }) {
    const api = useBreadcrumbContext()

    return () => h(
      props.as,
      mergeProps(
        {
          'data-unsc-breadcrumb-separator': '',
          'role': 'presentation',
          'aria-hidden': 'true',
        },
        attrs,
      ),
      slots.default ? slots.default() : (api?.separator.value ?? '/'),
    )
  },
})

/**
 * 折叠掉的中间层级的占位，默认渲染为 `<span>`，内容默认为 `…`。
 *
 * 本身对辅助技术隐藏。需要点击展开时，把它包在一个按钮里，
 * 并给按钮写 `aria-label`（例如「显示全部层级」）。
 */
export const BreadcrumbEllipsis = defineComponent({
  name: 'BreadcrumbEllipsis',
  inheritAttrs: false,
  props: {
    /** 要渲染的 HTML 标签，默认值为 `span`。 */
    as: { type: String, default: 'span' },
  },
  setup(props, { slots, attrs }) {
    return () => h(
      props.as,
      mergeProps(
        {
          'data-unsc-breadcrumb-ellipsis': '',
          'role': 'presentation',
          'aria-hidden': 'true',
        },
        attrs,
      ),
      slots.default ? slots.default() : '…',
    )
  },
})
