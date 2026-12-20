<template>
  <button :class="[$style.button, { [$style.limited]: isLimited }]"
    @click="showRateLimitState = !showRateLimitState" v-bind="$attrs"><i class="fas fa-gauge-high" /> {{ t(':rate_limits') }}</button>
  <div v-if="showRateLimitState"
    class="el-menu p-3 text-el-text-2 text-xs mb-10 ml-6 absolute bottom-0 flex flex-col gap-2 tabular" v-bind="$attrs">
    <div v-for="limit in limits" :key="limit.policy">
      <div class="font-semibold text-el-text" :class="{ '!text-warning': limit.hasQueue }">{{ t(':rate_policy', [limit.policy]) }}</div>
      <div>
        <div v-for="(rule, idx) in limit.rules" :key="idx">
          <span>{{ t(':rate_rule', [rule.active, rule.max, rule.window]) }}</span>
          <span v-if="rule.queue" class="pl-1">{{ t(':rate_queue', [rule.queue]) }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { computed, defineComponent } from 'vue'
import { RATE_LIMIT_RULES } from './common'
import { PriceCheckWidget } from '@/web/overlay/interfaces'
import { AppConfig } from '@/web/Config'
import { useI18nNs } from '@/web/i18n'

export default defineComponent({
  inheritAttrs: false,
  setup () {
    const widget = computed(() => AppConfig<PriceCheckWidget>('price-check')!)

    const limits = computed(() => {
      const LIMITS = [
        { policy: 'trade-search-request-limit', rules: RATE_LIMIT_RULES.SEARCH },
        { policy: 'trade-exchange-request-limit', rules: RATE_LIMIT_RULES.EXCHANGE },
        { policy: 'trade-fetch-request-limit', rules: RATE_LIMIT_RULES.FETCH }
      ]

      return LIMITS.map((limit) => ({
        policy: limit.policy,
        hasQueue: Array.from(limit.rules).some(rl => rl.queue.value),
        rules: Array.from(limit.rules).map(rl => ({
          max: rl.max,
          window: rl.window,
          active: rl.stack.length,
          queue: rl.queue.value
        }))
      }))
    })

    const isLimited = computed(() => limits.value.some(limit => limit.hasQueue))

    const showRateLimitState = computed<boolean>({
      get () {
        return widget.value.showRateLimitState
      },
      set (value) {
        widget.value.showRateLimitState = value
      }
    })

    const { t } = useI18nNs('trade_result')

    return {
      t,
      limits,
      showRateLimitState,
      isLimited
    }
  }
})
</script>

<style lang="postcss" module>
.button {
  @apply mx-6;
  display: flex;
  align-items: center;
  gap: 0.375rem;
  height: 1.75rem;
  padding: 0 0.75rem;
  border-radius: var(--el-radius-control) var(--el-radius-control) 0 0;
  background: var(--el-bg-raised);
  border: 1px solid var(--el-border);
  border-bottom: none;
  color: var(--el-text-3);
  font-size: 0.75rem;
  box-shadow: var(--el-highlight);
  position: absolute;
  bottom: 0;
  transition: color var(--el-dur) var(--el-ease);

  &:hover {
    color: var(--el-text);
  }
}

.limited {
  background: rgba(60, 46, 12, 0.95);
  border-color: rgba(251, 191, 36, 0.45);
  color: var(--el-warning);

  /* Animate.css */
  :global {
    animation: shakeX;
    animation-duration: 0.6s;
  }
}
</style>
