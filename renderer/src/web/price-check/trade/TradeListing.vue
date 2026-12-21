<template>
  <div v-if="!error" class="layout-column min-h-0" style="height: auto;">
    <div v-if="item.info.exchangeable" :class="$style.legacyMessage">
      <i class="fas fa-circle-info" />
      <span>{{ t(':legacy_bulk_xchg_msg') }}</span>
    </div>
    <div class="mb-2 flex items-center gap-x-1">
      <div :class="$style.matched" class="mr-1">
        <span>{{ t(':matched') }}</span>
        <span v-if="!list" class="el-spinner" />
        <b v-else>{{ list.total }}{{ list.inexact ? '+' : '' }}</b>
      </div>
      <online-filter v-if="list" :filters="filters" api="trade" />
      <div class="flex-1"></div>
      <trade-links v-if="list"
        :get-link="makeTradeLink" />
    </div>
    <div class="layout-column overflow-y-auto overflow-x-hidden" :class="$style.tableWrap">
      <table class="table-stripped w-full tabular">
        <thead>
          <tr class="text-left">
            <th :class="$style.tableHeading">
              <div class="px-2">{{ t(':price') }}</div>
            </th>
            <th v-if="item.stackSize" :class="$style.tableHeading">
              <div class="px-2">{{ t(':stock') }}</div>
            </th>
            <th v-if="filters.itemLevel" :class="$style.tableHeading">
              <div class="px-2">{{ t(':item_level') }}</div>
            </th>
            <th v-if="item.category === 'Gem'" :class="$style.tableHeading">
              <div class="px-2">{{ t(':gem_level') }}</div>
            </th>
            <th v-if="filters.quality || item.category === 'Gem'" :class="$style.tableHeading">
              <div class="px-2">{{ t(':quality') }}</div>
            </th>
            <th v-if="item.info.refName === `Facetor's Lens`" :class="$style.tableHeading">
              <div class="px-2">{{ t(':stored_experience') }}</div>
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
          <template v-for="(result, idx) in groupedResults">
            <tr v-if="!result" :key="idx">
              <td colspan="100" class="text-transparent">***</td>
            </tr>
            <tr v-else :key="result.id">
              <td class="px-2 whitespace-nowrap">
                <!-- Exile Lens: the marks stand in a column of their own, not right after each price -->
                <div :class="$style.priceCell">
                  <span :class="{ 'line-through': result.priceCurrency === 'exalted' }"><span :class="$style.price">{{ result.priceAmount }}</span><img v-if="result.priceCurrency === 'chaos'" src="/images/chaos.png" :class="$style.currencyImg" :alt="result.priceCurrency"><img v-else-if="result.priceCurrency === 'divine'" src="/images/divine.png" :class="$style.currencyImg" :alt="result.priceCurrency"><img v-else-if="result.priceCurrency === 'exalted'" src="/images/exa.png" :class="$style.currencyImg" :alt="result.priceCurrency"><span v-else :class="$style.currencyText">{{ result.priceCurrency }}</span></span>
                  <span v-if="result.listedTimes > 2" :class="$style.badge">× {{ result.listedTimes }}</span>
                  <span v-else-if="!result.hasFee" :class="$style.stashListing">
                    <img :class="$style.stashIcon" src="/images/stash.png">
                    <i v-if="!result.hasNote" class="fas fa-question" />
                  </span>
                </div>
              </td>
              <td v-if="item.stackSize" class="px-2 text-right">{{ result.stackSize }}</td>
              <td v-if="filters.itemLevel" class="px-2 whitespace-nowrap text-right">{{ result.itemLevel }}</td>
              <td v-if="item.category === 'Gem'" class="pl-2 whitespace-nowrap">{{ result.level }}</td>
              <td v-if="filters.quality || item.category === 'Gem'" class="px-2 whitespace-nowrap text-blue-300 text-right">{{ result.quality }}</td>
              <td v-if="item.info.refName === `Facetor's Lens`" class="px-2 text-right">{{ result.storedExperience }}</td>
              <td class="pr-2 pl-4 whitespace-nowrap">
                <div class="inline-flex items-center">
                  <div :class="[$style.accountStatus, $style[result.accountStatus]]"></div>
                  <div class="ml-1.5" :class="$style.date">{{ result.relativeDate }}</div>
                </div>
                <span v-if="!showSeller && result.isMine" :class="[$style.badge, $style.badgeYou]" class="ml-1">{{ t('You') }}</span>
              </td>
              <!-- Exile Lens: max-w-0 = only the width the other columns leave, so a long name ends with "…" -->
              <td v-if="showSeller" class="max-w-0 px-2 whitespace-nowrap">
                <span v-if="result.isMine" :class="[$style.badge, $style.badgeYou]">{{ t('You') }}</span>
                <div v-else :class="$style.date" class="truncate"
                  :title="showSeller === 'ign' ? result.ign : result.accountName">{{ showSeller === 'ign' ? result.ign : result.accountName }}</div>
              </td>
            </tr>
          </template>
        </tbody>
      </table>
    </div>
  </div>
  <rate-limit-wait-box v-else-if="rateLimitWait" :wait="rateLimitWait"
    @retry="execSearch" @open-browser="openTradeLink" />
  <ui-error-box v-else>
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
import { defineComponent, computed, PropType, inject, shallowReactive, shallowRef } from 'vue'
import { useI18nNs } from '@/web/i18n'
import UiErrorBox from '@/web/ui/UiErrorBox.vue'
import { requestTradeResultList, requestResults, createTradeRequest, PricingResult, SearchResult } from './pathofexile-trade'
import { getTradeEndpoint } from './common'
import { AppConfig } from '@/web/Config'
import { PriceCheckWidget } from '@/web/overlay/interfaces'
import { ItemFilters, FilterOrGroup } from '../filters/interfaces'
import { ParsedItem } from '@/parser'
import OnlineFilter from './OnlineFilter.vue'
import TradeLinks from './TradeLinks.vue'
import RateLimitWaitBox from './RateLimitWaitBox.vue'
import TradeSiteErrorText from './TradeSiteErrorText.vue'
import { RateLimitWaitError } from './RateLimitWaitError'
import { TradeSiteError } from './TradeSiteError'

const SHOW_RESULTS = 20
const API_FETCH_LIMIT = 100
const MIN_NOT_GROUPED = 7
const MIN_GROUPED = 10

function useTradeApi () {
  let searchId = 0
  let controller = new AbortController()
  let collapseMerchant = false
  const error = shallowRef<string | null>(null)
  const rateLimitWait = shallowRef<RateLimitWaitError | null>(null)
  const siteError = shallowRef<TradeSiteError | null>(null)
  const searchResult = shallowRef<SearchResult | null>(null)
  const fetchResults = shallowRef<PricingResult[]>([])

  const groupedResults = computed(() => {
    const out: Array<PricingResult & { listedTimes: number }> = []
    for (const result of fetchResults.value) {
      if (result == null) break
      if (out.length === 0 || (result.hasFee && !collapseMerchant)) {
        out.push({ listedTimes: 1, ...result })
        continue
      }
      const existingRes = out.find((added, idx) =>
        (
          added.accountName === result.accountName &&
          added.priceCurrency === result.priceCurrency &&
          added.priceAmount === result.priceAmount
        ) ||
        (
          added.accountName === result.accountName &&
          (out.length - idx) <= 2 // last or prev
        )
      )
      if (existingRes) {
        if (existingRes.stackSize) {
          existingRes.stackSize += result.stackSize!
        } else {
          existingRes.listedTimes += 1
        }
      } else {
        out.push({ listedTimes: 1, ...result })
      }
    }
    return out
  })

  async function search (filters: ItemFilters, stats: FilterOrGroup[]) {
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
      searchResult.value = null
      const _fetchResults: PricingResult[] = shallowReactive([])
      fetchResults.value = _fetchResults

      const request = createTradeRequest(filters, stats)
      const _searchResult = await requestTradeResultList(request, filters.trade.league, signal)
      if (_searchId !== searchId) {
        return
      }
      searchResult.value = _searchResult
      collapseMerchant = filters.trade.collapseMerchant

      // first two req are parallel, then sequential on demand
      {
        const r1 = (_searchResult.result.length > 0)
          ? requestResults(_searchResult.id, _searchResult.result.slice(0, 10), { accountName: AppConfig().accountName, signal })
              .then(results => { _fetchResults.push(...results) })
          : Promise.resolve()
        const r2 = (_searchResult.result.length > 10)
          ? requestResults(_searchResult.id, _searchResult.result.slice(10, 20), { accountName: AppConfig().accountName, signal })
              .then(results => r1
                .then(() => { _fetchResults.push(...results) }))
          : Promise.resolve()
        await Promise.all([r1, r2])
      }

      let fetched = 20
      async function fetchMore (): Promise<void> {
        if (_searchId !== searchId) return
        const totalGrouped = groupedResults.value.length
        const totalNotGrouped = groupedResults.value.reduce((len, res) =>
          res.listedTimes <= 2 ? len + 1 : len, 0)
        if (
          (totalNotGrouped < MIN_NOT_GROUPED || totalGrouped < MIN_GROUPED) &&
          fetched < _searchResult.result.length &&
          fetched < API_FETCH_LIMIT
        ) {
          await requestResults(_searchResult.id, _searchResult.result.slice(fetched, fetched + 10), { accountName: AppConfig().accountName, signal })
            .then(results => { _fetchResults.push(...results) })
          fetched += 10
          return fetchMore()
        }
      }
      await fetchMore()
    } catch (err) {
      if (_searchId === searchId) {
        error.value = (err as Error).message
        if (err instanceof RateLimitWaitError) rateLimitWait.value = err
        if (err instanceof TradeSiteError) siteError.value = err
      }
    }
  }

  return { error, rateLimitWait, siteError, searchResult, groupedResults, search }
}

export default defineComponent({
  components: { OnlineFilter, TradeLinks, UiErrorBox, RateLimitWaitBox, TradeSiteErrorText },
  emits: ['reset'],
  props: {
    filters: {
      type: Object as PropType<ItemFilters>,
      required: true
    },
    stats: {
      type: Array as PropType<FilterOrGroup[]>,
      required: true
    },
    item: {
      type: Object as PropType<ParsedItem>,
      required: true
    }
  },
  setup (props, ctx) {
    const widget = computed(() => AppConfig<PriceCheckWidget>('price-check')!)

    const { error, rateLimitWait, siteError, searchResult, groupedResults, search } = useTradeApi()

    const showBrowser = inject<(url: string) => void>('builtin-browser')!

    function makeTradeLink () {
      return (searchResult.value)
        ? `https://${getTradeEndpoint()}/trade/search/${props.filters.trade.league}/${searchResult.value.id}`
        : `https://${getTradeEndpoint()}/trade/search/${props.filters.trade.league}?q=${JSON.stringify(createTradeRequest(props.filters, props.stats))}`
    }

    const { t } = useI18nNs('trade_result')

    return {
      t,
      list: searchResult,
      groupedResults: computed(() => [
        ...groupedResults.value,
        ...(groupedResults.value.length < SHOW_RESULTS
          ? Array<undefined>(SHOW_RESULTS - groupedResults.value.length)
          : [])
      ]),
      execSearch: () => { search(props.filters, props.stats) },
      error,
      rateLimitWait,
      siteError,
      showSeller: computed(() => widget.value.showSeller),
      makeTradeLink,
      openTradeLink () {
        showBrowser(makeTradeLink())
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

.priceCell {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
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

.stashListing {
  position: relative;
  flex-shrink: 0;

  & > i {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--el-text-2);
    text-shadow: 1px 1px 1px black;
  }
}

.stashIcon {
  filter: grayscale(1) opacity(0.5);
  display: block;
  max-width: none;
  height: 1.25rem;
}
</style>
