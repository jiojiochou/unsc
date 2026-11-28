<script setup lang="ts">
import { Dialog, DialogOverlay, DialogPanel, DialogTitle } from '@unsc/components'
import { defineProps } from 'vue'

const props = defineProps({
  open: {
    type: Boolean,
    default: false,
  },
  title: {
    type: String,
    default: '',
  },
  content: {
    type: String,
    default: '',
  },
})

const emit = defineEmits(['close'])

const open = defineModel({
  set(value) {
    return value
  },
  get() {
    return props.open
  },
})

function close() {
  emit('close')
}
</script>

<template>
  <Dialog
    v-model:open="open"
    class="flex items-center justify-center fixed inset-0 transition-all z-99"
  >
    <DialogOverlay class="fixed inset-0 bg-black/25" />
    <DialogPanel
      class="absolute z-10 max-w-md transform overflow-hidden rounded-2xl bg-white p-6 align-middle
        shadow-xl transition-all w-100"
    >
      <DialogTitle class="text-lg font-medium leading-6 text-gray-900 flex items-center justify-between">
        <slot name="title">
          <span>{{ props.title }}</span>
          <div class="w-6 h-6 rounded bg-gray/30 cursor-pointer flex items-center justify-center" @click="close">
            x
          </div>
        </slot>
      </DialogTitle>
      <div class="mt-2 text-sm text-gray-500">
        <slot name="default">
          {{ props.content }}
        </slot>
      </div>
    </DialogPanel>
  </Dialog>
</template>
