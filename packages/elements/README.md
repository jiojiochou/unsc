# @unos/elements

`@unos/components` 中 Modal / Select / Tabs 的 **Web Component 版本**。零依赖、不依赖任何框架，原生 HTML、Vue、React、Svelte 里都能直接用。

和 Vue 版一样是无样式（headless）的：组件只负责行为和语义 —— 键盘交互、焦点管理、ARIA 连接 —— 不带任何 CSS。所有部件都渲染在 **light DOM** 里（不用 Shadow DOM），你的全局样式、原子化 CSS 都能直接选中它们。

## 注册

```ts
// 方式二：手动注册（可传入自定义的 CustomElementRegistry）
import { defineUnosElements } from '@unos/elements'

// 方式一：副作用入口，注册全部 <unos-*> 元素
import '@unos/elements/define'

defineUnosElements()
```

重复调用是安全的，已注册的标签会跳过。

## 和 Vue 版的对照

| Vue 版 | Web Component 版 |
| --- | --- |
| `v-model` / `modelValue` | `value` 属性（初始值）+ `.value` 属性访问器 + `change` 事件 |
| `v-model:open` | `open` 属性 / `.open` + 可取消的 `openchange` 事件 |
| 默认为 `true` 的布尔 prop | 写成 `xxx="false"` 才关闭（HTML 布尔属性没法表达「关」） |
| `as` prop | 不需要 —— 部件本身就是元素，需要原生语义时看各组件的说明 |
| 插槽参数 | 用 `data-state` / `data-active` 等属性写 CSS，或监听事件 |
| `unmount` | 不支持移除节点；收起的部分标记 `hidden`（Modal 还可用 `animated`） |

`data-state`、`data-active`、`data-disabled`、`data-placeholder`、`data-orientation` 的取值和 Vue 版完全一致，样式可以共用。

---

## Tabs

```html
<unos-tabs value="account">
  <unos-tab-list aria-label="设置">
    <unos-tab value="account">账户</unos-tab>
    <unos-tab value="password">密码</unos-tab>
  </unos-tab-list>
  <unos-tab-panels>
    <unos-tab-panel value="account">账户设置……</unos-tab-panel>
    <unos-tab-panel value="password">修改密码……</unos-tab-panel>
  </unos-tab-panels>
</unos-tabs>
```

| 元素 | 说明 |
| --- | --- |
| `<unos-tabs>` | 根容器 |
| `<unos-tab-list>` | `role="tablist"` |
| `<unos-tab>` | `role="tab"`。属性：`value`（必填）、`disabled` |
| `<unos-tab-panels>` | 纯布局容器，可省略 |
| `<unos-tab-panel>` | `role="tabpanel"`。属性：`value`（必填） |

`<unos-tabs>` 属性：

| 属性 | 默认值 | 说明 |
| --- | --- | --- |
| `value` | 第一个可用标签 | 选中项。用户切换后会反射回这个属性 |
| `orientation` | `horizontal` | `vertical` 时改用上下方向键 |
| `activation-mode` | `automatic` | `manual` 时方向键只移动焦点，Enter / Space / 点击才切换 |
| `loop` | `true` | `loop="false"` 时方向键停在两端 |

事件：`change`，`event.detail.value` 为新选中的值。方法：`select(value)`。

未选中的面板带 `hidden` 和 `data-state="inactive"`。选中的标签被禁用或移除时自动回退到第一个可用标签。

## Select

```html
<unos-select value="bj" placeholder="选择城市" name="city">
  <unos-select-label>城市</unos-select-label>
  <unos-select-trigger>
    <unos-select-value></unos-select-value>
  </unos-select-trigger>
  <unos-select-options>
    <unos-select-option value="bj">北京</unos-select-option>
    <unos-select-option value="sh">上海</unos-select-option>
  </unos-select-options>
</unos-select>
```

| 元素 | 说明 |
| --- | --- |
| `<unos-select>` | 根容器 |
| `<unos-select-trigger>` | `role="combobox"`，焦点始终在它上面 |
| `<unos-select-value>` | 回显选中项。属性：`placeholder`、`separator`（多选分隔符，默认 `", "`） |
| `<unos-select-options>` | `role="listbox"`，收起时带 `hidden` |
| `<unos-select-option>` | `role="option"`。属性：`value`（必填）、`disabled`、`label` |
| `<unos-select-label>` | 可见标签，接到 `aria-labelledby`，点击聚焦触发器 |
| `<unos-select-group>` | `role="group"` |
| `<unos-select-group-label>` | 分组标题 |

`<unos-select>` 属性：

| 属性 | 默认值 | 说明 |
| --- | --- | --- |
| `value` | — | 选中值。多选时用逗号分隔：`value="bj,sh"` |
| `multiple` | — | 多选，`.value` 变为数组 |
| `open` | — | 是否展开 |
| `disabled` | — | 禁用，同时收起浮层 |
| `placeholder` | `''` | 未选中时的占位文字 |
| `name` | — | 写了就参与原生 `<form>` 提交（多选时提交多个同名字段），支持表单 reset |
| `close-on-select` | 单选 `true` / 多选 `false` | 选中后是否收起 |
| `close-on-escape` | `true` | Escape 收起 |
| `close-on-click-outside` | `true` | 点击外部收起 |
| `loop` | `true` | 方向键两端绕回 |
| `typeahead-timeout` | `500` | 首字母跳转的按键间隔（毫秒） |

JS 属性：`.value`（单选为 `string | null`，多选为 `string[]`）、`.open`、`.selectedLabels`、`.formatValue`。

```js
// 自定义回显，例如多选时显示「已选 3 项」
select.formatValue = (labels, values) => `已选 ${labels.length} 项`
```

事件：

- `change` —— `detail.value` 为新值
- `openchange` —— `detail.open` 为即将切换到的状态，**可 `preventDefault()` 阻止**

方法：`setOpen(open)`、`select(value)`。

键盘交互、首字母跳转、「展开时高亮落在已选中项」等行为与 Vue 版一致，见 `packages/components/select/README.md`。组件不做浮层定位，和 Vue 版一样自己写 `position: absolute` 或交给定位库。

## Modal

```html
<button onclick="document.querySelector('#pay').show()">支付</button>

<unos-modal id="pay">
  <unos-modal-overlay></unos-modal-overlay>
  <unos-modal-panel>
    <unos-modal-title>付款成功</unos-modal-title>
    <unos-modal-description>我们已经把订单详情发到你的邮箱。</unos-modal-description>
    <unos-modal-content>……</unos-modal-content>
    <unos-modal-close>知道了</unos-modal-close>
  </unos-modal-panel>
</unos-modal>
```

| 元素 | 说明 |
| --- | --- |
| `<unos-modal>` | 根节点，`role="dialog"` + `aria-modal="true"` |
| `<unos-modal-overlay>` | 遮罩，点击遮罩自身（不含子元素）关闭 |
| `<unos-modal-panel>` | 弹窗主体 |
| `<unos-modal-title>` | 自动接到 `aria-labelledby` |
| `<unos-modal-description>` | 自动接到 `aria-describedby` |
| `<unos-modal-content>` | 内容容器 |
| `<unos-modal-close>` | `role="button"`，支持 Enter / Space |

想用原生 `<button>` 当关闭按钮，在弹窗内任意元素上写 `data-modal-close` 即可：

```html
<button data-modal-close aria-label="关闭"><svg>…</svg></button>
```

`<unos-modal>` 属性：

| 属性 | 默认值 | 说明 |
| --- | --- | --- |
| `open` | — | 是否打开 |
| `animated` | — | 关闭时只加 `inert` 不加 `hidden`，可见性交给你的 CSS 过渡（相当于 Vue 版的 `:unmount="false"`） |
| `initial-focus` | — | 初始焦点元素的 CSS 选择器，留空则聚焦第一个可聚焦元素 |
| `lock-scroll` | `true` | 打开时锁定 body 滚动 |
| `inert-background` | `true` | 打开时把弹窗以外的内容标记 `aria-hidden` |
| `close-on-escape` | `true` | Escape 关闭 |
| `close-on-overlay-click` | `true` | 点击遮罩关闭 |

事件：

- `openchange` —— `detail.open`，可 `preventDefault()` 阻止
- `closed` —— 每次真实的「打开 → 关闭」之后触发一次

方法：`show()`、`close()`、`setOpen(open)`。

焦点陷阱、关闭后还原焦点、嵌套弹窗栈（Escape 只关最上层）、引用计数的滚动锁都和 Vue 版一致。放在弹窗里的 `<unos-select>` 展开时，Escape 先收起浮层，再按一次才关弹窗。

过渡动画示例：

```css
unos-modal[animated] {
  visibility: hidden;
  transition: visibility 0s linear 200ms;
}
unos-modal[animated][data-state='open'] {
  visibility: visible;
  transition-delay: 0s;
}
unos-modal-panel {
  opacity: 0;
  transform: translateY(8px) scale(0.96);
  transition: opacity 200ms, transform 200ms;
}
unos-modal-panel[data-state='open'] {
  opacity: 1;
  transform: none;
}
```

---

## 在框架里使用

**Vue**：告诉编译器 `unos-` 开头的是自定义元素：

```ts
// vite.config.ts
vue({
  template: { compilerOptions: { isCustomElement: tag => tag.startsWith('unos-') } },
})
```

```vue
<unos-select :value="city" @change="city = $event.detail.value">
…
</unos-select>
```

**React 19+** 原生支持自定义元素的属性和事件；更早的版本需要用 `ref` 设置 `.value` 并 `addEventListener('change', …)`。

## 和 Vue 版的差异

- 没有 Teleport（`appendTo`）。需要的话自己把 `<unos-modal>` 放在 `<body>` 下。Select 的浮层必须留在 `<unos-select>` 内部，移到外面后组件就找不到它了。
- 没有 `unmount`：收起 / 未选中的部分始终留在 DOM 中并标记 `hidden`。
- Select 新增原生表单支持（`name`、表单 reset）。
- `openchange` 事件可取消，Vue 版没有对应能力。

## 测试

```bash
pnpm vitest run packages/elements
```
