# Modal

无样式（headless）对话框。组件只负责行为和语义 —— 焦点管理、键盘交互、ARIA、滚动锁 —— 不带任何 CSS。外观完全由你决定。

```vue
<script setup lang="ts">
import {
  Modal,
  ModalClose,
  ModalContent,
  ModalDescription,
  ModalOverlay,
  ModalPanel,
  ModalTitle,
} from '@unos/components'
import { ref } from 'vue'

const isOpen = ref(false)
</script>

<template>
  <button @click="isOpen = true">
    支付
  </button>

  <Modal v-model:open="isOpen" append-to="body" class="modal">
    <ModalOverlay class="modal__overlay" />
    <ModalPanel class="modal__panel">
      <ModalTitle>付款成功</ModalTitle>
      <ModalDescription>我们已经把订单详情发到你的邮箱。</ModalDescription>
      <ModalContent>……</ModalContent>
      <ModalClose>知道了</ModalClose>
    </ModalPanel>
  </Modal>
</template>
```

## 组成部件

| 组件 | 默认标签 | 说明 |
| --- | --- | --- |
| `Modal` | `div` | 根容器，`role="dialog"`。焦点陷阱、Escape、滚动锁都由它管 |
| `ModalOverlay` | `div` | 遮罩层。点击遮罩自身（不含子元素）关闭 |
| `ModalPanel` | `div` | 可见的弹窗主体 |
| `ModalTitle` | `h2` | 标题，自动接到根节点的 `aria-labelledby` |
| `ModalDescription` | `p` | 描述，自动接到根节点的 `aria-describedby` |
| `ModalContent` | `div` | 内容容器 |
| `ModalClose` | `button` | 关闭按钮 |

每个部件都接受 `as` prop 换标签，也都会把你传的 `class` / `style` / 任意属性合并到渲染出的元素上。

## Modal props

| Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `open` | `boolean` | `false` | 是否显示，配合 `v-model:open` |
| `id` | `string` | 自动生成 | 根节点 id |
| `as` | `string` | `'div'` | 根节点标签 |
| `appendTo` | `string` | `''` | Teleport 目标选择器，如 `"body"`。留空则原地渲染 |
| `unmount` | `boolean` | `true` | 关闭时从 DOM 移除。设为 `false` 保留节点（标记 `inert`），便于做 CSS 过渡 |
| `lockScroll` | `boolean` | `true` | 打开时锁定 body 滚动 |
| `inertBackground` | `boolean` | `true` | 打开时把弹窗以外的内容标记为 `aria-hidden` |
| `initialFocus` | `string` | `''` | 初始焦点元素的 CSS 选择器。留空则聚焦第一个可聚焦元素 |
| `closeOnEscape` | `boolean` | `true` | 按 Escape 关闭 |
| `closeOnOverlayClick` | `boolean` | `true` | 点击 `ModalOverlay` 关闭 |

事件：`update:open(value: boolean)`、`closed()`（每次真实的「打开 → 关闭」之后触发一次）。

## 写样式

### `data-state`

根节点和每个部件都带 `data-state="open" | "closed"`，直接用属性选择器就能写样式，不需要额外的 JS：

```css
.modal__panel {
  opacity: 0;
  transform: scale(0.95);
  transition: opacity 150ms, transform 150ms;
}

.modal__panel[data-state='open'] {
  opacity: 1;
  transform: scale(1);
}
```

原子化 CSS 同理（UnoCSS / Tailwind）：

```vue
<ModalPanel class="opacity-0 data-[state=open]:opacity-100 transition-opacity" />
```

> **过渡动画要配合 `:unmount="false"`。** 默认 `unmount` 为 `true`，关闭时节点直接从 DOM 移除，离场动画来不及播。想要进出场都有过渡，就保留节点：
>
> ```vue
> <Modal v-model:open="isOpen" :unmount="false" class="fade-modal">
>   <ModalOverlay class="fade-overlay" />
>   <ModalPanel class="fade-panel">…</ModalPanel>
> </Modal>
> ```
>
> ```css
> /* 根节点负责“能不能点到”，用 visibility 延迟到动画播完再消失 */
> .fade-modal {
>   visibility: hidden;
>   transition: visibility 0s linear 200ms;
> }
> .fade-modal[data-state='open'] {
>   visibility: visible;
>   transition-delay: 0s;
> }
>
> .fade-panel {
>   opacity: 0;
>   transform: translateY(8px) scale(0.96);
>   transition: opacity 200ms, transform 200ms;
> }
> .fade-panel[data-state='open'] {
>   opacity: 1;
>   transform: none;
> }
> ```
>
> 这个模式下组件**不会**替你隐藏元素 —— 它只加 `inert`（不可交互、不进无障碍树），视觉上的隐藏由你的 CSS 决定。用 `hidden` 属性的话就是 `display: none`，过渡根本没机会播。

### 定位标记属性

每个部件还会渲染一个标记属性（`data-unos-overlay`、`data-unos-panel`、`data-unos-title`、`data-unos-description`、`data-unos-content`、`data-unos-close`），可以用来写全局默认样式或在测试里定位。

### 插槽参数

默认插槽会拿到当前状态，需要按状态渲染不同内容时用得上：

```vue
<Modal v-model:open="isOpen" v-slot="{ open, close }">
  <ModalPanel>
    <span>{{ open ? '已打开' : '已关闭' }}</span>
    <button @click="close">
      关闭
    </button>
  </ModalPanel>
</Modal>
```

根组件的插槽参数是 `{ open, close }`，其余部件是 `{ open }`。

### 属性合并规则

组件用 `mergeProps` 合并你传入的属性：`class` / `style` 会拼接，事件处理器会**追加**而不是覆盖。所以你在 `Modal` 上写 `@keydown` 不会顶掉内置的焦点陷阱，两者都会执行。

### 用了 `appendTo` 就别用 `scoped`

指定 `appendTo` 时弹窗走 Teleport 渲染，不再是所在组件 subTree 的根节点，Vue 不会给它加 scoped 样式的 `data-v-*` 属性 —— `<style scoped>` 里的规则一条都不会生效（`:deep()` 也救不了，元素上压根没有那个属性）。请改用全局样式表、CSS Modules，或原子化 CSS。

## 键盘交互

| 按键 | 行为 |
| --- | --- |
| `Escape` | 关闭弹窗。嵌套时只有最上层的那个响应 |
| `Tab` | 在弹窗内循环，走到最后一个后回到第一个 |
| `Shift` + `Tab` | 反向循环 |
| `Enter` / `Space` | 触发 `ModalClose`（`as` 不是 `button` 时也支持） |

Escape 监听挂在 `document` 上，所以点过遮罩、焦点落回 `<body>` 之后按 Escape 依然有效。

## 无障碍

组件已经处理的部分：

- 根节点 `role="dialog"` + `aria-modal="true"`
- `ModalTitle` / `ModalDescription` 自动生成 id 并接到 `aria-labelledby` / `aria-describedby`；它们卸载时会注销，不会留下悬空引用
- 打开时把弹窗以外的内容标记为 `aria-hidden`，读屏软件的虚拟光标不会跑到背景里（`:inert-background="false"` 可关闭）
- 打开时把焦点移入弹窗，关闭后还原到触发元素
- 焦点被外部代码抢走时会拉回弹窗内

需要你自己保证的部分：

- **必须有可访问名称。** 要么放一个 `ModalTitle`，要么在 `Modal` 上写 `aria-label`。
- **图标类关闭按钮要写 `aria-label`。** `ModalClose` 默认不加 `aria-label`，因为那会覆盖「知道了」这类可见文字，导致语音控制失效（WCAG 2.5.3 Label in Name）。所以：

  ```vue
  <!-- 有可见文字：什么都不用加 -->
  <ModalClose>
    知道了
  </ModalClose>

  <!-- 纯图标：必须自己写 -->
  <ModalClose aria-label="关闭">
    <CloseIcon />
  </ModalClose>
  ```

## 嵌套弹窗

支持嵌套。内部维护了一个弹窗栈：Escape 只关最上层的那个；滚动锁是引用计数的，关掉内层弹窗不会提前解锁页面。
