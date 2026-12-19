<template>
  <div :class="$style.box" role="alert">
    <div :class="$style.head">
      <i class="fas fa-circle-exclamation" :class="$style.icon"></i>
      <h4 :class="$style.title">
        <slot name="name">Error comes here.</slot>
      </h4>
    </div>
    <div :class="$style.body">
      <slot />
    </div>
    <div v-if="$slots.actions" :class="$style.actions">
      <slot name="actions" />
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'

export default defineComponent({
  name: 'UiErrorBox'
})
</script>

<style lang="postcss" module>
.box {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
  padding: 0.75rem;
  border-radius: var(--el-radius-control);
  background: rgba(248, 113, 113, 0.08);
  border: 1px solid rgba(248, 113, 113, 0.3);
}

.head {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.icon {
  color: var(--el-negative);
}

.title {
  font-weight: 600;
  color: var(--el-text);
}

.body {
  padding-left: 1.5rem;
  color: var(--el-text-2);
  overflow-wrap: anywhere;
}

.actions {
  display: flex;
  gap: 0.375rem;
  justify-content: flex-end;
  padding-top: 0.25rem;

  & button {
    min-width: 4rem;
  }
}
</style>
