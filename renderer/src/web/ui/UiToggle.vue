<template>
  <button @click="updateInput" :class="[$style.toggle, { [$style.on]: modelValue }]" role="switch" :aria-checked="modelValue">
    <span :class="$style.track"><span :class="$style.thumb" /></span>
    <slot />
  </button>
</template>

<script lang="ts">
import { defineComponent } from 'vue'

export default defineComponent({
  name: 'UiToggle',
  emits: ['update:modelValue'],
  props: {
    modelValue: {
      type: Boolean,
      required: true
    }
  },
  setup (props, ctx) {
    return {
      updateInput () {
        ctx.emit('update:modelValue', !props.modelValue)
      }
    }
  }
})
</script>

<style lang="postcss" module>
.toggle {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-height: 1.375rem;
  text-align: left;

  &:disabled {
    color: var(--el-text-3);
    cursor: default;
  }
}

.track {
  position: relative;
  flex-shrink: 0;
  width: 1.75rem;
  height: 1rem;
  border-radius: 999px;
  background: var(--el-bg-sunken);
  border: 1px solid var(--el-border-strong);
  transition: background-color var(--el-dur) var(--el-ease), border-color var(--el-dur) var(--el-ease);
}

.thumb {
  position: absolute;
  top: 1px;
  left: 1px;
  width: 0.75rem;
  height: 0.75rem;
  border-radius: 999px;
  background: var(--el-text-2);
  transition: transform var(--el-dur) var(--el-ease), background-color var(--el-dur) var(--el-ease);
}

.toggle:hover .track {
  border-color: rgba(255, 255, 255, 0.28);
}

.on .track {
  background: var(--el-accent);
  border-color: var(--el-accent);
}

.on .thumb {
  transform: translateX(0.75rem);
  background: var(--el-accent-ink);
}

.toggle:disabled .track {
  opacity: 0.45;
}
</style>
