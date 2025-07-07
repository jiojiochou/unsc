<script setup lang="ts">
import { Dialog, DialogOverlay, DialogPanel, DialogTitle } from '@unsc/components'
import { defineProps } from 'vue'

const props = defineProps({
  open: {
    type: Boolean,
    default: false,
  },
})

const open = defineModel({
  set(value) {
    return value
  },
  get() {
    return props.open
  },
})
</script>

<template>
  <Dialog
    v-model:open="open"
    class="flex items-center justify-center fixed inset-0 transition-all"
  >
    <DialogOverlay class="fixed inset-0 bg-black/25" />
    <DialogPanel
      class="absolute z-10 max-w-md transform overflow-hidden rounded-2xl bg-white p-6 align-middle
        shadow-xl transition-all"
    >
      <DialogTitle>
        <slot name="title" />
      </DialogTitle>
      <slot name="default" />
    </DialogPanel>
  </Dialog>
</template>
