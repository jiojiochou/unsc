<script setup lang="ts">
import { Modal, ModalClose, ModalDescription, ModalOverlay, ModalPanel, ModalTitle } from '@unsc/components'
import { ref } from 'vue'

const open = ref(false)
</script>

<template>
  <button class="file-info-action" @click="open = true">查看文件信息</button>
  <Modal v-model:open="open" append-to="body" class="file-dialog">
    <ModalOverlay class="backdrop" />
    <ModalPanel class="dialog-panel">
      <ModalTitle>文件信息</ModalTitle>
      <ModalDescription>App.vue 是这个 Vue 应用的根组件。</ModalDescription>
      <ModalClose class="file-info-action">关闭</ModalClose>
    </ModalPanel>
  </Modal>
</template>

<style>
.file-info-action { background: #205d46; color: white; font: inherit; padding: 9px 16px; border-radius: 7px; cursor: pointer; }
.file-dialog { position: fixed; inset: 0; z-index: 10; display: grid; place-items: center; }
.file-dialog .backdrop { position: absolute; inset: 0; background: #172c2366; }
.file-dialog .dialog-panel { position: relative; width: min(340px, 88vw); box-sizing: border-box; padding: 24px; background: white; border-radius: 12px; }
</style>
