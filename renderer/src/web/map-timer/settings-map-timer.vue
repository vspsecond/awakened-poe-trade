<template>
  <div class="el-page">
    <SettingGroup>
      <SettingSwitch
        v-model="enabled"
        :label="t(':enable')"
        :hint="t(':enable_hint')"
      />
      <SettingSwitch
        v-if="enabled"
        v-model="onScreen"
        :label="t(':on_screen')"
        :hint="t(':move_hint', [config.overlayKey])"
      />
      <p v-else class="el-hint px-3 py-2">{{ t(':privacy') }}</p>
      <SettingRow v-if="enabled && widget.moved" :label="t(':moved')">
        <button class="el-btn !h-6 !px-2 text-xs" @click="widget.moved = false">
          {{ t(':move_back') }}
        </button>
      </SettingRow>
    </SettingGroup>
    <div v-if="status === 'no-log'" class="el-notice el-notice--warning" role="alert">
      <i class="fas fa-triangle-exclamation"></i> <span>{{ t(':no_log') }}</span>
    </div>
    <SettingsTimerLook v-if="enabled && onScreen" :config="config" />
    <SettingGroup v-if="finished.length">
      <SettingRow :label="t(':stats')" :hint="t(':stored_hint')">
        <button
          class="el-btn !h-6 !px-2 text-xs"
          :class="{ '!text-negative': confirming }"
          @click="remove"
          @blur="confirming = false"
        >
          {{ confirming ? t(':clear_confirm') : t(':clear') }}
        </button>
      </SettingRow>
    </SettingGroup>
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

import SettingGroup from '../settings/SettingGroup.vue'
import SettingRow from '../settings/SettingRow.vue'
import SettingSwitch from '../settings/SettingSwitch.vue'
import SettingsTimerLook from './settings-timer-look.vue'

const props = defineProps(configProp())

const { t } = useI18nNs('map_timer')
const { status, finished, clear } = useMapTimer()

const widget = computed(() =>
  findWidget<MapTimerWidget>('map-timer', props.config)!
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
