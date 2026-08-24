# Select

无样式（headless）下拉选择器。组件只负责行为和语义 —— 键盘导航、首字母跳转、ARIA 连接 —— 不带任何 CSS，也不负责浮层定位。外观完全由你决定。

```vue
<script setup lang="ts">
import { Select, SelectOption, SelectOptions, SelectTrigger, SelectValue } from '@unos/components'
import { ref } from 'vue'

const city = ref('bj')
</script>

<template>
  <Select v-model="city" placeholder="选择城市" class="select">
    <SelectTrigger class="select__trigger">
      <SelectValue />
    </SelectTrigger>

    <SelectOptions class="select__options">
      <SelectOption value="bj" class="select__option">
        北京
      </SelectOption>
      <SelectOption value="sh" class="select__option">
        上海
      </SelectOption>
    </SelectOptions>
  </Select>
</template>
```

## 组成部件

| 组件 | 默认标签 | 说明 |
| --- | --- | --- |
| `Select` | `div` | 根容器。选中状态、展开状态、键盘策略都由它管 |
| `SelectTrigger` | `button` | 打开浮层的按钮，`role="combobox"` |
| `SelectValue` | `span` | 显示选中项的文字，未选中时显示占位文字 |
| `SelectOptions` | `div` | 选项列表浮层，`role="listbox"` |
| `SelectOption` | `div` | 单个选项，`role="option"` |
| `SelectLabel` | `span` | 选择器的可见标签，接到 `aria-labelledby` |
| `SelectGroup` | `div` | 一组相关选项，`role="group"` |
| `SelectGroupLabel` | `div` | 分组标题，接到分组的 `aria-labelledby` |

每个部件都接受 `as` prop 换标签，也都会把你传的 `class` / `style` / 任意属性合并到渲染出的元素上。

`SelectOptions` 默认渲染成 `div` 而不是 `ul`：语义已经由 `role="listbox"` 承担，而分组时 `SelectGroup` 要嵌在里面，`li` 套 `li` 属于无效嵌套。想用列表标签就自己写 `as="ul"` + `as="li"`。

## Select props

| Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `modelValue` | `string \| number \| array` | — | 当前选中的值，配合 `v-model`。多选时是数组 |
| `defaultValue` | `string \| number \| array` | — | 非受控模式下的初始值 |
| `multiple` | `boolean` | `false` | 允许选中多项，选中值变为数组 |
| `open` | `boolean` | — | 浮层是否展开，配合 `v-model:open`。不传则组件自己维护 |
| `disabled` | `boolean` | `false` | 禁用整个选择器 |
| `placeholder` | `string` | `''` | 未选中时 `SelectValue` 显示的文字 |
| `closeOnSelect` | `boolean` | 单选 `true` / 多选 `false` | 选中后是否收起浮层 |
| `closeOnEscape` | `boolean` | `true` | 按 Escape 收起 |
| `closeOnClickOutside` | `boolean` | `true` | 点击组件外部收起 |
| `unmount` | `boolean` | `true` | 收起时把浮层从 DOM 移除 |
| `loop` | `boolean` | `true` | 方向键走到两端时绕回另一端 |
| `typeaheadTimeout` | `number` | `500` | 首字母跳转的按键间隔（毫秒） |
| `as` | `string` | `'div'` | 根节点标签 |

事件：`update:modelValue(value)`、`update:open(open)`、`change(value)`。

`SelectOption` 接受 `value`（必填）、`disabled` 和 `label`；`SelectValue` 接受 `placeholder` 和 `separator`。

### 受控与非受控

选中状态和展开状态各自独立判断：传了 `v-model` 就由你的 ref 决定选中项，传了 `v-model:open` 就由你控制展开。两者可以只受控其中一个。

```vue
<!-- 选中受控，展开交给组件 -->
<Select v-model="city">

<!-- 两个都受控 -->
<Select v-model="city" v-model:open="isOpen">
```

### 多选

`multiple` 让 `modelValue` 变成数组，点击选项在选中 / 取消之间切换。此时默认不收起浮层 —— 连着选好几项时，每选一次就关掉反而碍事。想改就传 `:close-on-select="true"`。

```vue
<Select v-model="cities" multiple>
```

### 选项文字从哪来

`SelectValue` 要显示的文字默认从 `SelectOption` 的插槽内容里自动提取，并且**在选项卸载后依然可读** —— 浮层收起时选项并不在 DOM 中，但触发器还得显示当前选中的是什么。

插槽内容不是纯文本时（比如只有图标，或者文字混在一堆元素里），用 `label` prop 显式指定：

```vue
<SelectOption value="bj" label="北京">
  <CityIcon /> 北京 <span class="badge">首都</span>
</SelectOption>
```

`label` 同时也是首字母跳转匹配的依据。

## 写样式

### `data-state` 与 `data-active`

**高亮**（键盘走到哪了）和**选中**（当前的值是什么）是两件独立的事，分别用不同的属性表达 —— 这样鼠标划过和已选项可以是两种视觉效果：

```css
/* 选中的项 */
.select__option[data-state='selected'] {
  font-weight: 600;
}

/* 键盘 / 鼠标高亮的项 */
.select__option[data-active] {
  background: #eff6ff;
}

.select__option[data-disabled] {
  opacity: 0.5;
  cursor: not-allowed;
}
```

根节点、触发器、浮层上则是 `data-state="open" | "closed"`：

```css
.select__options[data-state='closed'] {
  display: none;
}

.select__trigger[data-state='open'] .select__arrow {
  transform: rotate(180deg);
}
```

原子化 CSS 同理（UnoCSS / Tailwind）：

```vue
<SelectOption value="bj" class="data-[active]:bg-blue-50 data-[state=selected]:font-semibold" />
```

未选中时触发器和 `SelectValue` 上还有 `data-placeholder`，用来把占位文字调淡：

```css
.select__trigger[data-placeholder] {
  color: #9ca3af;
}
```

### 浮层定位

组件不管定位。最省事的做法是给根节点 `position: relative`，浮层绝对定位：

```css
.select {
  position: relative;
}

.select__options {
  position: absolute;
  top: calc(100% + 4px);
  left: 0;
  width: 100%;
  z-index: 10;
}
```

需要跟随滚动、自动翻转的话，把 `SelectOptions` 交给 Floating UI / `@vueuse/core` 的 `useFloating` 之类的定位库。浮层被 Teleport 传送出去也没问题 —— 「点击是否在组件外部」是靠浮层元素本身判断的，不依赖 DOM 层级。

### 保留浮层状态

默认 `unmount` 为 `true`，收起时浮层整个从 DOM 移除，滚动位置也随之丢失。想保留就设 `:unmount="false"`：

```vue
<Select :unmount="false">
```

此时浮层留在 DOM 中，收起时标记 `hidden` 并带上 `data-state="closed"`。注意 `hidden` 等同于 `display: none`，需要过渡动画的话用 CSS 覆盖掉它：

```css
[data-unos-select-options][hidden] {
  display: block;
  opacity: 0;
  pointer-events: none;
  transition: opacity 150ms;
}
```

### 定位标记属性

每个部件还会渲染一个标记属性（`data-unos-select`、`data-unos-select-trigger`、`data-unos-select-value`、`data-unos-select-options`、`data-unos-select-option`、`data-unos-select-label`、`data-unos-select-group`、`data-unos-select-group-label`），可以用来写全局默认样式或在测试里定位。

### 插槽参数

默认插槽会拿到当前状态：

| 组件 | 插槽参数 |
| --- | --- |
| `Select` | `{ open, selected, disabled, select, setOpen }` |
| `SelectTrigger` | `{ open, disabled }` |
| `SelectValue` | `{ selected, label, labels, placeholder }` |
| `SelectOptions` | `{ open }` |
| `SelectOption` | `{ selected, active, disabled }` |

`SelectValue` 的插槽用来自定义回显 —— 比如多选时显示「已选 3 项」，而不是把所有名字连起来：

```vue
<SelectValue v-slot="{ labels, placeholder }">
  {{ labels.length ? `已选 ${labels.length} 项` : placeholder }}
</SelectValue>
```

`SelectOption` 的插槽用来按状态渲染，例如给选中项加个勾：

```vue
<SelectOption v-slot="{ selected }" value="bj">
  北京
  <CheckIcon v-if="selected" />
</SelectOption>
```

### 属性合并规则

组件用 `mergeProps` 合并你传入的属性：`class` / `style` 会拼接，事件处理器会**追加**而不是覆盖。所以你在 `SelectTrigger` 上写 `@click` 不会顶掉内置的展开逻辑，两者都会执行。

## 键盘交互

| 按键 | 行为 |
| --- | --- |
| `Enter` / `Space` | 收起时展开；展开时选中当前高亮项 |
| `ArrowDown` / `ArrowUp` | 收起时展开；展开时上下移动高亮 |
| `Alt` + `ArrowDown` / `ArrowUp` | 展开 / 收起，不移动高亮 |
| `Home` / `End` | 跳到第一个 / 最后一个选项 |
| 字母、数字 | 首字母跳转到匹配的选项 |
| `Escape` | 收起浮层 |
| `Tab` | 收起浮层，焦点照常离开 |

方向键会跳过禁用的选项，也会跳过被 CSS 隐藏的选项（比如被搜索框过滤掉的那些）。

展开时高亮会落在**已选中的项**上，方向键从当前值继续走；没有选中值时才落在首尾。所以选了「广州」的人按 ↓ 是看到列表并停在广州，而不是直接被推到下一项。

### 嵌在 Modal 里

放在 `<Modal />` 中可以直接用。浮层展开时按 Escape 只收起浮层，弹窗保持打开 —— 再按一次才轮到弹窗。这是符合直觉的顺序：Escape 总是先关掉最上面那一层。

### 首字母跳转

连续按键会累积成一个查询串：按 `s` 跳到「上海」，紧接着按 `h`（构成 `sh`）继续在「上海」附近匹配。停顿超过 `typeaheadTimeout` 后重新开始一个新的查询串。

同一个字母连按则视为在候选项之间循环 —— 连按三次 `b` 会依次经过所有 b 开头的选项，和原生 `<select>` 的行为一致。

匹配的依据是选项的纯文本（或 `label` prop）。没有命中任何选项时不会阻止按键的默认行为，浏览器的原生快捷键照常工作。

## 无障碍

组件已经处理的部分：

- `role="combobox"` / `role="listbox"` / `role="option"` 与 `aria-expanded`、`aria-haspopup`、`aria-selected`、`aria-multiselectable`
- **焦点始终留在触发器上**。浮层展开后焦点不会移到选项上，高亮项通过 `aria-activedescendant` 告知读屏软件 —— 这是 WAI-ARIA 对 listbox 型 combobox 的推荐做法，Tab 的行为也因此和原生 `<select>` 一致，不需要在关闭时还原焦点
- 触发器、浮层、选项自动生成 id 并互相连接；它们卸载时会注销，不会留下悬空引用。默认收起时浮层不在 DOM 中，此时 `aria-controls` 会被摘掉而不是指向一个不存在的 id
- 禁用的选项用 `aria-disabled` 而不是原生 `disabled`。原生 `disabled` 会让元素无法聚焦，读屏用户走不到它，也就不知道这里还有个选项
- 分组通过 `aria-labelledby` 接到自己的标题

需要你自己保证的部分：

- **选择器要有可访问名称。** 用 `SelectLabel`，或者给 `SelectTrigger` 写 `aria-label`。
- **浮层要能滚动。** 选项很多时给它 `max-height` + `overflow: auto`，否则会溢出屏幕。组件不做滚动跟随，需要的话在 `SelectOption` 上根据 `data-active` 自己调 `scrollIntoView`。

## 动态选项

支持 `v-for` 动态增删选项：

```vue
<SelectOptions>
  <SelectOption v-for="item in items" :key="item.id" :value="item.id">
    {{ item.name }}
  </SelectOption>
</SelectOptions>
```

选项始终按文档顺序参与键盘导航，中途插入的也不例外。选项文字变化后 `SelectValue` 会跟着更新。

选中值对应的选项被移除时，选中值**保持不变** —— 这一点和 `Tabs` 不同：标签页必须始终有一个选中项（否则整组标签会退出 Tab 序列），而选择器的值是数据，异步加载选项时它常常先于选项存在。此时 `SelectValue` 会回退到显示值本身。
