<template>
  <div class="el-titlebar" :class="$style.titlebar">
    <div :class="$style.brand">
      <span class="el-lens" aria-hidden="true" />
      <span>Exile Lens</span>
    </div>
    <button v-if="title" @click="emit('click')" :class="$style.context">
      <span class="truncate">{{ title }}</span>
    </button>
    <div class="flex-1" />
    <div :class="$style.extra">
      <slot />
    </div>
    <button v-if="settings" @click.stop="emit('settings')" tabindex="-1"
      :class="$style.iconBtn" :title="t('settings.title')" :aria-label="t('settings.title')"><i class="fas fa-gear"></i></button>
    <button @click.stop="emit('close')" tabindex="-1"
      :class="[$style.iconBtn, $style.close]" :title="t('Close')" :aria-label="t('Close')"><i class="fas fa-xmark"></i></button>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'

const { t } = useI18n()

defineProps<{
  title?: string
  settings?: boolean
}>()

const emit = defineEmits<{
  (e: 'click' | 'close' | 'settings'): void
}>()
</script>

<style lang="postcss" module>
.titlebar {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-shrink: 0;
  height: 2.25rem;
  padding: 0 0.25rem 0 0.75rem;
  background: var(--el-bg-raised);
  border-bottom: 1px solid var(--el-border);
  box-shadow: var(--el-highlight);
  color: var(--el-text-2);
  font-size: 0.8125rem;
  user-select: none;
}

.brand {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-shrink: 0;
  font-weight: 600;
  letter-spacing: 0.01em;
  color: var(--el-text-2);
}

.context {
  display: flex;
  align-items: center;
  min-width: 0;
  height: 1.5rem;
  padding: 0 0.5rem;
  border-radius: 999px;
  color: var(--el-text);
  transition: background-color var(--el-dur) var(--el-ease), color var(--el-dur) var(--el-ease);

  &::before {
    content: '';
    width: 1px;
    height: 0.875rem;
    margin-right: 0.625rem;
    margin-left: -0.5rem;
    background: var(--el-border-strong);
    flex-shrink: 0;
  }

  &:hover {
    background: rgba(255, 255, 255, 0.06);
    color: var(--el-accent);
  }
}

.extra {
  display: flex;
  align-items: center;
  flex-shrink: 0;

  & button {
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
    height: 1.5rem;
    padding: 0 0.5rem;
    border-radius: 999px;
    color: var(--el-text-2);
    font-variant-numeric: tabular-nums;
    transition: background-color var(--el-dur) var(--el-ease), color var(--el-dur) var(--el-ease);

    &:hover {
      background: rgba(255, 255, 255, 0.06);
      color: var(--el-text);
    }
  }
}

.iconBtn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.75rem;
  height: 1.75rem;
  flex-shrink: 0;
  border-radius: 999px;
  color: var(--el-text-2);
  transition: background-color var(--el-dur) var(--el-ease), color var(--el-dur) var(--el-ease);

  &:hover {
    background: rgba(255, 255, 255, 0.08);
    color: var(--el-text);
  }

  &.close:hover {
    background: rgba(248, 113, 113, 0.16);
    color: var(--el-negative);
  }
}
</style>
