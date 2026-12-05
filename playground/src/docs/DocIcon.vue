<script setup lang="ts">
const paths = {
  tabs: 'M3 6h18v13H3z M3 10h18 M9 6v4',
  modal: 'M3 5h18v14H3z M7 9h10v6H7z',
  select: 'M3 7h18v10H3z M14 11l2 2 2-2',
  checkbox: 'M4 4h16v16H4z M8 12l3 3 5-6',
  layers: 'M12 3 2 8l10 5 10-5z M2 12l10 5 10-5 M2 16l10 5 10-5',
  eye: 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z M15 12a3 3 0 1 0-6 0 3 3 0 0 0 6 0z',
  code: 'm8 7-5 5 5 5 m8-10 5 5-5 5 m-3-13-2 16',
  keyboard: 'M2 6h20v12H2z M6 10h.2 M10 10h.2 M14 10h.2 M18 10h.2 M7 14h10',
  list: 'M8 6h13 M8 12h9 M8 18h13 M3 6h.2 M3 12h.2 M3 18h.2',
  copy: 'M9 8h11v13H9z M15 5V3H4v13h2',
  book: 'M12 6C8 3 4 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-2-1-6-2-10 1z M12 6v14',
}
defineProps<{ name: keyof typeof paths }>()
</script>
<template>
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path :d="paths[name]" />
  </svg>
</template>
