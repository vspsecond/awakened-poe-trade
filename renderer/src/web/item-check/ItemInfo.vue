<template>
  <div class="widget-default-style flex flex-col overflow-hidden"
    style="min-width: 20rem; max-width: min(100vw - var(--game-panel), 30rem);">
    <div class="font-poe truncate text-center px-3 py-2" :class="$style.itemName">{{ itemName }}</div>
    <div class="flex items-center gap-1 p-2">
      <button class="btn flex-1" @click="openWiki">wiki</button>
      <button class="btn flex-1" @click="openPoedb">poedb</button>
      <button v-if="showCoE" class="btn flex-1" @click="openCoE">CoE</button>
      <button class="btn flex-1 whitespace-nowrap ml-1" @click="stashSearch">{{ t('item.find_in_stash') }}</button>
    </div>
    <div v-if="weaponDPS || item.dustEquivalent" class="tabular" :class="$style.numbers">
      <template v-if="weaponDPS">
        <div>{{ t('item.physical_dps', [weaponDPS.phys]) }}</div>
        <div>{{ t('item.elemental_dps', [weaponDPS.elem]) }}</div>
        <div>{{ t('item.total_dps', [weaponDPS.total]) }}</div>
      </template>
      <div v-if="item.dustEquivalent" class="flex gap-1 items-center">{{ t('item.disenchanting') }}: {{ item.dustEquivalent.toLocaleString() }} <img src="/images/dust.png" class="w-5"></div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { ParsedItem } from '@/parser'
import * as actions from './hotkeyable-actions'

const props = defineProps<{
  item: ParsedItem
}>()

const { t } = useI18n()

function stashSearch () { actions.findSimilarItems(props.item) }
function openWiki () { actions.openWiki(props.item) }
function openPoedb () { actions.openPoedb(props.item) }
function openCoE () { actions.openCoE(props.item) }

const showCoE = computed(() => {
  const { item } = props
  return item.info.craftable && !item.isCorrupted && !item.isMirrored
})

const weaponDPS = computed(() => {
  const { item } = props
  if (!item.weaponAS) return undefined
  const pdps = Math.round(item.weaponAS * (item.weaponPHYSICAL ?? 0))
  const edps = Math.round(item.weaponAS * (item.weaponELEMENTAL ?? 0))
  return { phys: pdps, elem: edps, total: pdps + edps }
})

const itemName = computed(() => props.item.info.name)
</script>

<style lang="postcss" module>
.itemName {
  background: var(--el-bg-raised);
  border-bottom: 1px solid var(--el-border);
}

.numbers {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-bottom: 0.625rem;
  color: var(--el-text-2);
}
</style>
