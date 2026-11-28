<template>
  <div class="p-2 flex flex-col h-full items-center">
    <div class="flex flex-col items-center p-2 mb-4">
      <img class="w-12 h-12" src="/images/TransferOrb.png">
      <p class="text-base">PoE Trade Lite</p>
      <p class="">{{ t('app.version', [version]) }}</p>
    </div>
    <div class="text-center text-gray-500 mt-auto py-8">
      <p>Based on <a class="border-b" href="https://github.com/SnosMe/awakened-poe-trade" target="_blank">Awakened PoE Trade</a> by Alexander Drozdov (MIT License)</p>
      <p>Price data: pathofexile.com trade, poe.ninja, poeprices.info</p>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import { useI18n } from 'vue-i18n'
import { Host } from '@/web/background/IPC'

export default defineComponent({
  name: 'settings.about',
  inheritAttrs: false,
  setup () {
    const { t } = useI18n()

    return {
      t,
      version: Host.version
    }
  }
})
</script>
