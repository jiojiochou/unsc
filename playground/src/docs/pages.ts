import TabsDemo from '../demos/tabs-demo.vue'
import ModalDemo from '../demos/modal-demo.vue'
import SelectDemo from '../demos/select-demo.vue'
import CheckboxDemo from '../demos/checkbox-demo.vue'
import TabsPreview from './TabsPreview.vue'
import ModalPreview from './ModalPreview.vue'
import SelectPreview from './SelectPreview.vue'
import CheckboxPreview from './CheckboxPreview.vue'
import tabsSource from './TabsPreview.vue?raw'
import modalSource from './ModalPreview.vue?raw'
import selectSource from './SelectPreview.vue?raw'
import checkboxSource from './CheckboxPreview.vue?raw'

export const pages = {
  tabs: {
    name: 'Tabs', label: '标签页',
    description: '将相关内容分成多个面板，通过标签切换当前显示的内容。',
    preview: TabsPreview, source: tabsSource, demo: TabsDemo,
    keys: ['←', '→'], keyHint: '切换标签',
    anatomyHint: '为标签和面板设置相同的 value，将它们一一对应。',
    anatomy: '<Tabs default-value="files">\n  <TabList aria-label="工作区">\n    <Tab value="files">文件</Tab>\n    <Tab value="history">历史</Tab>\n  </TabList>\n  <TabPanels>\n    <TabPanel value="files">项目文件</TabPanel>\n    <TabPanel value="history">最近的修改</TabPanel>\n  </TabPanels>\n</Tabs>',
    props: [
      ['v-model', 'string | number', '绑定当前选中标签的值。'],
      ['default-value', 'string | number', '指定初始标签，省略时选中第一个可用标签。'],
      ['orientation', "'horizontal' | 'vertical'", '控制排列方向及对应的方向键，默认横向。'],
      ['activation-mode', "'automatic' | 'manual'", '控制焦点移动时是否激活标签，默认自动激活。'],
      ['unmount', 'boolean', '默认卸载隐藏面板，设为 false 可保留面板状态。'],
    ],
  },
  modal: {
    name: 'Modal', label: '对话框',
    description: '在当前页面上打开对话框，处理需要用户专注完成的操作。',
    preview: ModalPreview, source: modalSource, demo: ModalDemo,
    keys: ['Esc'], keyHint: '关闭对话框',
    anatomyHint: '用 v-model:open 控制显示状态，用 ModalTitle 为对话框提供可访问名称。',
    anatomy: '<Modal v-model:open="open" append-to="body">\n  <ModalOverlay />\n  <ModalPanel>\n    <ModalTitle>文件信息</ModalTitle>\n    <ModalDescription>查看当前文件的详情。</ModalDescription>\n    <ModalClose>关闭</ModalClose>\n  </ModalPanel>\n</Modal>',
    props: [
      ['v-model:open', 'boolean', '控制弹窗是否打开，默认关闭。'],
      ['append-to', 'string', '将弹窗挂载到选择器指定的元素。'],
      ['initial-focus', 'string', '指定打开后首先接收焦点的内部元素。'],
      ['close-on-escape', 'boolean', '默认允许按 Esc 关闭最上层弹窗。'],
    ],
  },
  select: {
    name: 'Select', label: '选择器',
    description: '展开选项列表，通过鼠标或键盘选择一个或多个值。',
    preview: SelectPreview, source: selectSource, demo: SelectDemo,
    keys: ['↑', '↓'], keyHint: '移动高亮选项',
    anatomyHint: '用 SelectTrigger 打开列表，SelectValue 会回显当前选择。',
    anatomy: '<Select default-value="Vue">\n  <SelectLabel>文件类型</SelectLabel>\n  <SelectTrigger><SelectValue /></SelectTrigger>\n  <SelectOptions>\n    <SelectOption value="Vue">Vue</SelectOption>\n  </SelectOptions>\n</Select>',
    props: [
      ['v-model', 'string | number | array', '绑定选中值，多选时使用数组。'],
      ['multiple', 'boolean', '允许同时选择多项，默认关闭。'],
      ['v-model:open', 'boolean', '控制选项列表的展开状态。'],
      ['placeholder', 'string', '指定没有选中项时的提示文字。'],
    ],
  },
  checkbox: {
    name: 'Checkbox', label: '复选框',
    description: '切换单个选项的勾选状态，或将多个复选框组合为一组。',
    preview: CheckboxPreview, source: checkboxSource, demo: CheckboxDemo,
    keys: ['Space'], keyHint: '切换勾选状态',
    anatomyHint: '用 label 关联选项文字，CheckboxIndicator 会随勾选状态显示。',
    anatomy: '<label>\n  <Checkbox default-checked>\n    <CheckboxIndicator>✓</CheckboxIndicator>\n  </Checkbox>\n  保存时自动格式化\n</label>',
    props: [
      ['v-model', "boolean | 'indeterminate'", '绑定当前状态，支持部分选中。'],
      ['default-checked', "boolean | 'indeterminate'", '指定初始状态，默认未选中。'],
      ['name', 'string', '设置表单提交时的字段名。'],
      ['required', 'boolean', '要求独立复选框在表单提交前勾选。'],
    ],
  },
} as const

export type PageId = keyof typeof pages
