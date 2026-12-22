<template>
<div>
  <div :class="$style.window" class="grow layout-column">
    <AppTitleBar @close="cancel" :title="t('settings.title')" />
    <div class="flex grow min-h-0">
      <nav :class="$style.sidebar">
        <template v-for="item of menuItems">
          <button v-if="item.type === 'menu-item'"
            @click="item.select" :class="[$style['menu-item'], { [$style['active']]: item.isSelected }]">
            <i class="fas fa-fw" :class="item.icon" />
            <span class="truncate">{{ item.name }}</span>
          </button>
          <div v-else :class="$style.separator" />
        </template>
        <button v-if="menuItems.length >= 4"
          :class="$style['quit-btn']" @click="quit"><i class="fas fa-fw fa-power-off" /> {{ t('app.quit') }}</button>
      </nav>
      <div class="grow layout-column min-w-0">
        <div class="grow overflow-y-auto" :class="$style.content">
          <component v-if="configClone"
            :is="selectedComponent" :config="configClone" :configWidget="configWidget" />
        </div>
        <div :class="$style.footer">
          <button @click="cancel" class="el-btn el-btn--ghost el-btn--lg">{{ t('Cancel') }}</button>
          <button @click="save" class="el-btn el-btn--primary el-btn--lg" style="min-width: 5.5rem;">{{ t('Save') }}</button>
        </div>
      </div>
    </div>
  </div>
</div>
</template>

<script lang="ts">
import { defineComponent, shallowRef, computed, Component, PropType, nextTick, inject, reactive, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { AppConfig, updateConfig, saveConfig, pushHostConfig, Config } from '@/web/Config'
import { Host } from '@/web/background/IPC'
import type { Widget, WidgetManager, WidgetSpec } from '@/web/overlay/interfaces'
import AppTitleBar from '@/web/ui/AppTitlebar.vue'
import SettingsHotkeys from './hotkeys.vue'
import SettingsChat from './chat.vue'
import SettingsGeneral from './general.vue'
import SettingsAbout from './about.vue'
import SettingsPricecheck from '../price-check/settings-price-check.vue'
import SettingsDebug from './debug.vue'
import SettingsStashSearch from '../stash-search/stash-search-editor.vue'
import SettingsItemcheck from '../item-check/settings-item-check.vue'
import SettingsMaps from '../map-check/settings-maps.vue'
import SettingsMapTimer from '../map-timer/settings-map-timer.vue'

const MENU_ICONS: Record<string, string> = {
  'settings.hotkeys': 'fa-keyboard',
  'settings.chat': 'fa-comment-dots',
  'settings.general': 'fa-sliders',
  'price_check.name': 'fa-coins',
  'map_check.name': 'fa-map',
  'item.info': 'fa-magnifying-glass',
  'stash_search.name': 'fa-box-archive',
  'map_timer.title': 'fa-stopwatch',
  'settings.debug': 'fa-bug',
  'settings.about': 'fa-circle-info'
}

function quit () {
  Host.sendEvent({
    name: 'CLIENT->MAIN::user-action',
    payload: { action: 'quit' }
  })
}

export default defineComponent({
  widget: {
    type: 'settings',
    instances: 'single',
    initInstance: () => {
      return {
        wmId: 0,
        wmType: 'settings',
        wmTitle: '{icon=fa-cog}',
        wmWants: 'hide',
        wmZorder: 'exclusive',
        wmFlags: ['invisible-on-blur', 'ignore-ui-visibility']
      }
    }
  } satisfies WidgetSpec,
  components: { AppTitleBar },
  props: {
    config: {
      type: Object as PropType<Widget>,
      required: true
    }
  },
  setup (props) {
    const wm = inject<WidgetManager>('wm')!
    const { t } = useI18n()

    nextTick(() => {
      props.config.wmWants = 'hide'
    })

    const selectedComponent = shallowRef<Component>(SettingsHotkeys)

    const configClone = shallowRef<Config | null>(null)
    // the language changes at once, also before "Save"
    let savedLanguage: Config['language'] | undefined
    watch(() => props.config.wmWants, (wmWants) => {
      if (wmWants === 'show') {
        configClone.value = reactive(JSON.parse(JSON.stringify(AppConfig())))
        savedLanguage = AppConfig().language
      } else {
        if (savedLanguage && AppConfig().language === configClone.value?.language) {
          AppConfig().language = savedLanguage
        }
        configClone.value = null
        if (selectedWmId.value != null) {
          selectedWmId.value = null
          selectedComponent.value = SettingsHotkeys
        }
      }
    })

    const selectedWmId = shallowRef<number | null>(null)
    const configWidget = computed(() => configClone.value?.widgets.find(w => w.wmId === selectedWmId.value))

    watch(() => props.config.wmFlags, (wmFlags) => {
      const flagStr = wmFlags.find(flag => flag.startsWith('settings::widget='))
      if (flagStr) {
        const _wmId = Number(flagStr.split('=')[1])
        const _widget = wm.widgets.value.find(w => w.wmId === _wmId)!
        selectedWmId.value = _wmId
        selectedComponent.value = menuByType(_widget.wmType)[0][0]
        wm.setFlag(props.config.wmId, flagStr, false)
      }
    }, { deep: true })

    const menuItems = computed(() => flatJoin(
      menuByType(configWidget.value?.wmType)
        .map(group => group.map(component => ({
          name: t(component.name!),
          icon: MENU_ICONS[component.name!] ?? 'fa-circle',
          select () { selectedComponent.value = component },
          isSelected: (selectedComponent.value === component),
          type: 'menu-item' as const
        }))),
      () => ({ type: 'separator' as const })
    ))

    return {
      t,
      save () {
        savedLanguage = undefined
        updateConfig(configClone.value!)
        // saveConfig does nothing while this exclusive widget is shown
        wm.hide(props.config.wmId)
        saveConfig()
        pushHostConfig()
      },
      cancel () {
        wm.hide(props.config.wmId)
      },
      quit,
      menuItems,
      selectedComponent,
      configClone,
      configWidget
    }
  }
})

function menuByType (type?: string) {
  switch (type) {
    case 'price-check':
      return [[SettingsPricecheck]]
    case 'stash-search':
      return [[SettingsStashSearch]]
    case 'item-check':
      return [[SettingsItemcheck, SettingsMaps]]
    default:
      return [
        [SettingsHotkeys, SettingsChat],
        [SettingsGeneral],
        [SettingsPricecheck, SettingsMaps, SettingsItemcheck],
        [SettingsMapTimer],
        [SettingsDebug, SettingsAbout]
      ]
  }
}

function flatJoin<T, J> (arr: T[][], joinEl: () => J) {
  const out: Array<T | J> = []
  for (const nested of arr) {
    out.push(...nested)
    out.push(joinEl())
  }
  return out.slice(0, -1)
}
</script>

<style lang="postcss" module>
.window {
  position: absolute;
  top: 0; bottom: 0; left: 0; right: 0;
  margin: 1.5rem auto 0;
  max-width: 50rem;
  max-height: 38rem;
  overflow: hidden;
  background: var(--el-bg);
  border: 1px solid var(--el-border);
  border-radius: var(--el-radius);
  box-shadow: var(--el-highlight), var(--el-shadow);
  color: var(--el-text);
  animation: el-pop-in 160ms var(--el-ease) both;
}

.sidebar {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 11rem;
  padding: 0.5rem;
  border-right: 1px solid var(--el-border);
  background: rgba(0, 0, 0, 0.18);
}

.menu-item {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  height: 2rem;
  padding: 0 0.625rem;
  border-radius: var(--el-radius-control);
  text-align: left;
  color: var(--el-text-2);
  transition: background-color var(--el-dur) var(--el-ease), color var(--el-dur) var(--el-ease);

  & > i {
    color: var(--el-text-3);
    font-size: 0.8125rem;
    transition: color var(--el-dur) var(--el-ease);
  }

  &:hover {
    background: var(--el-bg-hover);
    color: var(--el-text);
  }

  &.active {
    background: var(--el-bg-raised);
    color: var(--el-accent);
    box-shadow: var(--el-highlight);

    & > i {
      color: var(--el-accent);
    }
  }
}

.separator {
  height: 1px;
  margin: 0.375rem 0.625rem;
  background: var(--el-border);
}

.quit-btn {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  height: 2rem;
  margin-top: auto;
  padding: 0 0.625rem;
  border-radius: var(--el-radius-control);
  color: var(--el-text-3);
  text-align: left;
  transition: background-color var(--el-dur) var(--el-ease), color var(--el-dur) var(--el-ease);

  &:hover {
    color: var(--el-negative);
    background: rgba(248, 113, 113, 0.1);
  }
}

.content {
  background: transparent;
}

.footer {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
  padding: 0.625rem 0.75rem;
  border-top: 1px solid var(--el-border);
  background: rgba(0, 0, 0, 0.18);
}
</style>
