<template>
  <Widget :config="config" move-handles="corners" :inline-edit="false">
    <div class="widget-default-style p-1 flex flex-col overflow-y-auto min-h-0" style="min-width: 5rem;">
      <div class="p-1 flex items-center justify-between gap-4">
        <span class="truncate font-semibold">{{ config.wmTitle || t('stash_search.name') }}</span>
        <ui-toggle v-if="hasHotkeys"
          v-model="config.enableHotkeys">{{ t('stash_search.enable_keys') }}</ui-toggle>
      </div>
      <div class="flex flex-col gap-y-1 overflow-y-auto min-h-0">
        <button v-for="entry in config.entries" :key="entry.id"
          @click="stashSearch(entry.text)" :class="$style.searchBtn">
          <span>{{ entry.name || entry.text }}</span>
          <span v-if="entry.hotkey && config.enableHotkeys"
            class="el-kbd ml-1">{{ entry.hotkey }}</span>
        </button>
      </div>
    </div>
  </Widget>
</template>

<script lang="ts">
import type { WidgetSpec } from '../overlay/interfaces.js'
import type { StashSearchWidget } from './widget.js'

export default {
  widget: {
    type: 'stash-search',
    instances: 'multi',
    trNameKey: 'stash_search.name',
    defaultInstances: (): StashSearchWidget[] => {
      return [{
        wmId: 0,
        wmType: 'stash-search',
        wmTitle: 'Map rolling',
        wmWants: 'hide',
        wmZorder: null,
        wmFlags: ['invisible-on-blur'],
        anchor: {
          pos: 'tl',
          x: 35,
          y: 46
        },
        enableHotkeys: true,
        entries: [
          { id: 1, name: '', text: '"Pack Size: +3"', hotkey: null },
          { id: 2, name: '', text: '"cannot be Leeched"', hotkey: null },
          { id: 3, name: '', text: '"cannot Regenerate"', hotkey: null },
          { id: 4, name: '', text: '"less Recovery Rate"', hotkey: null }
        ]
      }, {
        wmId: 0,
        wmType: 'stash-search',
        wmTitle: 'Dump sorting',
        wmWants: 'hide',
        wmZorder: null,
        wmFlags: ['invisible-on-blur'],
        anchor: {
          pos: 'tl',
          x: 56,
          y: 46
        },
        enableHotkeys: true,
        entries: [
          { id: 1, name: '', text: 'Currency', hotkey: null },
          { id: 2, name: '', text: '"Divination Card"', hotkey: null },
          { id: 3, name: '', text: 'Fossil', hotkey: null },
          { id: 4, name: '', text: '"Rarity: Normal"', hotkey: null }
        ]
      }]
    }
  } satisfies WidgetSpec
}
</script>

<script setup lang="ts">
import { inject, computed, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { MainProcess } from '@/web/background/IPC'
import { AppConfig, pushHostConfig } from '@/web/Config'
import { translateReadyMade } from './ready-made'
import type { WidgetManager } from '../overlay/interfaces.js'

import Widget from '../overlay/Widget.vue'
import UiToggle from '@/web/ui/UiToggle.vue'

const props = defineProps<{
  config: StashSearchWidget
}>()

const wm = inject<WidgetManager>('wm')!

if (props.config.wmFlags[0] === 'uninitialized') {
  props.config.wmFlags = ['invisible-on-blur']
  props.config.anchor = {
    pos: 'tl',
    x: (Math.random() * (40 - 20) + 20),
    y: (Math.random() * (40 - 20) + 20)
  }
  props.config.enableHotkeys = true
  props.config.entries = [{
    id: 1, text: 'Currency', name: '', hotkey: null
  }]
  translateReadyMade(props.config, AppConfig().language)
  wm.show(props.config.wmId)
}

function stashSearch (text: string) {
  MainProcess.sendEvent({
    name: 'CLIENT->MAIN::user-action',
    payload: { action: 'stash-search', text }
  })
}

const hasHotkeys = computed(() => props.config
  .entries.some(entry => entry.hotkey != null))

watch(() => props.config.enableHotkeys, () => {
  pushHostConfig()
})

const { t } = useI18n()
</script>

<style lang="postcss" module>
/* Exile Lens: Dark glass */
.searchBtn {
  flex-shrink: 0;
  @apply max-w-sm;
  padding: 0.375rem 0.625rem;
  line-height: 1.125rem;
  border-radius: var(--el-radius-control);
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid var(--el-border);
  color: var(--el-text);
  text-align: left;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  transition: background-color var(--el-dur) var(--el-ease), border-color var(--el-dur) var(--el-ease);

  &:hover {
    background: rgba(255, 255, 255, 0.08);
    border-color: var(--el-border-strong);
  }
}
</style>
