<template>
  <div :class="[$style.btn, { [$style.active]: !filter.disabled }]">
    <button @click="filter.disabled = !filter.disabled" class="pl-2">{{ name }}</button>
    <input :class="$style.input" step="any" type="number"
      v-model.number="inputMin"
      @focus="inputFocus"
      @blur="inputMinBlur"
      @mousewheel.stop
      :style="{ width: `${1.2 + Math.max(String(inputMin).length, 2)}ch` }"
    >
    <template v-if="'max' in filter">
      <span class="text-el-text-3">–</span>
      <input :class="$style.input" step="any" type="number"
        v-model.number="inputMax"
        @focus="inputFocus"
        @mousewheel.stop
        :style="{ width: `${1.2 + Math.max(String(inputMax).length, 2)}ch` }"
        placeholder="…"
      >
    </template>
  </div>
</template>

<script lang="ts">
import { defineComponent, PropType, computed, ref, watch } from 'vue'
import { FilterNumeric } from './interfaces'

export default defineComponent({
  emits: [], // mutates filter
  props: {
    filter: {
      type: Object as PropType<FilterNumeric>,
      required: true
    },
    name: {
      type: String,
      required: true
    }
  },
  setup (props) {
    const _inputMin = ref<number | ''>('')
    watch(() => props.filter, (filter) => {
      _inputMin.value = filter.value
    }, { immediate: true })

    const _inputMax = ref<number | ''>('')
    watch(() => props.filter, (filter) => {
      _inputMax.value = filter.max ?? ''
    }, { immediate: true })

    return {
      inputMin: computed<number | ''>({
        get () { return _inputMin.value },
        set (value) {
          _inputMin.value = value
          if (typeof value === 'number') {
            props.filter.value = value
          } else {
            props.filter.value = 0
          }
        }
      }),
      inputMax: computed<number | ''>({
        get () { return _inputMax.value },
        set (value) {
          _inputMax.value = value
          if (typeof value === 'number') {
            props.filter.max = value
          } else {
            props.filter.max = undefined
          }
        }
      }),
      inputFocus (e: FocusEvent) {
        const target = e.target as HTMLInputElement
        target.select()
        props.filter.disabled = false
      },
      inputMinBlur () {
        if (typeof _inputMin.value !== 'number') {
          _inputMin.value = 0
          props.filter.disabled = true
        }
      }
    }
  }
})
</script>

<style lang="postcss" module>
.btn {
  display: flex;
  align-items: center;
  height: 1.625rem;
  padding-right: 0.25rem;
  border-radius: var(--el-radius-chip);
  background: var(--el-bg-raised);
  border: 1px solid var(--el-border);
  color: var(--el-text-2);
  line-height: 1.25rem;
  transition: background-color var(--el-dur) var(--el-ease), border-color var(--el-dur) var(--el-ease), color var(--el-dur) var(--el-ease);

  &:hover {
    border-color: var(--el-border-strong);
    color: var(--el-text);
  }

  &.active {
    background: var(--el-accent-soft);
    border-color: var(--el-accent-line);
    color: var(--el-text);
  }
}

.input {
  text-align: center;
  background: transparent;
  color: var(--el-text);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  border-radius: 4px;
  @apply select-all;

  &:hover,
  &:focus {
    background: rgba(0, 0, 0, 0.35);
  }

  &::placeholder {
    color: var(--el-text-3);
  }

  &:focus { cursor: none; }
}
</style>
