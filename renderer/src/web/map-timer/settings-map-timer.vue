<template>
  <div class="el-page">
    <div>
      <ui-checkbox class="mb-1" v-model="enabled">{{ t(':enable') }}</ui-checkbox>
      <div class="el-hint ml-6">{{ t(':enable_hint') }}</div>
    </div>
    <div v-if="enabled">
      <ui-checkbox class="mb-1" v-model="onScreen">{{ t(':on_screen') }}</ui-checkbox>
      <div class="el-hint ml-6">
        {{ t(':move_hint', [config.overlayKey]) }}
        <button v-if="widget.moved" class="el-link" @click="widget.moved = false">{{ t(':move_back') }}</button>
      </div>
    </div>
    <SettingsTimerLook v-if="enabled && onScreen" :config="config" />
    <div v-if="status === 'no-log'" class="el-notice el-notice--warning" role="alert">
      <i class="fas fa-triangle-exclamation"></i> <span>{{ t(':no_log') }}</span>
    </div>
    <div class="flex flex-col items-start gap-3 pt-3 border-t">
      <div class="el-hint">{{ t(':stored_hint') }}</div>
      <button v-if="finished.length" class="el-btn" :class="{ '!text-negative': confirming }"
        @click="remove" @blur="confirming = false"
      >{{ confirming ? t(':clear_confirm') : t(':clear') }}</button>
    </div>
  </div>
</template>

<script lang="ts">
export default {
  name: 'map_timer.title'
}
</script>

<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { useI18nNs } from '@/web/i18n'
import { configProp, findWidget } from '../settings/utils'
import { useMapTimer } from './map-timer'
import type { MapTimerWidget } from './widget'

import UiCheckbox from '@/web/ui/UiCheckbox.vue'
import SettingsTimerLook from './settings-timer-look.vue'

const props = defineProps(configProp())

const { t } = useI18nNs('map_timer')
const { status, finished, clear } = useMapTimer()

const widget = computed(
  () => findWidget<MapTimerWidget>('map-timer', props.config)!
)

const enabled = computed({
  get: () => widget.value.enabled,
  set (on) {
    widget.value.enabled = on
    widget.value.wmWants = on ? 'show' : 'hide'
  }
})

const onScreen = computed({
  get: () => widget.value.wmWants === 'show',
  set (on) {
    widget.value.wmWants = on ? 'show' : 'hide'
  }
})

const confirming = shallowRef(false)
function remove () {
  if (confirming.value) clear()
  confirming.value = !confirming.value
}
</script>
