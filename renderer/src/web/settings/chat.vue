<template>
  <div class="el-page">
    <SettingGroup v-if="commands.length">
      <div class="flex items-center gap-2 px-3 py-1.5" v-for="(command, idx) in commands" :key="idx">
        <input v-model.trim="command.text" class="el-input flex-1 min-w-0" placeholder="/command" />
        <hotkey-input v-model="command.hotkey" class="w-36" />
        <button @click="command.send = !command.send" class="el-icon-btn" :class="{ 'is-active': command.send }"
          :aria-pressed="command.send" :title="t('settings.chat_cmd_send')"><i class="fas fa-arrow-turn-down fa-rotate-90"></i></button>
        <button @click="removeCommand(idx)" class="el-icon-btn hover:!text-negative"
          :title="t('Remove')"><i class="fas fa-trash-can text-xs"></i></button>
      </div>
    </SettingGroup>
    <div>
      <button @click="addComand" class="el-btn"><i class="fas fa-plus text-xs text-el-text-2"></i> {{ t('settings.chat_cmd_add') }}</button>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { configProp } from './utils'
import HotkeyInput from './HotkeyInput.vue'
import SettingGroup from './SettingGroup.vue'

export default defineComponent({
  name: 'settings.chat',
  components: { HotkeyInput, SettingGroup },
  props: configProp(),
  setup (props) {
    const { t } = useI18n()

    return {
      t,
      commands: computed(() => props.config.commands),
      addComand () {
        props.config.commands.push({
          text: '',
          hotkey: null,
          send: true
        })
      },
      removeCommand (idx: number) {
        props.config.commands.splice(idx, 1)
      }
    }
  }
})
</script>
