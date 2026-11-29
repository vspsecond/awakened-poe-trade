<template>
  <div :class="[$style.rollOptions, {
    [$style.filterChecked]: !filter.disabled,
    [$style.alwaysChecked]: (showChecked === 'always')
  }]">
    <button v-for="option of options" :key="option.value" type="submit"
      @click="handleOptionClick($event, option.value)"
      :class="[$style.rollOption, {
        [$style.checked]: option.value === filter.option!.value
      }]">{{ option.text }}</button>
  </div>
</template>

<script setup lang="ts">
import type { StatFilter } from './interfaces'

export interface RollOption {
  text: string
  value: number
}

const props = defineProps<{
  filter: StatFilter
  options: RollOption[]
  showChecked: 'always' | 'currentDisabled'
}>()

function handleOptionClick (e: MouseEvent, value: number) {
  if (e.detail === 0) return
  e.preventDefault()

  if (value === props.filter.option!.value) {
    props.filter.disabled = !props.filter.disabled
  } else {
    props.filter.option!.value = value
    props.filter.disabled = false
  }
}
</script>

<style lang="postcss" module>
.rollOptions {
  display: flex;
  align-items: baseline;
  gap: theme('spacing.1');
}

.rollOption {
  background: var(--el-bg-raised);
  color: var(--el-text-2);
  padding: 0 theme('spacing.2');
  border: 1px solid var(--el-border);
  min-width: theme('width.10');
  text-align: center;
  white-space: nowrap;
  line-height: 1.125rem;
  border-radius: var(--el-radius-chip);
  transition: border-color var(--el-dur) var(--el-ease), color var(--el-dur) var(--el-ease);

  &:hover {
    border-color: var(--el-border-strong);
    color: var(--el-text);
  }

  .alwaysChecked > &.checked {
    border-style: dashed;
    border-color: var(--el-accent-line);
  }

  .filterChecked > &.checked {
    border-style: solid;
    color: var(--el-accent);
    background: var(--el-accent-soft);
    border-color: var(--el-accent-line);
  }
}
</style>
