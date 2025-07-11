<script setup lang="ts">
import { Dialog, DialogOverlay, DialogPanel, DialogTitle } from '@unsc/components'
import { useDialog } from '@unsc/hooks'
import { h, ref } from 'vue'
import CloseIcon from './assets/icon/close.svg'
import helloWorld from './components/hello-world.vue'
// import temp from './components/temp.vue'

defineOptions({
  inheritAttrs: false,
})

const isOpen = ref(false)

const { toggle } = useDialog({
  title: '这是一个弹窗',
  content: '这是类容',
})

function handleClose(/** val: boolean */) {
  // console.log(val)
}
</script>

<template>
  <div class="w-100vw h-100vh flex flex-col items-center place-content-center bg-gradient-to-r from-sky-400 to-blue-600">
    <component :is="h(helloWorld)" />
    <button
      class="rounded-md bg-black/20 px-4 py-2 text-sm font-medium text-white
      hover:bg-black/30 focus:outline-none focus-visible:ring-2
      focus-visible:ring-white/75 cursor-pointer"
      @click="isOpen = true"
    >
      支付
    </button>
    <button
      class="rounded-md bg-black/20 px-4 py-2 text-sm font-medium text-white
      hover:bg-black/30 focus:outline-none focus-visible:ring-2
      focus-visible:ring-white/75 cursor-pointer"
      @click="toggle"
    >
      ikunClick
    </button>
    <Dialog
      v-model:open="isOpen"
      class="flex items-center justify-center fixed inset-0 transition-all"
      clase-name="ikun-dialog"
      style="color: red"
      data-ikun="ikun"
      @closed="handleClose"
    >
      <DialogOverlay class="fixed inset-0 bg-black/25" />
      <DialogPanel
        class="absolute z-10 max-w-md transform overflow-hidden rounded-2xl bg-white p-6 align-middle
        shadow-xl transition-all"
      >
        <DialogTitle class="text-lg font-medium leading-6 text-gray-900 flex items-center justify-between">
          <span>付款成功</span>
          <img class="w-6 h-6 rounded bg-gray/30 cursor-pointer" :src="CloseIcon" @click="isOpen = false">
        </DialogTitle>
        <div class="mt-2 text-sm text-gray-500">
          您的付款已成功提交。我们已经给你发了一封邮件，告诉你订单的所有细节。
        </div>
        <button
          class="mt-4 inline-flex justify-center rounded-md border border-transparent bg-blue-100
          px-4 py-2 text-sm font-medium text-blue-900 hover:bg-blue-200 focus:outline-none
          focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 cursor-pointer select-none"
          @click="isOpen = false"
        >
          知道了，谢谢！
        </button>
      </DialogPanel>
    </Dialog>
  </div>
</template>
