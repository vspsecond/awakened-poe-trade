<template>
  <div :style="{ 'min-height': (loading || error) ? '4.5rem' : undefined }">
    <div v-if="loading" class="py-3 flex justify-center items-center gap-3">
      <span class="el-spinner" />
      <div>
        <div>Getting price prediction...</div>
        <div class="el-hint">Powered by poeprices.info</div>
      </div>
    </div>
    <div v-else-if="price">
      <div class="flex items-center gap-3 mb-3 px-3 py-2 rounded-control bg-el-raised border shadow-highlight" style="min-height: 3.5rem;">
        <item-quick-price class="flex-1 min-w-0 text-xl font-bold"
          :price="price"
          :item-img="item.info.icon"
          :item-base="item.uniqueBase ?? item.info"
          approx
        />
        <div class="text-right">
          <div class="el-chip tabular" :class="{ '!text-warning': price.confidence < 78 }">
            <i v-if="price.confidence < 78" class="fas fa-exclamation-triangle"></i>
            <span>{{ price.confidence }}{{ '\u2009' }}%</span>
          </div>
          <div class="text-xs text-el-text-2 leading-none mt-1">Confidence</div>
        </div>
      </div>
      <div v-if="!showContrib" class="flex justify-between items-center">
        <button @click="showContrib = true" class="el-btn el-btn--ghost -ml-2">Contribution to predicted price<i class="fas fa-chevron-down btn-icon"></i></button>
        <div class="flex" v-if="!feedbackSent && (price.confidence < 83)">
          <button class="el-btn el-btn--ghost mr-1"
            @click="openWebsite"><i class="fas fa-arrow-up-right-from-square text-xs"></i></button>
          <feedback-option :item="item" :prediction="price" @sent="feedbackSent = true" option="low" />
          <feedback-option :item="item" :prediction="price" @sent="feedbackSent = true" option="fair" />
          <feedback-option :item="item" :prediction="price" @sent="feedbackSent = true" option="high" />
        </div>
        <button v-else
          class="el-btn el-btn--ghost" @click="openWebsite">by poeprices.info</button>
      </div>
      <table v-else>
        <thead>
          <th></th>
          <th class="text-el-text-2 text-left font-normal pl-2">
            <button @click="showContrib = false">Contribution to predicted price<i class="fas fa-chevron-up btn-icon ml-2"></i></button>
          </th>
        </thead>
        <tbody class="align-top">
          <tr v-for="expl in price.explanation" :key="expl.name">
            <td class="text-right text-el-text-2 whitespace-nowrap tabular">{{ expl.contrib }}&nbsp;%</td>
            <td class="pl-2 truncate w-full" style="max-width: 0;">{{ expl.name }}</td>
          </tr>
        </tbody>
      </table>
    </div>
    <ui-error-box v-else-if="error">
      <template #name>Failed to get price prediction</template>
      <p>Error: {{ error }}</p>
    </ui-error-box>
  </div>
</template>

<script lang="ts">
import { defineComponent, watch, ref, PropType } from 'vue'
import UiErrorBox from '@/web/ui/UiErrorBox.vue'
import { getExternalLink, RareItemPrice, requestPoeprices } from './poeprices'
import FeedbackOption from './FeedbackOption.vue'
import ItemQuickPrice from '@/web/ui/ItemQuickPrice.vue'
import { ParsedItem } from '@/parser'

export default defineComponent({
  name: 'PricePrediction',
  components: { FeedbackOption, ItemQuickPrice, UiErrorBox },
  props: {
    item: {
      type: Object as PropType<ParsedItem>,
      required: true
    }
  },
  setup (props) {
    const price = ref<RareItemPrice | null>(null)
    const error = ref<string | null>(null)
    const loading = ref(false)
    const showContrib = ref(false)
    const feedbackSent = ref(false)

    watch(() => props.item, async () => {
      try {
        loading.value = true
        error.value = null
        price.value = null
        showContrib.value = false
        feedbackSent.value = false
        price.value = await requestPoeprices(props.item)
      } catch (err) {
        error.value = (err as Error).message
      } finally {
        loading.value = false
      }
    }, { immediate: true })

    function openWebsite () {
      window.open(getExternalLink(props.item))
    }

    return {
      price,
      error,
      loading,
      showContrib,
      feedbackSent,
      openWebsite
    }
  }
})
</script>
