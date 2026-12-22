<template>
  <div class="el-page">
    <SettingGroup :title="t('stash_search.name')" :hint="t('settings.clear_hotkey')">
      <input v-model="title" class="el-input block w-64 mb-3" :placeholder="t('widget.title')">
      <div class="flex flex-col gap-y-2">
        <div v-for="(entry, idx) in entries" :key="entry.id" class="el-card flex flex-col gap-y-2 p-2">
          <div class="flex items-center gap-x-1">
            <input v-model="entry.text" class="el-input flex-1 min-w-0"
              :class="{ '!border-negative': entry.text.length > 250 }"
              :placeholder="t('stash_search.search_text')">
            <!-- Exile Lens: buttons, as dragging does not work in the overlay -->
            <button class="el-icon-btn" :disabled="idx === 0"
              :title="t('stash_search.move_up')" :aria-label="t('stash_search.move_up')" @click="move(idx, -1)">
              <i class="fas fa-arrow-up text-xs" />
            </button>
            <button class="el-icon-btn" :disabled="idx === entries.length - 1"
              :title="t('stash_search.move_down')" :aria-label="t('stash_search.move_down')" @click="move(idx, 1)">
              <i class="fas fa-arrow-down text-xs" />
            </button>
          </div>
          <div class="flex items-center gap-x-2">
            <input v-model="entry.name" class="el-input flex-1 min-w-0"
              :placeholder="t('stash_search.friendly_name')">
            <button class="el-btn el-btn--ghost" @click="removeEntry(entry.id)">{{ t('Remove') }}</button>
            <hotkey-input v-model="entry.hotkey" class="w-48" />
          </div>
        </div>
      </div>
      <button class="btn mt-3" @click="addEntry"><i class="fas fa-plus text-xs" /> {{ t('Add') }}</button>
    </SettingGroup>
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import { useI18n } from 'vue-i18n'
import HotkeyInput from '../settings/HotkeyInput.vue'
import SettingGroup from '../settings/SettingGroup.vue'
import { configProp, configModelValue } from '../settings/utils.js'
import type { StashSearchWidget } from './widget.js'

export default defineComponent({
  name: 'stash_search.name',
  components: { SettingGroup, HotkeyInput },
  props: configProp<StashSearchWidget>(),
  setup (props) {
    const { t } = useI18n()

    return {
      t,
      title: configModelValue(() => props.configWidget, 'wmTitle'),
      entries: configModelValue(() => props.configWidget, 'entries'),
      move (idx: number, by: -1 | 1) {
        const { entries } = props.configWidget
        const [entry] = entries.splice(idx, 1)
        entries.splice(idx + by, 0, entry)
      },
      removeEntry (id: number) {
        props.configWidget.entries = props.configWidget.entries.filter(_ => _.id !== id)
      },
      addEntry () {
        props.configWidget.entries.push({
          id: Math.max(0, ...props.configWidget.entries.map(_ => _.id)) + 1,
          text: '',
          name: '',
          hotkey: null
        })
      }
    }
  }
})
</script>
