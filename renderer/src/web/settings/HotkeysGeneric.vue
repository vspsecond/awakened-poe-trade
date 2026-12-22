<template>
  <SettingGroup v-for="(group, idx) of groups" :key="group.translationKey"
    :title="t(group.translationKey)" :hint="idx === 0 ? hint : undefined">
    <SettingsHotkey v-for="item in group.items" :key="item.translationKey"
      :schema="item" />
  </SettingGroup>
  <SettingGroup v-if="singles.length || $slots.default">
    <SettingsHotkey v-for="item in singles" :key="item.translationKey"
      :schema="item" />
    <slot />
  </SettingGroup>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import SettingGroup from './SettingGroup.vue'
import SettingsHotkey, { HotkeySchema as SingleHotkey } from '../settings/SettingsHotkey.vue'

export type HotkeySchema = SingleHotkey | HotkeyGroup

interface HotkeyGroup {
  readonly translationKey: string
  readonly items: SingleHotkey[]
}

const props = defineProps<{
  hotkeys: readonly HotkeySchema[]
  /** shown next to the first group's title */
  hint?: string
}>()

const groups = computed(() => props.hotkeys.filter((entry): entry is HotkeyGroup => 'items' in entry))
const singles = computed(() => props.hotkeys.filter((entry): entry is SingleHotkey => !('items' in entry)))

const { t } = useI18n()
</script>
