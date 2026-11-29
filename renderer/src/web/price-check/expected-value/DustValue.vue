<template>
  <div class="el-card px-3 py-2 mt-2 text-el-text-2 leading-none tabular">
    {{ t('item.disenchanting') }} <i class="fas fa-arrow-right text-el-text-3 px-1 text-[0.625rem]"></i> <span class="text-el-text font-semibold">{{ item.dustEquivalent!.toLocaleString() }}</span> × <img src="/images/dust.png" class="w-5 -my-5 inline-block" />
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { ParsedItem } from '@/parser'

defineProps<{
  item: ParsedItem
}>()

const { t } = useI18n()
</script>
