<template>
  <ui-popover :delay="[80, null]" placement="bottom-start" boundary="#price-window">
    <template #target>
      <button class="el-btn el-btn--ghost truncate" :class="showWarning() ? '!text-warning' : ''">
        <span><i class="fas fa-clock-rotate-left text-xs mr-0.5"></i> {{ t(popoverLabelId()) }}</span>
        <span v-if="api === 'trade' && filters.trade.maxPrice">, ≤ {{ filters.trade.maxPrice }} {{ maxPriceUnit(filters.trade.currency) }}</span>
        <span v-if="showLeagueName()">, {{ filters.trade.league }}</span>
      </button>
    </template>
    <template #content>
      <online-filter-core class="p-2 text-el-text-2"
        :filters="filters.trade"
        :api="api" />
    </template>
  </ui-popover>
</template>

<script lang="ts">
import { defineComponent, PropType } from 'vue'
import { useI18nNs } from '@/web/i18n'
import UiRadio from '@/web/ui/UiRadio.vue'
import UiToggle from '@/web/ui/UiToggle.vue'
import UiPopover from '@/web/ui/Popover.vue'
import OnlineFilterCore from './OnlineFilterCore.vue'
import type { ItemFilters } from '../filters/interfaces'
import { useLeagues } from '@/web/background/Leagues'
import { maxPriceUnit } from './max-price'

export default defineComponent({
  components: { UiRadio, UiToggle, UiPopover, OnlineFilterCore },
  props: {
    filters: {
      type: Object as PropType<ItemFilters>,
      required: true
    },
    api: {
      type: String as PropType<'trade' | 'bulk'>,
      required: true
    }
  },
  setup (props) {
    const leagues = useLeagues()
    const { t } = useI18nNs('online_filter')

    return {
      t,
      maxPriceUnit,
      showLeagueName: () => leagues.selectedId.value !== props.filters.trade.league,
      showWarning: () => Boolean(
        (props.filters.trade.listed &&
          ['1day', '3days', '1week'].includes(props.filters.trade.listed)) ||
        (props.filters.trade.currency &&
          props.filters.trade.currency !== 'chaos_divine') ||
        (props.api === 'trade' && props.filters.trade.maxPrice)
      ),
      popoverLabelId: () => {
        if (props.filters.trade.offline) {
          return 'Offline'
        } else if (props.api === 'trade' && props.filters.trade.merchantOnly) {
          return ':merchant_toggle'
        }
        return 'Online'
      }
    }
  }
})
</script>
