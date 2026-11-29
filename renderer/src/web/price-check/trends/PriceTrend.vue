<template>
  <div v-if="trend" :class="$style.summary">
    <item-quick-price class="flex-1 min-w-0" :class="$style.price"
      :price="trend.price"
      :fraction="filters.stackSize != null"
      :item-img="item.info.icon"
      :item-base="item.uniqueBase ?? item.info"
    >
      <template #item v-if="isValuableBasetype">
        <span class="el-chip">{{ t(':base_item') }}</span>
      </template>
    </item-quick-price>
    <div v-if="trend.change" @click="openNinja" :class="$style['trend-btn']">
      <div class="text-right">
        <div :class="[$style.changeChip, $style[trend.change.forecast]]">
          <i v-if="trend.change.forecast === 'down'" class="fas fa-arrow-trend-down"></i>
          <i v-if="trend.change.forecast === 'up'" class="fas fa-arrow-trend-up"></i>
          <span v-if="trend.change.forecast === 'const'">±</span>
          <span>{{ trend.change.text }}</span>
        </div>
        <div class="text-xs text-el-text-2 leading-none mt-1">{{ t(':graph_7d') }}</div>
      </div>
      <div v-if="trend.change" class="w-14 h-8">
        <vue-apexcharts
          type="area"
          :options="{
            chart: { sparkline: { enabled: true }, animations: { enabled: false } },
            stroke: { curve: 'smooth', width: 1.5, colors: [trendColor(trend.change.forecast)] },
            fill: { colors: [trendColor(trend.change.forecast)], type: 'solid', opacity: 0.12 },
            tooltip: { enabled: false },
            plotOptions: { area: { fillTo: 'end' } },
            yaxis: {
              show: false,
              min: trend.change.graph.drawMin,
              max: trend.change.graph.drawMax
            }
          }"
          :series="[{
            data: trend.change.graph.points
          }]"
        />
      </div>
    </div>
  </div>
  <div v-else-if="showFallback" :class="$style.summary">
    <item-quick-price class="flex-1 min-w-0" :class="$style.price"
      currency-text
      :item-img="item.info.icon"
      :item-base="item.uniqueBase ?? item.info" />
  </div>
</template>

<script lang="ts">
import { defineComponent, PropType, computed } from 'vue'
import { useI18nNs } from '@/web/i18n'
import { usePoeninja } from '@/web/background/Prices'
import { isValuableBasetype, getDetailsId } from './getDetailsId'
import ItemQuickPrice from '@/web/ui/ItemQuickPrice.vue'
import VueApexcharts from 'vue3-apexcharts'
import { ParsedItem } from '@/parser'
import { ItemFilters } from '../filters/interfaces'

export default defineComponent({
  components: {
    ItemQuickPrice,
    VueApexcharts
  },
  props: {
    item: {
      type: Object as PropType<ParsedItem>,
      required: true
    },
    filters: {
      type: Object as PropType<ItemFilters>,
      required: true
    }
  },
  setup (props) {
    const { t } = useI18nNs('trade_result')
    const { findPriceByQuery, autoCurrency } = usePoeninja()

    const trend = computed(() => {
      const detailsId = getDetailsId(props.item)
      const trend = detailsId && findPriceByQuery(detailsId)
      if (!trend) return

      const price = (props.item.info.refName === 'Divine Orb')
        ? { min: trend.chaos, max: trend.chaos, currency: 'chaos' as const }
        : autoCurrency(trend.chaos)

      return {
        price: price,
        change: deltaFromGraph(trend.graph),
        url: trend.url
      }
    })

    return {
      t,
      trend,
      openNinja () {
        window.open(trend.value!.url)
      },
      trendColor (forecast: string) {
        return (forecast === 'up') ? '#4ade80' : (forecast === 'down') ? '#f87171' : '#a4abb6'
      },
      isValuableBasetype: computed(() => {
        return isValuableBasetype(props.item)
      }),
      showFallback: computed(() => {
        const { item } = props
        return (
          !item.info.craftable &&
          item.info.refName !== 'Mercenary Warrant' && // need vertical space
          item.info.refName !== 'Viscera' // no icons
        )
      })
    }
  }
})

function deltaFromGraph (graphPoints: Array<number | null>) {
  const points = graphPoints.filter(p => p != null) as number[]
  if (points.length < 2) return null

  let forecast = 'const'
  if (points.length === 7) {
    if (
      points.filter(p => p > 0).length >= 4 ||
      points.slice(4).every(p => p > 0)
    ) {
      forecast = 'up'
    } else if (
      points.filter(p => p < 0).length >= 4 ||
      points.slice(4).every(p => p < 0)
    ) {
      forecast = 'down'
    }
  }

  const mean = points.reduce((a, b) => a + b) / points.length
  const changeVal = Math.sqrt(points.map(x => Math.pow(x - mean, 2)).reduce((a, b) => a + b) / (points.length - 1))

  return {
    graph: {
      points,
      drawMin: Math.min(...points) - (changeVal || 1),
      drawMax: Math.max(...points) + (changeVal || 1)
    },
    forecast,
    text: `${Math.round(changeVal * 2)}\u2009%`
  }
}
</script>

<style lang="postcss" module>
.summary {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  min-height: 3.5rem;
  margin-bottom: 0.75rem;
  padding: 0.5rem 0.5rem 0.5rem 0.75rem;
  border-radius: var(--el-radius-control);
  background: var(--el-bg-raised);
  border: 1px solid var(--el-border);
  box-shadow: var(--el-highlight);
}

.price {
  font-size: 1.25rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.trend-btn {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  cursor: pointer;
  padding: 0.25rem 0.375rem;
  margin: -0.25rem 0;
  border-radius: var(--el-radius-control);
  transition: background-color var(--el-dur) var(--el-ease);

  &:hover {
    background: var(--el-bg-hover);
  }
}

.changeChip {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0 0.375rem;
  border-radius: var(--el-radius-chip);
  font-size: 0.8125rem;
  font-weight: 600;
  line-height: 1.25rem;
  font-variant-numeric: tabular-nums;
  background: rgba(255, 255, 255, 0.06);
  color: var(--el-text-2);

  & > i {
    font-size: 0.75rem;
  }

  &.up {
    background: rgba(74, 222, 128, 0.12);
    color: var(--el-positive);
  }

  &.down {
    background: rgba(248, 113, 113, 0.12);
    color: var(--el-negative);
  }
}
</style>
