<template>
  <div v-if="!error" class="layout-column min-h-0" style="height: auto;">
    <div :class="$style.legacyMessage">
      <i class="fas fa-circle-info" />
      <span>{{ t(':legacy_bulk_xchg_msg') }}</span>
    </div>
    <!-- @TODO: fix "Matched" text jumping (min-height: 22px) -->
    <div class="mb-2 flex justify-between items-center" style="min-height: 1.75rem;">
      <div :class="$style.matched">
        <span class="mr-1">{{ t(':matched') }}</span>
        <span v-if="!result" class="el-spinner" />
        <div v-else class="flex items-center">
          <div :class="$style.currSwitch">
            <button :class="{ [$style.currActive]: selectedCurr === 'xchgChaos' }"
              @click="selectedCurr = 'xchgChaos'">
              <img src="/images/chaos.png" :class="$style.currencyIcon">
              <span>{{ result.xchgChaos.listed.value?.total ?? '?' }}</span>
            </button>
            <button :class="{ [$style.currActive]: selectedCurr === 'xchgStable' }"
              @click="selectedCurr = 'xchgStable'">
              <img src="/images/divine.png" :class="$style.currencyIcon">
              <span>{{ result.xchgStable.listed.value?.total ?? '?' }}</span>
            </button>
          </div>
          <span class="ml-1"><online-filter :filters="filters" api="bulk" /></span>
        </div>
      </div>
      <trade-links v-if="result"
        :get-link="makeTradeLink" />
    </div>
    <div class="layout-column overflow-y-auto overflow-x-hidden" :class="$style.tableWrap">
      <table class="table-stripped w-full tabular">
        <thead>
          <tr class="text-left">
            <th :class="$style.tableHeading">
              <div class="px-2">{{ t(':price') }}</div>
            </th>
            <th :class="$style.tableHeading">
              <div class="pl-1 pr-2 flex"><span class="min-w-[2.5rem] inline-block text-right -ml-px mr-px">{{ (selectedCurr === 'xchgChaos') ? 'chaos' : 'div' }}</span><span>{{ '\u2009' }}/{{ '\u2009' }}</span><span class="w-8 inline-block">{{ t(':bulk') }}</span></div>
            </th>
            <th :class="$style.tableHeading">
              <div class="px-1">{{ t(':stock') }}</div>
            </th>
            <th :class="$style.tableHeading">
              <div class="px-1">{{ t(':fulfill') }}</div>
            </th>
            <th :class="[$style.tableHeading, { 'w-full': !showSeller }]">
              <div class="pr-2 pl-4">
                <span class="ml-1" style="padding-left: 0.375rem;">{{ t(':listed') }}</span>
              </div>
            </th>
            <th v-if="showSeller" class="w-full" :class="$style.tableHeading">
              <div class="px-2">{{ t(':seller') }}</div>
            </th>
          </tr>
        </thead>
        <tbody style="overflow: scroll;">
          <template v-for="(result, idx) in selectedResults">
            <tr v-if="!result" :key="idx">
              <td colspan="100" class="text-transparent">***</td>
            </tr>
            <tr v-else :key="result.id"
              :class="{ [$style.marketRatioRow]: ('marketRatio' in result) }">
              <td class="pl-2 pr-3 whitespace-nowrap"><span :class="$style.price">{{ Number((result.exchangeAmount / result.itemAmount).toFixed(4)) }}</span><img :src="(selectedCurr === 'xchgChaos') ? '/images/chaos.png' : '/images/divine.png'" :class="$style.currencyImg"></td>
              <td class="pl-1 whitespace-nowrap text-el-text-2"><span class="min-w-[2.5rem] inline-block text-right">{{ Number(result.exchangeAmount.toFixed(1)) }}</span><span>{{ '\u2009' }}/{{ '\u2009' }}</span><span class="w-8 inline-block">{{ Number(result.itemAmount.toFixed(1)) }}</span></td>
              <template v-if="'marketRatio' in result">
                <td class="pl-1 pr-2 whitespace-nowrap text-center" :colspan="showSeller ? 4 : 3"><span :class="$style.marketRatioLabel">{{ t(':market_ratio') }}</span></td>
              </template>
              <template v-else>
                <td class="px-1 text-right">{{ result.stock }}</td>
                <td class="px-1 text-right"><i v-if="result.stock < result.itemAmount" class="fas fa-exclamation-triangle mr-1 text-warning text-xs"></i>{{ Math.floor(result.stock / result.itemAmount) }}</td>
                <td class="pr-2 pl-4 whitespace-nowrap">
                  <div class="inline-flex items-center">
                    <div :class="[$style.accountStatus, $style[result.accountStatus]]"></div>
                    <div class="ml-1.5" :class="$style.date">{{ result.relativeDate }}</div>
                  </div>
                  <span v-if="!showSeller && result.isMine" :class="[$style.badge, $style.badgeYou]" class="ml-1">{{ t('You') }}</span>
                </td>
                <td v-if="showSeller" class="max-w-0 px-2 whitespace-nowrap">
                  <span v-if="result.isMine" :class="[$style.badge, $style.badgeYou]">{{ t('You') }}</span>
                  <div v-else :class="$style.date" class="truncate"
                    :title="showSeller === 'ign' ? result.ign : result.accountName">{{ showSeller === 'ign' ? result.ign : result.accountName }}</div>
                </td>
              </template>
            </tr>
          </template>
        </tbody>
      </table>
    </div>
  </div>
  <rate-limit-wait-box v-else-if="rateLimitWait" class="mb-2" :wait="rateLimitWait"
    @retry="execSearch" @open-browser="openTradeLink" />
  <ui-error-box class="mb-2" v-else>
    <template #name>{{ t(':error') }}</template>
    <trade-site-error-text v-if="siteError" :error="siteError" />
    <p v-else>{{ t(':error_text', [error]) }}</p>
    <template #actions>
      <button class="el-btn el-btn--primary" @click="execSearch">{{ t('Retry') }}</button>
      <button class="btn" @click="openTradeLink">{{ t('Browser') }}</button>
    </template>
  </ui-error-box>
</template>

<script lang="ts">
import { defineComponent, PropType, computed, watch, ComputedRef, Ref, shallowRef, shallowReactive, inject, readonly } from 'vue'
import { useI18nNs } from '@/web/i18n'
import UiErrorBox from '@/web/ui/UiErrorBox.vue'
import { BulkSearch, execBulkSearch, createTradeRequest, PricingResult } from './pathofexile-bulk'
import { getTradeEndpoint } from './common'
import { AppConfig } from '@/web/Config'
import { usePoeninja } from '@/web/background/Prices'
import { useLeagues } from '@/web/background/Leagues'
import { getDetailsId } from '../trends/getDetailsId'
import { ItemFilters } from '../filters/interfaces'
import { ParsedItem } from '@/parser'
import { PriceCheckWidget } from '@/web/overlay/interfaces'
import OnlineFilter from './OnlineFilter.vue'
import TradeLinks from './TradeLinks.vue'
import RateLimitWaitBox from './RateLimitWaitBox.vue'
import TradeSiteErrorText from './TradeSiteErrorText.vue'
import { RateLimitWaitError } from './RateLimitWaitError'
import { TradeSiteError } from './TradeSiteError'

function useBulkApi () {
  type BulkSearchExtended = Record<'xchgChaos' | 'xchgStable', {
    listed: Ref<BulkSearch | null>
    listedLazy: ComputedRef<readonly PricingResult[]>
  }>

  let searchId = 0
  let controller = new AbortController()
  const error = shallowRef<string | null>(null)
  const rateLimitWait = shallowRef<RateLimitWaitError | null>(null)
  const siteError = shallowRef<TradeSiteError | null>(null)
  const result = shallowRef<BulkSearchExtended | null>(null)

  async function search (item: ParsedItem, filters: ItemFilters) {
    searchId += 1
    const _searchId = searchId
    // a replaced search that is still waiting in the limiter sends nothing
    controller.abort()
    controller = new AbortController()
    const { signal } = controller
    try {
      error.value = null
      rateLimitWait.value = null
      siteError.value = null
      result.value = null

      // override, because at league start many players set wrong price, and this breaks optimistic search
      const have = (item.info.refName === 'Chaos Orb')
        ? ['divine']
        : (item.info.refName === 'Divine Orb')
            ? ['chaos']
            : ['divine', 'chaos']

      const optimisticSearch = await execBulkSearch(
        item, filters, have, { accountName: AppConfig().accountName, signal })
      if (_searchId === searchId) {
        result.value = {
          xchgStable: getResultsByHave(item, filters, optimisticSearch, 'divine'),
          xchgChaos: getResultsByHave(item, filters, optimisticSearch, 'chaos')
        }
      }
    } catch (err) {
      if (_searchId === searchId) setError(err as Error)
    }
  }

  function setError (err: Error) {
    error.value = err.message
    rateLimitWait.value = (err instanceof RateLimitWaitError) ? err : null
    siteError.value = (err instanceof TradeSiteError) ? err : null
  }

  function getResultsByHave (
    item: ParsedItem,
    filters: ItemFilters,
    preloaded: Array<BulkSearch | null>,
    have: 'divine' | 'chaos'
  ) {
    const _result = shallowRef(
      preloaded.some(res => res?.haveTag === have)
        ? shallowReactive(preloaded.find(res => res?.haveTag === have)!)
        : null)
    const items = shallowRef<PricingResult[]>(_result.value?.listed ?? [])
    let requested: boolean = (_result.value != null)
    const _searchId = searchId

    const listedLazy = computed(() => {
      if (!requested) {
        ;(async function () {
          try {
            requested = true
            _result.value = shallowReactive((await execBulkSearch(
              item, filters, [have], { accountName: AppConfig().accountName }))[0]!
            )
            items.value = _result.value.listed
            const otherHave = (have === 'divine')
              ? result.value?.xchgChaos.listed.value
              : result.value?.xchgStable.listed.value
            // fix best guess we did while making optimistic search; the other
            // tab is not loaded when the first search did not include its currency
            if (otherHave) otherHave.total -= _result.value.total
          } catch (err) {
            if (_searchId === searchId) setError(err as Error)
          }
        })()
      }

      return items.value
    })

    return { listed: _result, listedLazy }
  }

  return { error, rateLimitWait, siteError, result, search }
}

interface MarketRatio extends Pick<PricingResult, 'exchangeAmount' | 'itemAmount'> {
  id: 'market-ratio'
  marketRatio: true
}

function mergeWithMarketRatio (results: readonly PricingResult[], marketRatio: MarketRatio): Array<PricingResult | MarketRatio> {
  if (!results.length) return [marketRatio]

  const out: Array<PricingResult | MarketRatio> = [...results]
  let insertIdx = results.findIndex(result =>
    (result.exchangeAmount / result.itemAmount) >= (marketRatio.exchangeAmount / marketRatio.itemAmount))
  if (insertIdx === -1) {
    insertIdx = results.length
  }
  out.splice(insertIdx, 0, marketRatio)
  return out
}

function useMarketRatioFinder () {
  type MarketRatioMap = Record<'xchgChaos' | 'xchgStable', MarketRatio | undefined>

  const { selected: defaultLeague } = useLeagues()
  const { findPriceByQuery, xchgRate } = usePoeninja()
  const marketRatio = shallowRef<MarketRatioMap>({ xchgChaos: undefined, xchgStable: undefined })

  function find (item: ParsedItem, filters: ItemFilters): void {
    marketRatio.value = { xchgChaos: undefined, xchgStable: undefined }

    if (filters.trade.league !== defaultLeague.value?.id) return

    const detailsId = getDetailsId(item)
    const priceEntry = detailsId && findPriceByQuery(detailsId)
    if (!priceEntry) return

    let xchgChaos: MarketRatio | undefined
    if (priceEntry.chaos < ((xchgRate.value || 9999) * 1.06)) {
      let price: number
      let items: number
      if (priceEntry.chaos > 4) {
        price = priceEntry.chaos
        items = 1
      } else {
        price = (priceEntry.chaos > 1) ? 20 : 10
        items = price / priceEntry.chaos
      }
      xchgChaos = { id: 'market-ratio', marketRatio: true, exchangeAmount: price, itemAmount: items }
    }

    let xchgStable: MarketRatio | undefined
    if (xchgRate.value !== undefined) {
      let price: number
      let items: number
      if (priceEntry.chaos > (xchgRate.value * 0.94)) {
        price = priceEntry.chaos / xchgRate.value
        items = 1
      } else {
        price = (priceEntry.chaos > (xchgRate.value * 0.2)) ? 2 : 1
        items = price * (xchgRate.value / priceEntry.chaos)
      }
      xchgStable = { id: 'market-ratio', marketRatio: true, exchangeAmount: price, itemAmount: items }
    }

    marketRatio.value = { xchgChaos, xchgStable }
  }

  return { marketRatio: readonly(marketRatio), find }
}

export default defineComponent({
  components: { OnlineFilter, TradeLinks, UiErrorBox, RateLimitWaitBox, TradeSiteErrorText },
  emits: ['reset'],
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
  setup (props, ctx) {
    const widget = computed(() => AppConfig<PriceCheckWidget>('price-check')!)
    const { error, rateLimitWait, siteError, result, search } = useBulkApi()
    const { marketRatio, find: findMarketRatio } = useMarketRatioFinder()

    const showBrowser = inject<(url: string) => void>('builtin-browser')!

    const selectedCurr = shallowRef<'xchgChaos' | 'xchgStable'>('xchgChaos')

    const selectedResults = computed(() => {
      const arr = Array<PricingResult | MarketRatio | undefined>(20)
      if (!result.value) return arr

      const listed = result.value[selectedCurr.value].listedLazy.value
      const ratio = marketRatio.value[selectedCurr.value]
      const merged = (ratio !== undefined)
        ? mergeWithMarketRatio(listed.slice(0, 19), ratio)
        : listed
      arr.splice(0, merged.length, ...merged)
      return arr
    })

    watch(result, () => {
      const stableTotal = result.value?.xchgStable.listed.value?.total
      const chaosTotal = result.value?.xchgChaos.listed.value?.total
      if (stableTotal == null) {
        selectedCurr.value = 'xchgChaos'
      } else if (chaosTotal == null) {
        selectedCurr.value = 'xchgStable'
      } else {
        selectedCurr.value = (stableTotal > chaosTotal) ? 'xchgStable' : 'xchgChaos'
      }
    })

    function makeTradeLink (_have?: string[]) {
      const have = _have ?? ((selectedCurr.value === 'xchgStable') ? ['divine'] : ['chaos'])
      const httpPostBody = createTradeRequest(props.filters, props.item, have)
      const httpGetQuery = { exchange: httpPostBody.query }
      return `https://${getTradeEndpoint()}/trade/exchange/${props.filters.trade.league}?q=${JSON.stringify(httpGetQuery)}`
    }

    const { t } = useI18nNs('trade_result')

    return {
      t,
      error,
      rateLimitWait,
      siteError,
      result,
      selectedResults,
      selectedCurr,
      execSearch: () => {
        search(props.item, props.filters)
        findMarketRatio(props.item, props.filters)
      },
      showSeller: computed(() => widget.value.showSeller),
      makeTradeLink,
      openTradeLink () {
        showBrowser(makeTradeLink(['mirror']))
        ctx.emit('reset')
      }
    }
  }
})
</script>

<style lang="postcss" module>
.tableWrap {
  border-radius: var(--el-radius-control);
  background: var(--el-bg-sunken);
  border: 1px solid var(--el-border);
}

.tableHeading {
  @apply sticky top-0;
  @apply p-0 m-0;
  z-index: 1;
  background: var(--el-bg-solid);
  white-space: nowrap;
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--el-text-3);

  & > div {
    line-height: 1.75rem;
    border-bottom: 1px solid var(--el-border);
  }
}

.price {
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--el-text);
}

.currencyImg {
  display: inline-block;
  max-width: none; /* or the column is laid out without the icon */
  width: 1.375rem;
  height: 1.375rem;
  margin: -0.375rem 0 -0.3125rem 0.125rem;
  vertical-align: baseline;
}

.currencyText {
  margin-left: 0.25rem;
  color: var(--el-text-2);
  font-size: 0.8125rem;
}

.accountStatus {
  width: 0.375rem;
  height: 0.375rem;
  border-radius: 100%;
  flex-shrink: 0;
  background: var(--el-positive);
  box-shadow: 0 0 4px rgba(74, 222, 128, 0.6);

  &.offline { background: var(--el-negative); box-shadow: none; }
  &.afk { background: var(--el-warning); box-shadow: none; }
}

.date {
  color: var(--el-text-2);
  font-size: 0.75rem;
}

.badge {
  display: inline-flex;
  align-items: center;
  padding: 0 0.3125rem;
  border-radius: var(--el-radius-chip);
  background: rgba(255, 255, 255, 0.08);
  color: var(--el-text-2);
  font-size: 0.6875rem;
  font-weight: 600;
  line-height: 1.125rem;
  font-variant-numeric: tabular-nums;
}

.badgeYou {
  background: var(--el-accent-soft);
  color: var(--el-accent);
}

.matched {
  display: flex;
  align-items: center;
  gap: 0.375rem;
  color: var(--el-text-2);

  & > b {
    color: var(--el-text);
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }
}

.legacyMessage {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  margin-bottom: 0.75rem;
  padding: 0.5rem 0.75rem;
  border-radius: var(--el-radius-control);
  background: var(--el-accent-soft);
  border: 1px solid rgba(226, 184, 102, 0.25);
  color: var(--el-text);
  text-wrap-style: balance;
  text-align: center;

  & > i {
    color: var(--el-accent);
  }
}

.currSwitch {
  display: inline-flex;
  gap: 0.125rem;
  padding: 0.125rem;
  margin-right: 0.25rem;
  border-radius: 999px;
  background: var(--el-bg-sunken);
  border: 1px solid var(--el-border);

  & > button {
    display: flex;
    align-items: center;
    gap: 0.25rem;
    height: 1.375rem;
    padding: 0 0.5rem 0 0.375rem;
    border-radius: 999px;
    color: var(--el-text-2);
    font-variant-numeric: tabular-nums;
    transition: background-color var(--el-dur) var(--el-ease), color var(--el-dur) var(--el-ease);

    &:hover {
      color: var(--el-text);
    }
  }

  & > button.currActive {
    background: var(--el-bg-raised);
    color: var(--el-text);
    box-shadow: var(--el-highlight), 0 1px 2px rgba(0, 0, 0, 0.4);

    & .currencyIcon {
      filter: none;
    }
  }
}

.currencyIcon {
  width: 1.375rem;
  height: 1.375rem;
  margin: -0.25rem 0;
  filter: grayscale(1) opacity(0.7);
}

.marketRatioRow {
  background: var(--el-accent-soft) !important;
  box-shadow: inset 2px 0 0 var(--el-accent);
}

.marketRatioLabel {
  color: var(--el-accent);
  font-size: 0.75rem;
  font-weight: 600;
}
</style>
