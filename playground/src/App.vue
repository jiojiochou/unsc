<script setup lang="ts">
import { Tab, TabList, TabPanel, TabPanels, Tabs } from '@unsc/components'
import CheckboxDemo from './demos/checkbox-demo.vue'
import ModalDemo from './demos/modal-demo.vue'
import SelectDemo from './demos/select-demo.vue'
import TabsDemo from './demos/tabs-demo.vue'
</script>

<template>
  <!-- 顺便拿 Tabs 自己做这个演示切换器 -->
  <Tabs
    default-value="tabs"
    class="min-h-100vh w-100vw flex flex-col items-center gap-6 bg-gradient-to-r from-sky-400 to-blue-600 py-10"
  >
    <TabList aria-label="组件演示" class="nav">
      <Tab value="tabs" class="nav__tab">
        Tabs
      </Tab>
      <Tab value="modal" class="nav__tab">
        Modal
      </Tab>
      <Tab value="select" class="nav__tab">
        Select
      </Tab>
      <Tab value="checkbox" class="nav__tab">
        Checkbox
      </Tab>
    </TabList>

    <TabPanels class="w-full flex justify-center px-4">
      <TabPanel value="tabs" class="w-full flex justify-center">
        <TabsDemo />
      </TabPanel>
      <TabPanel value="modal" class="w-full flex justify-center">
        <ModalDemo />
      </TabPanel>
      <TabPanel value="select" class="w-full flex justify-center">
        <SelectDemo />
      </TabPanel>
      <TabPanel value="checkbox" class="w-full flex justify-center">
        <CheckboxDemo />
      </TabPanel>
    </TabPanels>
  </Tabs>
</template>

<style scoped>
.nav {
  display: flex;
  gap: 0.25rem;
  border-radius: 0.5rem;
  background: rgb(0 0 0 / 15%);
  padding: 0.25rem;
}

.nav__tab {
  border: none;
  border-radius: 0.375rem;
  background: none;
  padding: 0.375rem 1rem;
  font: inherit;
  font-size: 0.875rem;
  color: rgb(255 255 255 / 75%);
  cursor: pointer;
}

.nav__tab[data-state='active'] {
  background: rgb(255 255 255 / 90%);
  color: #1e3a8a;
  font-weight: 500;
}

.nav__tab:focus-visible {
  outline: 2px solid rgb(255 255 255 / 75%);
  outline-offset: 2px;
}
</style>
