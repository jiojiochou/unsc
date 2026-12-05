<script setup lang="ts">
import { Checkbox, CheckboxIndicator } from '@unsc/components'
</script>

<template>
  <label class="preference">
    <Checkbox default-checked class="check">
      <CheckboxIndicator aria-hidden="true">✓</CheckboxIndicator>
    </Checkbox>
    保存时自动格式化
  </label>
</template>

<style scoped>
.preference { display: flex; align-items: center; gap: 11px; padding: 20px; background: white; border: 1px solid #cfdcd6; border-radius: 10px; cursor: pointer; }
.check { display: grid; place-items: center; width: 21px; height: 21px; padding: 0; border: 1px solid #a6b8ad; border-radius: 5px; background: white; cursor: pointer; }
.check[data-state='checked'] { background: #205d46; border-color: #205d46; color: white; }
</style>
