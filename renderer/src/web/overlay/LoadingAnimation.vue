<template>
  <transition
    :enter-active-class="$style.enter"
    :leave-active-class="$style.leave">
    <div :class="$style.widget" v-if="show">
      <div :class="$style.box">
        <span class="el-lens el-lens--lg" :class="$style.mark" />
        <div>
          <div class="text-base font-semibold">Exile Lens</div>
          <p class="text-el-text-2">{{ t('app_is_ready') }}</p>
        </div>
      </div>
    </div>
  </transition>
</template>

<script setup lang="ts">
import { shallowRef } from 'vue'
import { useI18n } from 'vue-i18n'
import { Host } from '@/web/background/IPC'
import { AppConfig } from '@/web/Config'

const { t } = useI18n()

const show = shallowRef(false)

Host.onEvent('MAIN->OVERLAY::overlay-attached', () => {
  if (!show.value && AppConfig().showAttachNotification) {
    show.value = true
    setTimeout(() => { show.value = false }, 2500)
  }
})
</script>

<style lang="postcss" module>
.widget {
  position: absolute;
  display: flex;
  width: 100%;
  justify-content: center;
  bottom: 20%;
  pointer-events: none;
}

.box {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 0.75rem 1.25rem 0.75rem 0.875rem;
  background: var(--el-bg);
  border: 1px solid var(--el-border);
  border-radius: var(--el-radius);
  box-shadow: var(--el-highlight), var(--el-shadow);
  color: var(--el-text);
}

.mark {
  width: 2.25rem;
  height: 2.25rem;
}

.enter {
  animation: el-pop-in 160ms var(--el-ease) both;
}

.leave {
  animation: el-fade-in 160ms var(--el-ease) reverse both;
}
</style>
