<template>
  <div class="absolute rounded-full" :style="{
      top: relativePos.top,
      left: relativePos.left,
      width: '5rem',
      height: '5rem',
      background: 'rgba(226,184,102,0.14)'
    }" style="border: 2px solid rgba(226,184,102,0.7); box-shadow: 0 0 0 1px rgba(0,0,0,0.5), 0 4px 16px rgba(0,0,0,0.5);">
    <div class="relative rounded-full" :style="{
      top: `1.75rem`,
      left: `1.75rem`,
      width: '1.25rem',
      height: '1.25rem',
      background: 'rgba(226,184,102,0.8)'
    }"></div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  position: { x: number, y: number }
}>()

const relativePos = computed(() => {
  return {
    top: `calc(${props.position.y - window.screenY}px - 2.5rem)`,
    left: `calc(${props.position.x - window.screenX}px - 2.5rem)`
  }
})
</script>
