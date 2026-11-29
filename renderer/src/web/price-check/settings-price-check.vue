<template>
  <div class="el-page">
    <div class="el-field" v-if="!leagues.error.value">
      <div class="flex items-center gap-2">
        <span class="el-section-title">{{ t('league') }}</span>
        <button class="el-btn el-btn--ghost !h-6 !px-2 text-xs" @click="leagues.load()" :disabled="leagues.isLoading.value"><i class="fas fa-rotate-right"></i> {{ t('Refresh') }}</button>
      </div>
      <div v-if="leagues.isLoading.value" class="flex items-center gap-2 text-el-text-2">
        <span class="el-spinner" /> {{ t('app.leagues_loading') }}</div>
      <template v-else-if="leagues.list.value.length">
        <div class="flex flex-col gap-1.5 items-start whitespace-nowrap">
          <ui-radio v-for="league of leagues.list.value" :key="league.id"
            v-model="leagueId" :value="league.id">{{ league.id }}</ui-radio>
        </div>
        <div class="flex items-center gap-x-2 mt-1">
          <div class="text-el-text-2">{{ t('settings.private_league') }}</div>
          <input v-model="customLeagueId" placeholder="My League (PL12345)" class="el-input flex-1" />
        </div>
      </template>
    </div>
    <ui-error-box v-else>
      <template #name>{{ t('app.leagues_failed') }}</template>
      <p>{{ t('app.leagues_failed_help_alt') }}</p>
      <template #actions>
        <button class="el-btn el-btn--primary" @click="leagues.load()">{{ t('Retry') }}</button>
      </template>
    </ui-error-box>
    <div class="el-field">
      <div class="el-field__label">{{ t('settings.account_name') }}</div>
      <input v-model="accountName" class="el-input w-full" />
    </div>
    <div class="el-field">
      <div class="el-field__label">{{ t(':show_seller') }}</div>
      <div class="flex gap-x-4">
        <ui-radio v-model="showSeller" :value="false">{{ t('No') }}</ui-radio>
        <ui-radio v-model="showSeller" value="account">{{ t('settings.account_name') }}</ui-radio>
        <ui-radio v-model="showSeller" value="ign">{{ t('settings.last_char_name') }}</ui-radio>
      </div>
      <div class="el-hint italic">{{ t(':highlight_hint') }}</div>
    </div>
    <div class="el-field">
      <div class="el-field__label">{{ t(':fill_rolls') }}</div>
      <div class="flex items-center gap-x-6">
        <div class="flex items-center gap-1.5">
          <span class="text-el-text-2">+-</span>
          <input v-model.number="searchStatRange" class="el-input w-16 text-center tabular" />
          <span class="text-el-text-2">%</span>
        </div>
        <ui-radio v-model="searchStatRange" :value="0">{{ t(':fill_roll_exact') }}</ui-radio>
      </div>
    </div>
    <div class="flex flex-col gap-3">
      <ui-checkbox
        v-model="activateStockFilter">{{ t(':select_stock') }}</ui-checkbox>
      <ui-checkbox
        v-model="requestPricePrediction">{{ t(':show_prediction') }} <span class="el-chip">www.poeprices.info</span></ui-checkbox>
      <ui-checkbox
        v-model="showCursor">{{ t(':cursor_pos') }}</ui-checkbox>
    </div>
    <div class="el-group">
      <div class="el-group__title">{{ t(':default_settings') }}</div>
      <online-filter-core class="text-el-text-2"
        api="trade" context="settings" :filters="onlineFilter" />
    </div>
    <div :class="builtinBrowser ? 'el-notice el-notice--warning flex-col !gap-1' : ''">
      <ui-checkbox v-model="builtinBrowser">{{ t(':enable_browser') }}</ui-checkbox>
      <div v-if="builtinBrowser" class="pl-6 text-el-text-2">{{ t(':builtin_browser_warning') }}</div>
    </div>
    <div class="el-group">
      <div class="el-group__title"><i class="fas fa-triangle-exclamation text-warning mr-1.5"></i>{{ t(':warn_expensive') }}</div>
      <ui-checkbox :values="['app', 'api']"
        v-model="collapseListings">{{ t(':accurate_collapsed') }}</ui-checkbox>
      <div class="el-field">
        <div class="el-field__label">{{ t(':auto_search') }}</div>
        <div class="flex gap-x-6">
          <ui-toggle v-if="hotkeyQuick"
            v-model="smartInitialSearch">
            <span class="el-kbd">{{ hotkeyQuick }}</span>
          </ui-toggle>
          <ui-toggle v-if="hotkeyLocked"
            v-model="lockedInitialSearch">
            <span class="el-kbd">{{ hotkeyLocked }}</span>
          </ui-toggle>
        </div>
      </div>
      <div class="el-field">
        <div class="el-field__label">{{ t(':extra_delay') }}</div>
        <div class="flex items-center gap-2">
          <input v-model.number="apiLatencySeconds" class="el-input w-16 text-center tabular" />
          <span class="text-el-text-2">{{ t('seconds') }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue'
import { useI18nNs } from '@/web/i18n'
import UiRadio from '@/web/ui/UiRadio.vue'
import UiCheckbox from '@/web/ui/UiCheckbox.vue'
import UiToggle from '@/web/ui/UiToggle.vue'
import UiErrorBox from '@/web/ui/UiErrorBox.vue'
import OnlineFilterCore from './trade/OnlineFilterCore.vue'
import { ItemFilters } from './filters/interfaces.js'
import { configModelValue, configProp, findWidget } from '../settings/utils.js'
import type { PriceCheckWidget } from '@/web/overlay/interfaces'
import { useLeagues } from '../background/Leagues'

export default defineComponent({
  name: 'price_check.name',
  components: { UiRadio, UiCheckbox, UiToggle, UiErrorBox, OnlineFilterCore },
  props: configProp(),
  setup (props) {
    const configWidget = computed(() => findWidget<PriceCheckWidget>('price-check', props.config)!)

    const leagues = useLeagues()
    const { t } = useI18nNs('price_check')

    return {
      t,
      leagueId: configModelValue(() => props.config, 'leagueId'),
      customLeagueId: computed<string>({
        get: () => !leagues.list.value.some(league => league.id === props.config.leagueId)
          ? props.config.leagueId ?? ''
          : '',
        set: (value) => { props.config.leagueId = value }
      }),
      accountName: configModelValue(() => props.config, 'accountName'),
      showSeller: configModelValue(() => configWidget.value, 'showSeller'),
      activateStockFilter: configModelValue(() => configWidget.value, 'activateStockFilter'),
      showCursor: configModelValue(() => configWidget.value, 'showCursor'),
      builtinBrowser: configModelValue(() => configWidget.value, 'builtinBrowser'),
      requestPricePrediction: configModelValue(() => configWidget.value, 'requestPricePrediction'),
      collapseListings: configModelValue(() => configWidget.value, 'collapseListings'),
      hotkeyQuick: computed(() => configWidget.value.hotkey
        ? `${configWidget.value.hotkeyHold} + ${configWidget.value.hotkey}`
        : null),
      hotkeyLocked: computed(() => configWidget.value.hotkeyLocked),
      smartInitialSearch: configModelValue(() => configWidget.value, 'smartInitialSearch'),
      lockedInitialSearch: configModelValue(() => configWidget.value, 'lockedInitialSearch'),
      searchStatRange: computed<number>({
        get () {
          return configWidget.value.searchStatRange
        },
        set (value) {
          if (typeof value !== 'number') return

          if (value >= 0 && value <= 50) {
            configWidget.value.searchStatRange = value
          }
        }
      }),
      apiLatencySeconds: computed<number>({
        get () {
          return configWidget.value.apiLatencySeconds
        },
        set (value) {
          if (typeof value !== 'number') return

          configWidget.value.apiLatencySeconds = Math.min(Math.max(value, 0.5), 10)
        }
      }),
      leagues,
      onlineFilter: {
        get league () { return props.config.leagueId! },
        get offline () { return false },
        get listed () { return null },
        get onlineInLeague () { return false },
        get currency () { return configWidget.value.defaultCurrency },
        set currency (value) { configWidget.value.defaultCurrency = value },
        get merchantOnly () { return configWidget.value.merchantOnly },
        set merchantOnly (value) { configWidget.value.merchantOnly = value },
        collapseListings: 'api',
        collapseMerchant: false
      } satisfies ItemFilters['trade']
    }
  }
})
</script>
