<script setup lang="ts">
import { Select, SelectLabel, SelectOption, SelectOptions, SelectTrigger, SelectValue } from '@unsc/components'

const languages = ['Vue', 'TypeScript', 'JavaScript']
</script>

<template>
  <Select default-value="Vue" class="language-select">
    <SelectLabel>文件类型</SelectLabel>
    <SelectTrigger><SelectValue /> <span aria-hidden="true">⌄</span></SelectTrigger>
    <SelectOptions class="options">
      <SelectOption v-for="language in languages" :key="language" :value="language">
        {{ language }}
      </SelectOption>
    </SelectOptions>
  </Select>
</template>

<style scoped>
.language-select { position: relative; width: min(240px, 100%); font-size: 14px; }
button, .options { box-sizing: border-box; width: 100%; border: 1px solid #bdcfc4; border-radius: 7px; background: white; }
button { display: flex; justify-content: space-between; margin-top: 7px; padding: 10px 14px; font: inherit; cursor: pointer; }
.options { position: absolute; z-index: 1; top: 100%; margin-top: 3px; padding: 4px; box-shadow: 0 4px 12px #14372615; }
[role='option'] { padding: 5px 8px; border-radius: 3px; cursor: pointer; }
[data-active] { background: #e5f2eb; }
</style>
