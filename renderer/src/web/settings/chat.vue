<template>
  <div class="el-page">
    <div class="flex flex-col gap-3">
      <div class="el-group !gap-2" v-for="(command, idx) in commands" :key="idx">
        <input v-model.trim="command.text" class="el-input w-full" placeholder="/command" />
        <div class="flex items-center gap-x-2">
          <ui-toggle v-model="command.send">{{ t('settings.chat_cmd_send') }}</ui-toggle>
          <button @click="removeCommand(idx)" class="el-btn el-btn--ghost el-btn--danger ml-auto"><i class="fas fa-trash-can text-xs"></i> {{ t('Remove') }}</button>
          <hotkey-input v-model="command.hotkey" class="w-48" />
        </div>
      </div>
    </div>
    <div>
      <button @click="addComand" class="el-btn"><i class="fas fa-plus text-xs text-el-text-2"></i> {{ t('settings.chat_cmd_add') }}</button>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import UiToggle from '@/web/ui/UiToggle.vue'
import { configProp } from './utils'
import HotkeyInput from './HotkeyInput.vue'

export default defineComponent({
  name: 'settings.chat',
  components: { HotkeyInput, UiToggle },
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
