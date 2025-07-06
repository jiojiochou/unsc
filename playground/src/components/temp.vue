<script setup lang="ts">
</script>

<template>
  <div class="ikun">
    <div class="ikun-text">
      ikun
    </div>
  </div>
</template>

<style lang="less" scoped>
.ikun {
  position: fixed;
  top: 0;
  left: 0;
  right: 900px;
  bottom: 0;
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 10;

  .ikun-text {
    width: 300px;
    height: 150px;
    border-radius: 8px;
    background-color: white;
  }
}
</style>
