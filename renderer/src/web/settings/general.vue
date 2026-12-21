<template>
  <div class="el-page">
    <SettingGroup>
      <SettingRow :label="t(':language')">
        <select v-model="language" class="el-input w-44">
          <option value="en">English</option>
          <option value="ru">Русский</option>
          <option value="cmn-Hant">正體中文</option>
          <option value="ko">한국어</option>
        </select>
      </SettingRow>
      <SettingRow v-if="language === 'cmn-Hant'" :label="t('realm')">
        <SettingChoice v-model="realm"
          :options="[['pc-ggg', t('realm_intl')], ['pc-garena', t('Hotcool')]]" />
      </SettingRow>
      <SettingSwitch v-if="language !== 'en' && realm === 'pc-ggg' && !forcedIntlSite"
        v-model="useIntlSite" :label="t(':use_intl_site')" hint="www.pathofexile.com" />
      <SettingRow :label="t(':font_size')">
        <input v-model.number="fontSize" class="el-input w-16 text-center tabular" />
        <span class="text-el-text-2">px</span>
      </SettingRow>
      <SettingSwitch v-model="newYearTheme"
        :label="t(':new_year_theme')" :hint="t(':new_year_theme_hint')" />
    </SettingGroup>
    <SettingGroup :title="t(':overlay')">
      <SettingRow :label="t(':overlay_bg')" :hint="t(':overlay_bg_hint')">
        <ui-radio v-model="overlayBackground" value="rgba(255, 255, 255, 0)" class="mr-2">{{ t(':overlay_bg_none') }}</ui-radio>
        <input v-model="overlayBackground" class="el-input w-48 text-center tabular" />
      </SettingRow>
      <SettingSwitch v-if="overlayBackground !== 'rgba(255, 255, 255, 0)'"
        v-model="overlayBackgroundClose" :label="t(':overlay_bg_focus_game')" />
      <SettingSwitch v-model="showAttachNotification" :label="t(':show_overlay_ready')" />
    </SettingGroup>
    <SettingGroup advanced :title="t(':advanced')">
      <SettingSwitch v-model="restoreClipboard"
        :label="t(':restore_clipboard')" :hint="t(':restore_clipboard_hint')" />
      <SettingRow wide :label="t(':poe_cfg_file')">
        <input v-model.trim="gameConfig"
          class="el-input w-full" placeholder="...?/My Games/Path of Exile/production_Config.ini">
      </SettingRow>
      <SettingRow :label="t(':window_title')">
        <input v-model="windowTitle" class="el-input w-56" />
      </SettingRow>
    </SettingGroup>
  </div>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue'
import { useI18nNs } from '@/web/i18n'
import UiRadio from '@/web/ui/UiRadio.vue'
import SettingChoice from './SettingChoice.vue'
import SettingGroup from './SettingGroup.vue'
import SettingRow from './SettingRow.vue'
import SettingSwitch from './SettingSwitch.vue'
import { configModelValue, configProp } from './utils'
import { AppConfig } from '@/web/Config'

export default defineComponent({
  name: 'settings.general',
  components: { UiRadio, SettingChoice, SettingGroup, SettingRow, SettingSwitch },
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
