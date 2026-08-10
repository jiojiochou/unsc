<script setup lang="ts">
import {
  Modal,
  ModalClose,
  ModalContent,
  ModalDescription,
  ModalOverlay,
  ModalPanel,
  ModalTitle,
} from '@unos/components'
import { ref } from 'vue'
import CloseIcon from './assets/icon/close.svg'

const payOpen = ref(false)
const refundOpen = ref(false)
const fadeOpen = ref(false)

const closedCount = ref(0)

function confirmRefund() {
  refundOpen.value = false
  payOpen.value = false
}
</script>

<template>
  <div
    class="w-100vw h-100vh flex flex-col items-center place-content-center gap-4
    bg-gradient-to-r from-sky-400 to-blue-600"
  >
    <div class="flex gap-3">
      <button class="trigger-btn" @click="payOpen = true">
        支付
      </button>
      <button class="trigger-btn" @click="fadeOpen = true">
        带 CSS 过渡的弹窗
      </button>
    </div>

    <p class="text-sm text-white/80">
      closed 事件触发次数：{{ closedCount }}
    </p>

    <!--
      1. 默认行为：关闭时从 DOM 卸载。
         initial-focus 指定初始焦点，内部还嵌了一个二次确认弹窗，
         用来验证焦点栈与滚动锁的引用计数。
    -->
    <Modal
      v-model:open="payOpen"
      append-to="body"
      initial-focus="[data-initial-focus]"
      class="fixed inset-0 flex items-center justify-center"
      @closed="closedCount++"
    >
      <ModalOverlay class="fixed inset-0 bg-black/25" />
      <ModalPanel class="relative z-10 w-100 max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <ModalTitle class="flex items-center justify-between text-lg text-gray-900 font-medium leading-6">
          <span>付款成功</span>
          <!-- 纯图标按钮：必须自己给 aria-label -->
          <ModalClose
            aria-label="关闭"
            class="h-6 w-6 flex cursor-pointer items-center justify-center border-none rounded bg-gray/30"
          >
            <img class="h-4 w-4" :src="CloseIcon" alt="">
          </ModalClose>
        </ModalTitle>

        <ModalDescription class="mt-2 text-sm text-gray-500">
          您的付款已成功提交。我们已经给你发了一封邮件，告诉你订单的所有细节。
        </ModalDescription>

        <ModalContent class="mt-4 flex gap-2">
          <!-- 有可见文字，不要加 aria-label，否则会覆盖它 -->
          <ModalClose data-initial-focus class="action-btn action-btn--primary">
            知道了，谢谢！
          </ModalClose>
          <button class="action-btn" @click="refundOpen = true">
            申请退款
          </button>
        </ModalContent>

        <!-- 2. 嵌套：Escape 只关最上层；关掉内层不会提前解锁页面滚动 -->
        <Modal
          v-model:open="refundOpen"
          append-to="body"
          class="fixed inset-0 flex items-center justify-center"
        >
          <ModalOverlay class="fixed inset-0 bg-black/40" />
          <ModalPanel class="relative z-20 w-80 rounded-xl bg-white p-5 shadow-2xl">
            <ModalTitle class="text-base text-gray-900 font-medium">
              确认申请退款？
            </ModalTitle>
            <ModalDescription class="mt-1 text-sm text-gray-500">
              退款将在 3–5 个工作日内原路退回。
            </ModalDescription>
            <ModalContent class="mt-4 flex justify-end gap-2">
              <ModalClose class="action-btn">
                再想想
              </ModalClose>
              <button class="action-btn action-btn--primary" @click="confirmRefund">
                确认退款
              </button>
            </ModalContent>
          </ModalPanel>
        </Modal>
      </ModalPanel>
    </Modal>

    <!--
      3. :unmount="false" —— 关闭后节点留在 DOM 里（带 inert + data-state），
         进出场动画全部交给下面的 CSS。
    -->
    <Modal
      v-model:open="fadeOpen"
      :unmount="false"
      append-to="body"
      class="fade-modal fixed inset-0 flex items-center justify-center"
    >
      <ModalOverlay class="fade-overlay fixed inset-0 bg-black/25" />
      <ModalPanel class="fade-panel relative z-10 w-96 rounded-2xl bg-white p-6 shadow-xl">
        <ModalTitle class="text-lg text-gray-900 font-medium">
          纯 CSS 过渡
        </ModalTitle>
        <ModalDescription class="mt-2 text-sm text-gray-500">
          这个弹窗设了 <code>:unmount="false"</code>，关闭后仍留在 DOM 中，
          所以可以直接用 <code>[data-state]</code> 选择器写进出场动画。
        </ModalDescription>
        <ModalContent class="mt-4 flex justify-end">
          <ModalClose class="action-btn action-btn--primary">
            关闭
          </ModalClose>
        </ModalContent>
      </ModalPanel>
    </Modal>
  </div>
</template>

<!--
  不用 scoped：弹窗通过 append-to="body" 走 Teleport 渲染，
  不是本组件 subTree 的根节点，拿不到 scoped 样式的 data-v-* 属性。
-->
<style>
.trigger-btn {
  border: none;
  border-radius: 0.375rem;
  background: rgb(0 0 0 / 20%);
  padding: 0.5rem 1rem;
  font-size: 0.875rem;
  font-weight: 500;
  color: #fff;
  cursor: pointer;
}

.trigger-btn:hover {
  background: rgb(0 0 0 / 30%);
}

.trigger-btn:focus-visible {
  outline: 2px solid rgb(255 255 255 / 75%);
  outline-offset: 2px;
}

.action-btn {
  border: 1px solid #e5e7eb;
  border-radius: 0.375rem;
  background: #fff;
  padding: 0.5rem 1rem;
  font-size: 0.875rem;
  font-weight: 500;
  color: #374151;
  cursor: pointer;
  user-select: none;
}

.action-btn--primary {
  border-color: transparent;
  background: #dbeafe;
  color: #1e3a8a;
}

.action-btn:hover {
  filter: brightness(0.96);
}

.action-btn:focus-visible {
  outline: 2px solid #3b82f6;
  outline-offset: 2px;
}

/*
  data-state 驱动的过渡。根节点用 visibility 控制“能不能点到”，
  并把它的切换延迟到动画播完，这样离场动画才有机会跑完。
*/
.fade-modal {
  visibility: hidden;
  transition: visibility 0s linear 200ms;
}

.fade-modal[data-state='open'] {
  visibility: visible;
  transition-delay: 0s;
}

.fade-overlay {
  opacity: 0;
  transition: opacity 200ms ease;
}

.fade-overlay[data-state='open'] {
  opacity: 1;
}

.fade-panel {
  opacity: 0;
  transform: translateY(8px) scale(0.96);
  transition: opacity 200ms ease, transform 200ms ease;
}

.fade-panel[data-state='open'] {
  opacity: 1;
  transform: none;
}
</style>
