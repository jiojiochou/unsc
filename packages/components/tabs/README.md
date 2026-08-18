# Tabs

无样式（headless）标签页。组件只负责行为和语义 —— 键盘导航、漫游 tabindex、ARIA 连接 —— 不带任何 CSS。外观完全由你决定。

```vue
<script setup lang="ts">
import { Tab, TabList, TabPanel, TabPanels, Tabs } from '@unos/components'
import { ref } from 'vue'

const active = ref('account')
</script>

<template>
  <Tabs v-model="active" class="tabs">
    <TabList class="tabs__list">
      <Tab value="account" class="tabs__tab">
        账户
      </Tab>
      <Tab value="password" class="tabs__tab">
        密码
      </Tab>
    </TabList>

    <TabPanels>
      <TabPanel value="account">
        账户设置……
      </TabPanel>
      <TabPanel value="password">
        修改密码……
      </TabPanel>
    </TabPanels>
  </Tabs>
</template>
```

`<Tab />` 和 `<TabPanel />` 通过 `value` 配对，值相同即为一组。

## 组成部件

| 组件 | 默认标签 | 说明 |
| --- | --- | --- |
| `Tabs` | `div` | 根容器。选中状态、键盘导航策略都由它管 |
| `TabList` | `div` | 标签容器，`role="tablist"` |
| `Tab` | `button` | 单个标签，`role="tab"` |
| `TabPanels` | `div` | 面板容器。纯布局用，可省略 |
| `TabPanel` | `div` | 单个面板，`role="tabpanel"` |

每个部件都接受 `as` prop 换标签，也都会把你传的 `class` / `style` / 任意属性合并到渲染出的元素上。

## Tabs props

| Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `modelValue` | `string \| number` | — | 当前选中的标签，配合 `v-model` |
| `defaultValue` | `string \| number` | — | 非受控模式下的初始选中项。留空则选中第一个标签 |
| `as` | `string` | `'div'` | 根节点标签 |
| `orientation` | `'horizontal' \| 'vertical'` | `'horizontal'` | 排列方向，决定用哪组方向键导航 |
| `activationMode` | `'automatic' \| 'manual'` | `'automatic'` | 方向键是否同时切换面板 |
| `loop` | `boolean` | `true` | 方向键走到两端时绕回另一端 |
| `unmount` | `boolean` | `true` | 未选中的面板从 DOM 移除 |

事件：`update:modelValue(value)`、`change(value)`。

`Tab` 额外接受 `value`（必填）和 `disabled`；`TabPanel` 接受 `value`（必填）。

### 受控与非受控

传了 `v-model` 就是受控模式，选中状态完全由你的 ref 决定；不传则组件自己维护，用 `default-value` 指定初始值。两种模式都会触发 `change`。

### 自动 vs 手动激活

默认 `automatic`：方向键移动焦点的同时切换面板，符合 WAI-ARIA 对标签页的推荐。面板内容需要请求接口时改用 `manual` —— 方向键只移动焦点，按 Enter / Space 或点击才真正切换，避免路过的标签也触发加载。

```vue
<Tabs activation-mode="manual">
```

## 写样式

### `data-state`

`Tab` 和 `TabPanel` 都带 `data-state="active" | "inactive"`，直接用属性选择器就能写样式，不需要额外的 JS：

```css
.tabs__tab {
  color: #6b7280;
  border-bottom: 2px solid transparent;
}

.tabs__tab[data-state='active'] {
  color: #111827;
  border-bottom-color: currentColor;
}

.tabs__tab[data-disabled] {
  opacity: 0.5;
  cursor: not-allowed;
}
```

原子化 CSS 同理（UnoCSS / Tailwind）：

```vue
<Tab value="account" class="text-gray-500 data-[state=active]:text-gray-900" />
```

根节点、`TabList`、`TabPanels`、`Tab`、`TabPanel` 上还有 `data-orientation="horizontal" | "vertical"`，方便一套样式适配两种排列方向。

### 保留面板状态

默认 `unmount` 为 `true`，未选中的面板直接从 DOM 移除，面板里的表单输入、滚动位置也随之丢失。想保留就设 `:unmount="false"`：

```vue
<Tabs :unmount="false">
```

此时所有面板都留在 DOM 中，未选中的那些标记 `hidden` 并带上 `data-state="inactive"`。注意 `hidden` 等同于 `display: none`，需要面板做进出场过渡的话，用 CSS 覆盖掉它：

```css
[data-unos-tab-panel][hidden] {
  display: block;
  opacity: 0;
  pointer-events: none;
  transition: opacity 150ms;
}
```

### 定位标记属性

每个部件还会渲染一个标记属性（`data-unos-tabs`、`data-unos-tab-list`、`data-unos-tab`、`data-unos-tab-panels`、`data-unos-tab-panel`），可以用来写全局默认样式或在测试里定位。

### 插槽参数

默认插槽会拿到当前状态，需要按状态渲染不同内容时用得上：

```vue
<Tab v-slot="{ selected }" value="account">
  <CheckIcon v-if="selected" />
  账户
</Tab>
```

根组件的插槽参数是 `{ selected, select }`，`Tab` 是 `{ selected, disabled }`，其余部件是 `{ selected }`。

### 属性合并规则

组件用 `mergeProps` 合并你传入的属性：`class` / `style` 会拼接，事件处理器会**追加**而不是覆盖。所以你在 `Tab` 上写 `@click` 不会顶掉内置的切换逻辑，两者都会执行。

## 键盘交互

以横向排列为例（纵向时换成 `ArrowUp` / `ArrowDown`）：

| 按键 | 行为 |
| --- | --- |
| `ArrowLeft` / `ArrowRight` | 在标签之间移动焦点，默认同时切换面板 |
| `Home` / `End` | 跳到第一个 / 最后一个标签 |
| `Enter` / `Space` | 选中当前聚焦的标签（手动模式下必需） |
| `Tab` | 离开标签组，进入面板 |

整组标签使用**漫游 tabindex**：在 Tab 序列中只占一个位置，只有选中的那个能被 Tab 选中。进入标签组后改用方向键切换，再按 Tab 就直接跳到面板 —— 标签很多时不必逐个 Tab 过去。

方向键会跳过禁用的标签，也会跳过被 CSS 隐藏的标签（响应式布局里折叠掉的那些）。

## 无障碍

组件已经处理的部分：

- `role="tablist"` / `role="tab"` / `role="tabpanel"` 与 `aria-orientation`
- `Tab` 与 `TabPanel` 自动生成 id 并互相接到 `aria-controls` / `aria-labelledby`；它们卸载时会注销，不会留下悬空引用
- 漫游 tabindex，符合 WAI-ARIA Authoring Practices
- 面板本身带 `tabindex="0"`：内容里没有可聚焦元素时，键盘用户仍能 Tab 进来阅读
- 禁用的标签用 `aria-disabled` 而不是原生 `disabled`。原生 `disabled` 会让元素无法聚焦，读屏用户走不到它，也就不知道这里还有个标签

需要你自己保证的部分：

- **`TabList` 最好有可访问名称。** 页面上有多组标签页时，给每个 `TabList` 写 `aria-label`，读屏用户才能区分。
- **纯图标标签要写 `aria-label`。**

## 动态标签

支持 `v-for` 动态增删标签：

```vue
<TabList>
  <Tab v-for="item in items" :key="item.id" :value="item.id">
    {{ item.label }}
  </Tab>
</TabList>
```

标签始终按文档顺序参与键盘导航，中途插入的也不例外。选中的标签被移除、或变成 `disabled` 时，会自动回退到第一个可用标签 —— 否则整组标签都会退出 Tab 序列，键盘用户再也进不来。
