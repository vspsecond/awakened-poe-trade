<template>
  <div v-if="show"
    class="el-card px-3 py-2 mt-2 tabular">
    <div class="flex text-el-text-2 leading-none">
      <div class="w-1/2"
        >{{ t('trade_result.you_have') }} × {{ value.have.amount }} <i class="fas fa-arrow-right text-el-text-3 px-1 text-[0.625rem]"></i> <span class="text-el-text font-semibold">{{ value.have.price }}</span></div>
      <div class="w-1/2 pl-3 border-l" v-if="value.oneStack"
        >{{ t('trade_result.stack') }} × {{ value.oneStack.amount }} <i class="fas fa-arrow-right text-el-text-3 px-1 text-[0.625rem]"></i> <span class="text-el-text font-semibold">{{ value.oneStack.price }}</span></div>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent, PropType, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { usePoeninja, displayRounding } from '@/web/background/Prices'
import { getDetailsId } from '../trends/getDetailsId'
import { ParsedItem } from '@/parser'
import { ItemFilters } from '../filters/interfaces'

export default defineComponent({
  props: {
    filters: {
      type: Object as PropType<ItemFilters>,
      required: true
    },
    item: {
      type: Object as PropType<ParsedItem>,
      required: true
    }
  },
  setup (props) {
    const { findPriceByQuery, autoCurrency } = usePoeninja()

    function getPriceFor (n: number) {
      const one = findPriceByQuery(getDetailsId(props.item)!)!

      const price = (props.item.info.refName === 'Divine Orb')
        ? { min: n * one.chaos, max: n * one.chaos, currency: 'chaos' as const }
        : autoCurrency(n * one.chaos)

      return `${displayRounding(price.min)} ${price.currency}`
    }

    const { t } = useI18n()

    return {
      t,
      show: computed(() => {
        const id = getDetailsId(props.item)
        return Boolean(props.filters.stackSize && id && findPriceByQuery(id))
      }),
      value: computed(() => {
        return {
          have: {
            amount: props.filters.stackSize!.value,
            price: getPriceFor(props.filters.stackSize!.value)
          },
          oneStack: props.item.stackSize ? {
            amount: props.item.stackSize.max,
            price: getPriceFor(props.item.stackSize.max)
          } : null
        }
      })
    }
  }
})
</script>
