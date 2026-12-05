<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import DocIcon from './DocIcon.vue'

const props = defineProps<{ markup: string }>()
const lines = computed(() => props.markup.split('\n').map(line => line.split(/(<\/?[\w-]+|"[^"]*")/g)))
function tokenClass(part: string) {
  if (part.startsWith('<')) return 'tag'
  if (part.startsWith('"')) return 'literal'
}
const feedback = ref('')
watch(() => props.markup, () => { feedback.value = '' })

async function copy() {
  try {
    await navigator.clipboard.writeText(props.markup)
    feedback.value = '已复制'
  }
  catch {
    feedback.value = '请手动选择并复制代码'
  }
}
</script>
<template>
  <div class="markup-block">
    <div class="code-heading">
      <span><DocIcon name="code" /> template</span>
      <button type="button" @click="copy"><DocIcon name="copy" /> {{ feedback || '复制' }}</button>
      <span class="sr-only" role="status">{{ feedback }}</span>
    </div>
    <pre tabindex="0" aria-label="组件结构代码"><code><span v-for="(line, i) in lines" :key="i"><span aria-hidden="true" class="line-number">{{ i + 1 }}</span><span v-for="(part, n) in line" :key="n" :class="tokenClass(part)">{{ part }}</span>{{ i + 1 === lines.length ? '' : '\n' }}</span></code></pre>
  </div>
</template>
