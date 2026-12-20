<template>
  <div class="p-6 flex flex-col h-full items-center text-center">
    <div class="flex flex-col items-center gap-2 pt-6 pb-4">
      <span class="el-lens el-lens--lg mb-2" />
      <p class="text-xl font-semibold tracking-wide">Exile Lens</p>
      <p class="text-el-text-2 max-w-sm">{{ t('app.about_text') }}</p>
      <p class="el-chip tabular mt-1">{{ t('app.version', [version]) }}</p>
    </div>
    <div class="el-card px-4 py-3 mt-2 max-w-md text-el-text-2 flex flex-col gap-1.5">
      <i18n-t keypath="app.based_on" tag="p">
        <a class="el-link" href="https://github.com/SnosMe/awakened-poe-trade" target="_blank">Awakened PoE Trade</a>
        <a class="el-link" href="https://github.com/Kvan7/Exiled-Exchange-2" target="_blank">Exiled Exchange 2</a>
      </i18n-t>
      <p>{{ t('app.price_data', ['pathofexile.com trade, poe.ninja, poeprices.info']) }}</p>
    </div>
    <p class="el-hint mt-auto pt-6">{{ t('app.not_affiliated') }}</p>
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
