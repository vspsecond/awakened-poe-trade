<template>
  <div class="flex gap-px">
    <template v-if="builtin">
      <button @click="open(false)" class="el-btn !rounded-r-none">{{ t('trade_result.trade') }}</button>
      <button @click="open(true)" class="el-btn !rounded-l-none !px-2"><i class="fas fa-arrow-up-right-from-square text-xs text-el-text-2" /></button>
    </template>
    <button v-else
      @click="open(true)" class="el-btn">{{ t('trade_result.trade') }} <i class="fas fa-arrow-up-right-from-square text-xs text-el-text-2" /></button>
  </div>
</template>

<script lang="ts">
import { defineComponent, PropType, inject, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { Host } from '@/web/background/IPC'
import { AppConfig } from '@/web/Config'
import { PriceCheckWidget } from '@/web/overlay/widgets'

export default defineComponent({
  props: {
    getLink: {
      type: Function as PropType<() => string>,
      required: true
    }
  },
  setup (props) {
    const showBrowser = inject<(url: string) => void>('builtin-browser')!
    const { t } = useI18n()

    return {
      t,
      builtin: computed(() => {
        if (!Host.isElectron) return false
        const priceCheck = AppConfig('price-check') as PriceCheckWidget
        return priceCheck.builtinBrowser
      }),
      open (isExternal: boolean) {
        const link = props.getLink()
        if (isExternal) {
          window.open(link)
        } else {
          showBrowser(link)
        }
      }
    }
  }
})
</script>
