<template>
  <widget :config="config" move-handles="corners" :removable="false" readonly>
    <div class="widget-default-style flex flex-col min-h-0 p-2" style="width: 26rem;">
      <div class="px-1 pb-1.5 font-semibold">{{ t(':title') }}</div>
      <p v-if="!config.entries.length" class="px-1 pb-1 text-el-text-2">{{ t(':empty') }}</p>
      <div class="flex flex-col gap-y-1 min-h-0 overflow-y-auto">
        <div v-for="entry in config.entries" :key="entry.id"
          class="el-card flex flex-col gap-0.5 px-2 py-1.5">
          <div class="flex items-center gap-2">
            <span class="min-w-0 flex-1 truncate">{{ entry.name }}</span>
            <span v-if="entry.last" class="shrink-0 font-semibold tabular">{{ entry.last.price ?? t(':no_listings') }}</span>
            <button class="btn shrink-0" :disabled="busy.has(entry.id)" @click="check(entry)">{{ t(':check') }}</button>
            <button class="el-icon-btn" :title="t('Browser')" :aria-label="t('Browser')" @click="openSite(entry)">
              <i class="fas fa-arrow-up-right-from-square text-xs" />
            </button>
            <button class="el-icon-btn" :title="t(':remove')" :aria-label="t(':remove')" @click="removeSavedSearch(entry.id)">
              <i class="fas fa-times text-xs" />
            </button>
          </div>
          <div v-if="entry.details" class="truncate text-xs text-el-text-2" :title="entry.details">{{ entry.details }}</div>
          <div v-if="errors.get(entry.id)" class="text-xs text-negative" role="alert">{{ errors.get(entry.id) }}</div>
          <div v-else-if="entry.last" class="text-xs text-el-text-2">
            <template v-if="entry.previous">{{ t(':was', [entry.previous]) }} · </template>
            {{ t(':matched', [entry.last.total]) }}
            <template v-if="ago(entry.last.time)"> · {{ ago(entry.last.time) }}</template>
            <template v-if="entry.league !== league"> · {{ entry.league }}</template>
          </div>
        </div>
      </div>
    </div>
  </widget>
</template>

<script lang="ts">
import type { WidgetSpec } from '../overlay/interfaces'
import type { SavedSearch, SavedSearchesWidget } from './widget'

export default {
  widget: {
    type: 'saved-searches',
    instances: 'single',
    trNameKey: 'saved_searches.title',
    initInstance: (): SavedSearchesWidget => {
      return {
        wmId: 0,
        wmType: 'saved-searches',
        wmTitle: '{icon=fa-star}',
        wmWants: 'hide',
        wmZorder: null,
        wmFlags: ['invisible-on-blur'],
        anchor: { pos: 'tl', x: 35, y: 20 },
        entries: []
      }
    }
  } satisfies WidgetSpec
}
</script>

<script setup lang="ts">
import { reactive } from 'vue'
import { DateTime } from 'luxon'
import { useI18nNs } from '@/web/i18n'
import { useLeagues } from '@/web/background/Leagues'
import { usePoeninja } from '@/web/background/Prices'
import { getTradeEndpoint } from '../price-check/trade/common'
import { RateLimitWaitError } from '../price-check/trade/RateLimitWaitError'
import { TradeSiteError } from '../price-check/trade/TradeSiteError'
import { checkSavedSearch, removeSavedSearch } from './saved-searches'

import Widget from '../overlay/Widget.vue'

defineProps<{ config: SavedSearchesWidget }>()

const { t } = useI18nNs('saved_searches')
const { selectedId: league } = useLeagues()
const { xchgRate } = usePoeninja()

const busy = reactive(new Set<number>())
const errors = reactive(new Map<number, string>())

async function check (entry: SavedSearch) {
  if (busy.has(entry.id)) return
  busy.add(entry.id)
  errors.delete(entry.id)
  try {
    const last = await checkSavedSearch(entry, xchgRate.value)
    if (entry.last && entry.last.price !== last.price) {
      entry.previous = entry.last.price ?? t(':no_listings')
    }
    entry.last = last
  } catch (err) {
    errors.set(entry.id, errorText(err as Error))
  } finally {
    busy.delete(entry.id)
  }
}

function errorText (err: Error): string {
  if (err instanceof RateLimitWaitError) return t('trade_result.wait_countdown', [err.seconds])
  return (err instanceof TradeSiteError)
    ? t(`trade_result.site_${err.kind}`, [err.status])
    : err.message
}

function openSite (entry: SavedSearch) {
  window.open(`https://${getTradeEndpoint()}/trade/search/${entry.league}?q=${encodeURIComponent(JSON.stringify(entry.body))}`)
}

function ago (time: number) {
  // right after a check luxon would say "in 0 sec."
  if (Date.now() - time < 60_000) return ''
  return DateTime.fromMillis(time).toRelative({ style: 'short' }) ?? ''
}
</script>
