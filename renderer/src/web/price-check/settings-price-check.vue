<template>
  <div class="el-page">
    <ui-error-box v-if="leagues.error.value">
      <template #name>{{ t('app.leagues_failed') }}</template>
      <p>{{ t('app.leagues_failed_help_alt') }}</p>
      <template #actions>
        <button class="el-btn el-btn--primary" @click="leagues.load()">{{ t('Retry') }}</button>
      </template>
    </ui-error-box>
    <SettingGroup>
      <template v-if="!leagues.error.value">
        <SettingRow :label="t('league')">
          <button class="el-icon-btn" @click="leagues.load()" :disabled="leagues.isLoading.value"
            :title="t('Refresh')"><i class="fas fa-rotate-right text-xs"></i></button>
          <span v-if="leagues.isLoading.value" class="flex items-center gap-2 text-el-text-2">
            <span class="el-spinner" /> {{ t('app.leagues_loading') }}</span>
          <SettingChoice v-else-if="leagueOptions.length"
            v-model="leagueId" :options="leagueOptions" list />
        </SettingRow>
        <SettingRow v-if="!leagues.isLoading.value && leagues.list.value.length" :label="t('settings.private_league')">
          <input v-model="customLeagueId" placeholder="My League (PL12345)" class="el-input w-56" />
        </SettingRow>
      </template>
      <SettingRow :label="t('settings.account_name')" :hint="t(':highlight_hint')">
        <input v-model="accountName" class="el-input w-56" />
      </SettingRow>
      <SettingRow :label="t(':show_seller')">
        <SettingChoice v-model="showSeller"
          :options="[[false, t('No')], ['account', t('settings.account_name')], ['ign', t('settings.last_char_name')]]" />
      </SettingRow>
    </SettingGroup>
    <SettingGroup :title="t(':search')">
      <SettingRow :label="t(':fill_rolls')" :hint="t(':fill_rolls_hint')">
        <span class="text-el-text-2">±</span>
        <input v-model.number="searchStatRange" class="el-input w-16 text-center tabular" />
        <span class="text-el-text-2">%</span>
      </SettingRow>
      <SettingRow v-if="hotkeyQuick || hotkeyLocked" :label="t(':auto_search')" :hint="t(':auto_search_hint')">
        <ui-toggle v-if="hotkeyQuick"
          v-model="smartInitialSearch">
          <span class="el-kbd">{{ hotkeyQuick }}</span>
        </ui-toggle>
        <ui-toggle v-if="hotkeyLocked" class="ml-3"
          v-model="lockedInitialSearch">
          <span class="el-kbd">{{ hotkeyLocked }}</span>
        </ui-toggle>
      </SettingRow>
      <SettingSwitch v-model="activateStockFilter" :label="t(':select_stock')" />
    </SettingGroup>
    <SettingGroup :title="t(':default_settings')">
      <SettingSwitch v-model="onlineFilter.merchantOnly" :label="t('online_filter.merchant_toggle')" />
      <SettingRow :label="t(':filter_currency')">
        <SettingChoice v-model="onlineFilter.currency" list :options="[
          [null, t('online_filter.currency_any')],
          ['chaos', t('online_filter.currency_only_chaos')],
          ['divine', t('online_filter.currency_only_div')],
          ['chaos_divine', t('online_filter.currency_chaos_div')]
        ]" />
      </SettingRow>
    </SettingGroup>
    <SettingGroup :title="t(':display')">
      <SettingSwitch v-model="requestPricePrediction">
        {{ t(':show_prediction') }} <span class="el-chip ml-1">www.poeprices.info</span>
      </SettingSwitch>
      <SettingSwitch v-model="showCursor" :label="t(':cursor_pos')" />
    </SettingGroup>
    <SettingGroup advanced :title="t('settings.advanced')">
      <SettingSwitch :label="t(':accurate_collapsed')" :hint="t(':warn_expensive')"
        :model-value="collapseListings === 'app'"
        @update:model-value="collapseListings = $event ? 'app' : 'api'" />
      <SettingRow :label="t(':extra_delay')" :hint="t(':extra_delay_hint')">
        <input v-model.number="apiLatencySeconds" class="el-input w-16 text-center tabular" />
        <span class="text-el-text-2">{{ t('seconds') }}</span>
      </SettingRow>
      <SettingSwitch v-model="builtinBrowser" :label="t(':enable_browser')" />
      <div v-if="builtinBrowser" class="px-3 py-2 text-xs text-warning">{{ t(':builtin_browser_warning') }}</div>
    </SettingGroup>
  </div>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue'
import { useI18nNs } from '@/web/i18n'
import UiToggle from '@/web/ui/UiToggle.vue'
import UiErrorBox from '@/web/ui/UiErrorBox.vue'
import SettingChoice from '../settings/SettingChoice.vue'
import SettingGroup from '../settings/SettingGroup.vue'
import SettingRow from '../settings/SettingRow.vue'
import SettingSwitch from '../settings/SettingSwitch.vue'
import { ItemFilters } from './filters/interfaces.js'
import { configModelValue, configProp, findWidget } from '../settings/utils.js'
import type { PriceCheckWidget } from '@/web/overlay/interfaces'
import { useLeagues } from '../background/Leagues'

export default defineComponent({
  name: 'price_check.name',
  components: { UiToggle, UiErrorBox, SettingChoice, SettingGroup, SettingRow, SettingSwitch },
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
      // with the private league, which is not in the list
      leagueOptions: computed(() => {
        const ids = leagues.list.value.map(league => league.id)
        const { leagueId } = props.config
        if (ids.length && leagueId && !ids.includes(leagueId)) ids.push(leagueId)
        return ids.map(id => [id, id] as const)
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
