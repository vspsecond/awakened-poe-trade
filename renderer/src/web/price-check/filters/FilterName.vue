<template>
  <div class="filter-name">
    <button class="filter-name__label font-poe-sc"
      :class="[`rarity-${rarity}`, { 'is-exact': showAsActive }]"
      @click="toggleAccuracy">{{ label }}</button>
    <button v-if="filters.corrupted" class="filter-name__corrupted" @click="toggleCorrupted">
      <span v-if="!filters.corrupted.value" class="el-chip">{{ t('item.not_corrupted') }}</span>
      <span v-else-if="filters.corrupted.twice" class="el-chip is-corrupted">{{ t('item.twice_corrupted') }}</span>
      <span v-else class="el-chip is-corrupted">{{ t('item.corrupted') }}</span>
    </button>
  </div>
</template>

<script lang="ts">
import { defineComponent, PropType, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { ItemCategory, type ParsedItem } from '@/parser'
import type { ItemFilters } from './interfaces'
import { CATEGORY_TO_TRADE_ID } from '../trade/pathofexile-trade'

export default defineComponent({
  name: 'FilterName',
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
    const { t } = useI18n()

    const label = computed(() => {
      const { filters } = props
      const activeSearch = (filters.searchRelaxed && !filters.searchRelaxed.disabled)
        ? filters.searchRelaxed
        : filters.searchExact

      if (activeSearch.name) {
        return activeSearch.name
      }
      if (activeSearch.baseType) {
        return activeSearch.baseType
      }
      if (activeSearch.category) {
        const tradeId = CATEGORY_TO_TRADE_ID.get(activeSearch.category)!
        return t('item_category.prop', [t(`item_category.${tradeId.replace('.', '_')}`)])
      }

      return '??? Report if you see this text'
    })

    const showAsActive = computed(() => {
      const { filters } = props

      const activeSearch = (filters.searchRelaxed && !filters.searchRelaxed.disabled)
        ? filters.searchRelaxed
        : filters.searchExact
      if (activeSearch.sub && !activeSearch.sub.disabled) {
        return false
      }
      return filters.searchRelaxed?.disabled
    })

    // name colour like in game (display only)
    const rarity = computed(() => {
      const { item } = props
      if (item.category === ItemCategory.Gem) return 'gem'
      if (item.category === ItemCategory.Currency) return 'currency'
      if (item.category === ItemCategory.DivinationCard) return 'divcard'
      return String(item.rarity ?? 'normal').toLowerCase()
    })

    function toggleAccuracy () {
      const { filters } = props
      if (filters.searchRelaxed) {
        filters.searchRelaxed.disabled = !filters.searchRelaxed.disabled
      }
    }

    function toggleCorrupted () {
      const { filters } = props
      if (filters.corrupted) {
        filters.corrupted.value = !filters.corrupted.value
      }
    }

    return {
      t,
      label,
      showAsActive,
      rarity,
      toggleAccuracy,
      toggleCorrupted
    }
  }
})
</script>

<style lang="postcss">
.filter-name {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  margin-bottom: 0.5rem;
  white-space: nowrap;
}

.filter-name__label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  padding: 0.125rem 0.5rem;
  margin-left: -0.5rem;
  border-radius: var(--el-radius-control);
  border: 1px solid transparent;
  font-size: 1.0625rem;
  line-height: 1.5rem;
  text-align: left;
  transition: background-color var(--el-dur) var(--el-ease), border-color var(--el-dur) var(--el-ease);

  &:hover {
    background: var(--el-bg-hover);
  }

  &.is-exact {
    border-color: var(--el-accent-line);
    background: var(--el-accent-soft);
  }
}

/* PoE item rarity colours */
.rarity-normal { color: #c8c8c8; }
.rarity-magic { color: #8888ff; }
.rarity-rare { color: #ffff77; }
.rarity-unique { color: #af6025; }
.rarity-gem { color: #1ba29b; }
.rarity-currency { color: #aa9e82; }
.rarity-divcard { color: #0ebaff; }

.filter-name__corrupted {
  flex-shrink: 0;

  & .is-corrupted {
    color: #f87171;
    background: rgba(248, 113, 113, 0.12);
    border-color: rgba(248, 113, 113, 0.35);
  }

  &:hover .el-chip {
    border-color: var(--el-border-strong);
  }
}
</style>
