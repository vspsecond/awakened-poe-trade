<template>
  <button @click="updateInput" :class="[$style.radio, { [$style.checked]: isChecked }]" role="radio" :aria-checked="isChecked">
    <span :class="$style.dot" />
    <slot />
  </button>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue'

export default defineComponent({
  name: 'UiRadio',
  emits: ['update:modelValue'],
  props: {
    value: {
      type: null,
      required: true
    },
    modelValue: {
      type: null,
      required: true
    }
  },
  setup (props, ctx) {
    return {
      isChecked: computed(() => {
        return props.modelValue === props.value
      }),
      updateInput () {
        ctx.emit('update:modelValue', props.value)
      }
    }
  }
})
</script>

<style lang="postcss" module>
.radio {
  display: flex;
  gap: 0.5rem;
  align-items: baseline;
  text-align: left;

  &:disabled {
    color: var(--el-text-3);
    cursor: default;
  }
}

.dot {
  position: relative;
  top: 0.125rem;
  flex-shrink: 0;
  width: 1rem;
  height: 1rem;
  border-radius: 999px;
  background: var(--el-bg-sunken);
  border: 1px solid var(--el-border-strong);
  transition: border-color var(--el-dur) var(--el-ease), box-shadow var(--el-dur) var(--el-ease);
}

.radio:hover .dot {
  border-color: rgba(255, 255, 255, 0.28);
}

.checked .dot {
  border-color: var(--el-accent);
  box-shadow: inset 0 0 0 3px var(--el-bg-raised-solid), inset 0 0 0 8px var(--el-accent);
}

.radio:disabled .dot {
  opacity: 0.45;
}
</style>
