<template>
  <div class="widget-default-style overflow-hidden"
    style="min-width: 20rem; max-width: min(100vw - var(--game-panel), 30rem);">
    <div class="flex items-center gap-2 px-3 py-2" :class="$style.header">
      <div class="font-poe flex-1 truncate">{{ mapName }}</div>
      <div class="el-hint">{{ t('map_check.profile') }}</div>
      <div class="flex gap-0.5">
        <button
          v-for="profile in profiles" :key="profile.text"
          @click="profile.select"
          :class="[$style.profile, { [$style.active]: profile.active }]"
        >{{ profile.text }}</button>
      </div>
    </div>
    <FullscreenImage v-if="image"
      :class="$style.screenshot" :src="image" />
    <div :class="$style.body">
      <div v-if="item.mapArea && MEMORY_MAPS.includes(item.mapArea.refName)"
        :class="$style.mavenReminder">
        <img src="/images/maven-witness.png" class="w-8">
        <span>{{ t('map_check.maven_reminder') }}</span>
      </div>
      <div v-if="!mapStats.length" class="el-hint px-3 py-1 text-center">
        {{ t('map_check.no_mods') }}
      </div>
      <div v-else class="flex flex-col gap-0.5">
        <MapStatButton v-for="stat in mapStats" :key="stat.matcher"
          :stat="stat" :config="config" />
        <div v-for="stat of unknownModifiers" :key="stat.type + '/' + stat.text"
          class="py-1 px-2">
          <span class="text-warning">{{ t('Not recognized modifier') }} &mdash;</span> {{ stat.text }}
        </div>
      </div>
    </div>
    <div v-if="hasOutdatedTranslation"
      class="el-hint px-3 py-2" :class="$style.outdated">{{ t('map_check.has_outdated') }}</div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { ItemRarity, ParsedItem } from '@/parser'
import { ModifierType } from '@/parser/modifiers'
import { prepareMapStat } from './prepare-map-stats'
import { type MapCheckConfig, isOutdated } from './common.js'

import MapStatButton from './MapStatButton.vue'
import FullscreenImage from '@/web/ui/FullscreenImage.vue'

const props = defineProps<{
  item: ParsedItem,
  config: MapCheckConfig
}>()

const { t } = useI18n()

const MEMORY_MAPS = [
  'Courtyard of Wasting',
  'Chambers of Impurity',
  'Theatre of Lies'
]

const hasOutdatedTranslation = computed<boolean>(() => {
  const { profile } = props.config
  return props.config.selectedStats
    .some(entry => isOutdated(profile, entry))
})

const mapName = computed(() => {
  const { item } = props
  if (item.info.area?.blighted) {
    return item.info.name
  }
  return item.mapArea?.name ?? item.info.name
})

const image = computed(() => {
  const { item } = props
  if (
    (item.rarity === ItemRarity.Unique && item.isUnidentified) ||
    item.info.area?.blighted
  ) return

  return item.info.area?.screenshot ??
    item.mapArea?.area?.screenshot
})

const mapStats = computed(() => props.item.statsByType
  .filter(calc => calc.type === ModifierType.Explicit)
  .map(calc => prepareMapStat(calc)))

const unknownModifiers = computed(() => props.item.unknownModifiers
  .filter(mod => mod.type === ModifierType.Explicit))

const profiles = computed(() => {
  const ROMAN_NUMERALS = ['I', 'II', 'III']
  return ROMAN_NUMERALS.map((text, i) => ({
    text,
    active: (props.config.profile === i + 1),
    select: () => { props.config.profile = i + 1 }
  }))
})
</script>

<style lang="postcss" module>
.header {
  background: var(--el-bg-raised);
  border-bottom: 1px solid var(--el-border);
}

.profile {
  width: 1.75rem;
  height: 1.5rem;
  border: 1px solid transparent;
  border-radius: var(--el-radius-chip);
  color: var(--el-text-2);

  &:hover {
    background: rgba(255, 255, 255, 0.08);
  }

  &.active {
    background: var(--el-accent-soft);
    border-color: var(--el-accent-line);
    color: var(--el-accent);
  }
}

.screenshot {
  aspect-ratio: 21 / 9;
  background: var(--el-bg-sunken);
  border-bottom: 1px solid var(--el-border);
}

.body {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  padding: 0.375rem;
}

.mavenReminder {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.125rem 0.5rem;
  white-space: pre-wrap;
  color: var(--el-text-2);
  line-height: 1.25;
}

.outdated {
  border-top: 1px solid var(--el-border);
}
</style>
