<script setup lang="ts">
import { Tab, TabList, TabPanel, TabPanels, Tabs } from '@unsc/components'

const folders = [
  { name: '源代码', files: ['App.vue', 'main.ts'] },
  { name: '文档', files: ['README.md', 'CHANGELOG.md'] },
  { name: '配置', files: ['vite.config.ts', 'tsconfig.json'] },
]
</script>

<template>
  <Tabs default-value="源代码" class="file-browser">
    <TabList aria-label="项目文件" class="folders">
      <Tab v-for="folder in folders" :key="folder.name" :value="folder.name">
        {{ folder.name }}
      </Tab>
    </TabList>
    <TabPanels>
      <TabPanel v-for="folder in folders" :key="folder.name" :value="folder.name">
        <ul>
          <li v-for="file in folder.files" :key="file">
            <span class="file-symbol" aria-hidden="true">&lt;/&gt;</span>
            {{ file }}
          </li>
        </ul>
      </TabPanel>
    </TabPanels>
  </Tabs>
</template>

<style scoped>
.file-browser {
  width: min(100%, 340px);
  border: 1px solid #cfdcd6;
  border-radius: 12px;
  background: white;
  box-shadow: 0 3px 5px #153b2a08, 0 10px 22px -10px #193c272f;
}
.folders { display: flex; gap: 4px; padding: 6px; margin: 10px; background: #f2f5f3; border-radius: 7px; }
.folders button { flex: 1; padding: 5px; border-radius: 4px; background: transparent; color: #59645e; font: inherit; font-size: 13px; cursor: pointer; }
.folders [data-state='active'] { background: white; color: #164d39; box-shadow: 0 1px 4px #153b2a24; font-weight: 600; }
ul { margin: 0; padding: 0 16px 8px; }
li { display: flex; align-items: center; gap: 11px; padding: 8px 0; font: 13px/1.4 ui-monospace, Consolas, monospace; }
li + li { border-top: 1px solid #edf0ee; }
.file-symbol { display: grid; place-items: center; width: 28px; height: 28px; border-radius: 6px; background: #e0f2e8; color: #27794f; font-size: 11px; }
li:nth-child(2) .file-symbol { background: #e8edfa; color: #4861a0; }
</style>
