<template>
  <button
    @click="updateInput"
    :class="[$style['checkbox'], { [$style.checked]: modelValue === values[0] }]"
    role="checkbox" :aria-checked="modelValue === values[0]">
    <span :class="$style.box"><i v-if="modelValue === values[0]" class="fas fa-check"></i></span>
    <slot />
  </button>
</template>

<script lang="ts">
import { defineComponent } from 'vue'

export default defineComponent({
  name: 'UiCheckbox',
  emits: ['update:modelValue'],
  props: {
    modelValue: {},
    values: {
      type: Array,
      default: [true, false]
    }
  },
  setup (props, ctx) {
    return {
      updateInput () {
        const [on, off] = props.values
        ctx.emit('update:modelValue', (props.modelValue === on) ? off : on)
      }
    }
  }
})
</script>

<style lang="postcss" module>
.checkbox {
  display: flex;
  gap: 0.5rem;
  align-items: baseline;
  text-align: left;

  &:disabled {
    cursor: default;
  }
}

.box {
  position: relative;
  top: 0.125rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 1rem;
  height: 1rem;
  border-radius: 4px;
  background: var(--el-bg-sunken);
  border: 1px solid var(--el-border-strong);
  color: var(--el-accent-ink);
  font-size: 0.625rem;
  transition: background-color var(--el-dur) var(--el-ease), border-color var(--el-dur) var(--el-ease);
}

.checkbox:hover .box {
  border-color: rgba(255, 255, 255, 0.28);
}

.checked .box {
  background: var(--el-accent);
  border-color: var(--el-accent);
}

.checkbox:disabled .box {
  opacity: 0.45;
}
</style>
