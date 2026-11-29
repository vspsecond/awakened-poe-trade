<template>
  <div class="el-page">
    <div class="el-notice">
      <i class="fas fa-circle-info"></i> <span>{{ t('settings.clear_hotkey') }}</span>
    </div>
    <div class="flex flex-col gap-3">
      <HotkeysGeneric :hotkeys="hotkeys" />
    </div>
    <div class="flex items-center pt-3 border-t">
      <label class="flex-1">{{ t('settings.stash_scroll') }}</label>
      <div class="flex gap-x-4">
        <ui-radio v-model="stashScroll" :value="true"><span class="el-kbd">Ctrl + MouseWheel</span></ui-radio>
        <ui-radio v-model="stashScroll" :value="false">{{ t('Disabled') }}</ui-radio>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
export default {
  name: 'settings.hotkeys'
}
</script>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { configProp, configModelValue, _configModelValue, findWidget } from './utils'
import { PriceCheckWidget } from '@/web/overlay/interfaces'

import UiRadio from '@/web/ui/UiRadio.vue'
import HotkeysGeneric, { HotkeySchema } from '../settings/HotkeysGeneric.vue'

const props = defineProps(configProp())

const hotkeys = computed<HotkeySchema[]>(() => {
  const priceCheckWidget = findWidget<PriceCheckWidget>('price-check', props.config)!
  return [{
    translationKey: 'price_check.name',
    items: [{
      translationKey: 'price_check.hotkey',
      config: {
        modKey: _configModelValue(priceCheckWidget, 'hotkeyHold'),
        nonModKey: _configModelValue(priceCheckWidget, 'hotkey')
      }
    }, {
      translationKey: 'price_check.hotkey_locked',
      config: _configModelValue(priceCheckWidget, 'hotkeyLocked')
    }]
  }, {
    translationKey: 'settings.overlay',
    config: _configModelValue(props.config, 'overlayKey'),
    required: true
  }]
})

const stashScroll = configModelValue(() => props.config, 'stashScroll')

const { t } = useI18n()
</script>
