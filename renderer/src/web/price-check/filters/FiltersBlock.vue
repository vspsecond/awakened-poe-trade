<template>
  <div>
    <div class="flex flex-wrap items-center pb-3 gap-1.5">
      <filter-btn-logical v-if="searchSub"
        :filter="searchSub" :text="searchSub.name ?? searchSub.baseType!" />
      <filter-btn-numeric v-if="filters.linkedSockets"
        :filter="filters.linkedSockets" :name="t('item.linked_sockets')" />
      <filter-btn-numeric v-if="filters.mapTier"
        :filter="filters.mapTier" :name="t('item.map_tier')" />
      <filter-btn-logical v-if="filters.mapCompletionReward" readonly
        :filter="{ disabled: false }" :text="t('item.map_foil_reward', [filters.mapCompletionReward.name])" />
      <filter-btn-numeric v-if="filters.areaLevel"
        :filter="filters.areaLevel" :name="t('item.area_level')" />
      <filter-btn-numeric v-if="filters.sentinelCharge"
        :filter="filters.sentinelCharge" :name="t('item.sentinel_charge')" />
      <filter-btn-numeric v-if="filters.itemLevel"
        :filter="filters.itemLevel" :name="t('item.item_level')" />
      <filter-btn-numeric v-if="filters.stackSize"
        :filter="filters.stackSize" :name="t('item.stock')" />
      <filter-btn-numeric v-if="filters.whiteSockets"
        :filter="filters.whiteSockets" :name="t('item.white_sockets')" />
      <filter-btn-numeric v-if="filters.gemLevel"
        :filter="filters.gemLevel" :name="t('item.gem_level')" />
      <filter-btn-numeric v-if="filters.quality"
        :filter="filters.quality" :name="t('item.quality')" />
      <filter-btn-logical v-if="filters.notCatalysed"
        :filter="filters.notCatalysed" :text="t('item.not_catalysed')" />
      <template v-if="filters.influences">
        <filter-btn-logical v-for="influence of filters.influences" :key="influence.value"
          :filter="influence" :text="influence.value" :img="`/images/influence-${influence.value}.png`" />
      </template>
      <filter-btn-logical v-if="filters.rarity?.value === 'magic'"
        :filter="filters.rarity" text="Magic" />
      <filter-btn-logical v-if="filters.unidentified"
        :filter="filters.unidentified" :text="t('item.unidentified')" />
      <filter-btn-logical v-if="filters.veiled"
        :filter="filters.veiled" :text="t('item.veiled')" />
      <filter-btn-logical v-if="filters.foil"
        :filter="filters.foil" :text="t('item.foil_unique')" />
      <filter-btn-logical v-if="filters.mirrored && !filters.mirrored.hidden" active
        :filter="filters.mirrored" :text="t(filters.mirrored.disabled ? 'item.not_mirrored' : 'item.mirrored')" />
      <filter-btn-logical v-if="filters.split && !filters.split.hidden" active
        :filter="filters.split" :text="t(filters.split.disabled ? 'item.not_split' : 'item.split')" />
      <filter-btn-logical v-if="hasStats"
        :collapse="statsVisibility.disabled"
        :filter="statsVisibility"
        :active="totalSelectedMods > 0"
        :text="(totalSelectedMods > 0)
          ? t('filters.selected_some', [totalSelectedMods, stats.length])
          : t('filters.selected_none')"
      />
    </div>
    <div v-if="!statsVisibility.disabled && hasStats" class="mb-3">
      <div class="flex mb-2" v-if="presets.length > 1">
        <div :class="$style.segmented">
          <button v-for="preset in presets"
            :class="[$style.presetBtn, { [$style.active]: preset.active }]"
            @click="selectPreset(preset.id)"
          >{{ t(preset.id) }}</button>
        </div>
      </div>
      <form @submit.prevent="handleStatsSubmit" :class="$style.list">
        <template v-for="filter of filteredStats">
          <filter-group v-if="filter.group" :key="`group_${filter.meta.tag}_${filter.meta.text}`"
            :group="filter"
            :item="item" />
          <filter-modifier v-else :key="`${filter.tag}_${filter.text}`"
            :filter="filter"
            :item="item"
            :show-sources="showFilterSources" />
        </template>
        <div v-if="!filteredStats.length && !showUnknownMods"
          class="py-3 px-3 text-center text-el-text-2"><i class="fas fa-filter text-el-text-3 mr-1.5" />{{ t('filters.empty') }}</div>
        <template v-if="showUnknownMods">
          <unknown-modifier v-for="stat of item.unknownModifiers" :key="stat.type + '/' + stat.text"
            :stat="stat" />
        </template>
        <input type="submit" class="hidden" />
      </form>
      <div class="flex items-center gap-x-4 pt-2">
        <button @click="statsVisibility.disabled = !statsVisibility.disabled" class="el-btn el-btn--ghost -ml-2"
          >{{ t('filters.collapse') }} <i class="fas fa-chevron-up text-xs text-el-text-3"></i></button>
        <ui-toggle v-if="filteredStats.length !== stats.length"
          v-model="showHidden" class="text-el-text-2">{{ t('filters.hidden_toggle') }}</ui-toggle>
        <ui-toggle
          v-model="showFilterSources" class="ml-auto text-el-text-2">{{ t('filters.mods_toggle') }}</ui-toggle>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent, watch, shallowRef, shallowReactive, computed, PropType } from 'vue'
import { useI18n } from 'vue-i18n'
import UiToggle from '@/web/ui/UiToggle.vue'
import FilterModifier from './FilterModifier.vue'
import FilterGroup from './FilterGroup.vue'
import FilterBtnNumeric from './FilterBtnNumeric.vue'
import FilterBtnLogical from './FilterBtnLogical.vue'
import UnknownModifier from './UnknownModifier.vue'
import { ItemFilters, FilterOrGroup } from './interfaces'
import { ParsedItem, ItemRarity, ItemCategory } from '@/parser'

export default defineComponent({
  name: 'FiltersBlock',
  emits: ['submit', 'preset'],
  components: {
    FilterModifier,
    FilterGroup,
    FilterBtnNumeric,
    FilterBtnLogical,
    UnknownModifier,
    UiToggle
  },
  props: {
    presets: {
      type: Array as PropType<Array<{ id: string, active: boolean }>>,
      required: true
    },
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
    const statsVisibility = shallowReactive({ disabled: false })
    const showHidden = shallowRef(false)
    const showFilterSources = shallowRef(false)

    watch(() => props.item, () => {
      showHidden.value = false
      statsVisibility.disabled = false
    })

    const showUnknownMods = computed(() =>
      props.item.unknownModifiers.length &&
      props.item.category !== ItemCategory.Sentinel &&
      props.item.category !== ItemCategory.Map
    )

    const { t } = useI18n()

    return {
      t,
      statsVisibility,
      showHidden,
      showFilterSources,
      totalSelectedMods: computed(() => {
        return props.stats.filter(stat => {
          if (stat.group) {
            return !stat.meta.disabled
          }
          return !stat.disabled
        }).length
      }),
      filteredStats: computed(() => {
        const show = showHidden.value
        return props.stats.filter(s => {
          if (s.group) {
            return Boolean(s.meta.hidden) === show
          }
          return Boolean(s.hidden) === show
        })
      }),
      searchSub: computed(() => {
        const { filters } = props
        const activeSearch = (filters.searchRelaxed && !filters.searchRelaxed.disabled)
          ? filters.searchRelaxed
          : filters.searchExact
        return activeSearch.sub
      }),
      showUnknownMods,
      hasStats: computed(() =>
        props.stats.length ||
        (showUnknownMods.value && props.item.rarity === ItemRarity.Unique) ||
        props.presets.length > 1),
      handleStatsSubmit () {
        ctx.emit('submit')
      },
      selectPreset (id: string) {
        ctx.emit('preset', id)
      }
    }
  }
})
</script>

<style lang="postcss" module>
.segmented {
  display: inline-flex;
  gap: 0.125rem;
  padding: 0.125rem;
  border-radius: 999px;
  background: var(--el-bg-sunken);
  border: 1px solid var(--el-border);
}

.presetBtn {
  min-width: 3rem;
  height: 1.5rem;
  padding: 0 0.75rem;
  border-radius: 999px;
  color: var(--el-text-2);
  white-space: nowrap;
  transition: background-color var(--el-dur) var(--el-ease), color var(--el-dur) var(--el-ease);

  &:hover {
    color: var(--el-text);
  }

  &.active {
    background: var(--el-bg-raised);
    color: var(--el-accent);
    box-shadow: var(--el-highlight), 0 1px 2px rgba(0, 0, 0, 0.4);
  }
}

.list {
  border-radius: var(--el-radius-control);
  background: var(--el-bg-sunken);
  border: 1px solid var(--el-border);
}
</style>
