<template>
  <div class="el-page">
    <div class="el-field">
      <div class="el-field__label">{{ t(':language') }}</div>
      <select v-model="language" class="el-input w-40">
        <option value="en">English</option>
        <option value="ru">Русский</option>
        <option value="cmn-Hant">正體中文</option>
        <option value="ko">한국어</option>
      </select>
    </div>
    <div class="el-field" v-if="language === 'cmn-Hant'">
      <div class="el-field__label">{{ t('realm') }}</div>
      <div class="flex gap-x-4">
        <ui-radio v-model="realm" value="pc-ggg">{{ t('realm_intl') }}</ui-radio>
        <ui-radio v-model="realm" value="pc-garena">{{ t('Hotcool') }}</ui-radio>
      </div>
    </div>
    <ui-checkbox v-if="language !== 'en' && realm === 'pc-ggg'"
      v-model="useIntlSite" :disabled="forcedIntlSite"
      :class="{ 'text-el-text-3': forcedIntlSite }">{{ t(':use_intl_site') }} <span class="el-chip">www.pathofexile.com</span></ui-checkbox>
    <div class="el-field">
      <div class="el-field__label">{{ t(':font_size') }}</div>
      <div class="flex items-center gap-2">
        <input v-model.number="fontSize" class="el-input w-16 text-center tabular" />
        <span class="text-el-text-2">px</span>
      </div>
    </div>
    <div>
      <ui-checkbox
        v-model="restoreClipboard">{{ t(':restore_clipboard') }}</ui-checkbox>
      <div class="el-hint mt-1 ml-[22px]">{{ t(':restore_clipboard_hint') }}</div>
    </div>
    <div class="el-field">
      <div class="el-field__label">{{ t(':poe_cfg_file') }}</div>
      <input v-model.trim="gameConfig"
        class="el-input w-full" placeholder="...?/My Games/Path of Exile/production_Config.ini">
    </div>
    <div class="h-px bg-el-border" />
    <div class="el-field">
      <div class="el-field__label">{{ t(':overlay_bg') }}</div>
      <div class="flex gap-4 items-center">
        <input v-model="overlayBackground" class="el-input w-52 text-center tabular" />
        <ui-radio v-model="overlayBackground" value="rgba(255, 255, 255, 0)">{{ t(':overlay_bg_none') }}</ui-radio>
      </div>
    </div>
    <ui-checkbox v-if="overlayBackground !== 'rgba(255, 255, 255, 0)'"
      v-model="overlayBackgroundClose">{{ t(':overlay_bg_focus_game') }}</ui-checkbox>
    <ui-checkbox
      v-model="showAttachNotification">{{ t(':show_overlay_ready') }}</ui-checkbox>
    <ui-checkbox
      v-model="newYearTheme">{{ t(':new_year_theme') }}</ui-checkbox>
    <div class="el-field">
      <div class="el-field__label">{{ t(':window_title') }}</div>
      <input v-model="windowTitle" class="el-input w-full" />
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue'
import { useI18nNs } from '@/web/i18n'
import UiRadio from '@/web/ui/UiRadio.vue'
import UiCheckbox from '@/web/ui/UiCheckbox.vue'
import { configModelValue, configProp } from './utils'
import { AppConfig } from '@/web/Config'

export default defineComponent({
  name: 'settings.general',
  components: { UiRadio, UiCheckbox },
  props: configProp(),
  setup (props) {
    const { t } = useI18nNs('settings')

    return {
      t,
      fontSize: configModelValue(() => props.config, 'fontSize'),
      overlayBackgroundClose: configModelValue(() => props.config, 'overlayBackgroundClose'),
      overlayBackground: configModelValue(() => props.config, 'overlayBackground'),
      gameConfig: configModelValue(() => props.config, 'gameConfig'),
      language: computed<typeof props.config.language>({
        get () { return props.config.language },
        set (value) {
          props.config.language = value
          AppConfig().language = value
          if (value !== 'cmn-Hant') {
            props.config.realm = 'pc-ggg'
          }
          props.config.useIntlSite = (props.config.realm === 'pc-ggg' && value === 'cmn-Hant')
        }
      }),
      realm: computed<typeof props.config.realm>({
        get () { return props.config.realm },
        set (value) {
          props.config.realm = value
          props.config.useIntlSite = (value === 'pc-ggg' && props.config.language === 'cmn-Hant')
        }
      }),
      useIntlSite: configModelValue(() => props.config, 'useIntlSite'),
      forcedIntlSite: computed(() => props.config.realm === 'pc-ggg' && props.config.language === 'cmn-Hant'),
      restoreClipboard: configModelValue(() => props.config, 'restoreClipboard'),
      newYearTheme: configModelValue(() => props.config, 'newYearTheme'),
      showAttachNotification: configModelValue(() => props.config, 'showAttachNotification'),
      windowTitle: configModelValue(() => props.config, 'windowTitle')
    }
  }
})
</script>
