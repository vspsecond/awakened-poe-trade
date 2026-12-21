<template>
  <div class="p-6 flex flex-col h-full items-center justify-center gap-2 text-center">
    <span class="el-lens el-lens--lg mb-2" />
    <p class="text-xl font-semibold tracking-wide">Exile Lens</p>
    <p class="el-chip tabular">{{ t('app.version', [version]) }}</p>
    <div class="mt-4 max-w-md text-el-text-2">
      <i18n-t keypath="app.based_on" tag="span">
        <a class="el-link" href="https://github.com/SnosMe/awakened-poe-trade" target="_blank">Awakened PoE Trade</a>
        <a class="el-link" href="https://github.com/Kvan7/Exiled-Exchange-2" target="_blank">Exiled Exchange 2</a>
      </i18n-t>
      {{ t('app.price_data', ['pathofexile.com, poe.ninja, poeprices.info']) }}
    </div>
    <p class="el-hint">{{ t('app.not_affiliated') }}</p>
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
