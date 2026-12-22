<template>
  <div v-if="result" :class="[$style['wrapper'], $style[clickPosition]]">
    <div v-if="'error' in result" class="p-3 text-el-text-2">
      {{ result.error }}
    </div>
    <div v-if="'related' in result" class="flex-1 p-2 w-1/2">
      <div v-for="item in result.related" :key="item.name"
        :class="{ [$style.highlight]: item.highlight }" class="rounded-control px-1.5 py-0.5">
        <item-quick-price currency-text fraction class="text-base"
          :price="item.price"
          :item-img="item.icon" />
        <div :class="$style.name">{{ item.name }}</div>
      </div>
    </div>
    <div v-if="'items' in result && result.items.length" class="flex-1 p-2 w-1/2">
      <div v-for="item in result.items" :key="item.name" class="px-1.5 py-0.5">
        <item-quick-price currency-text fraction class="text-base"
          :price="item.price"
          :item-img="item.icon" />
        <div :class="$style.name">{{ item.name }}</div>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, PropType } from 'vue'
import { BaseType, ITEM_BY_REF, ITEM_DROP } from '@/assets/data'
import { usePoeninja, CurrencyValue } from '@/web/background/Prices'
import { getDetailsId } from '../trends/getDetailsId'
import { ParsedItem } from '@/parser'
import ItemQuickPrice from '@/web/ui/ItemQuickPrice.vue'

const { findPriceByQuery, autoCurrency } = usePoeninja()

function findItemByQueryId (queryId: string): BaseType | undefined {
  const [ns, encodedName] = queryId.split('::')
  const [name, variant] = encodedName.split(' // ')
  let found = ITEM_BY_REF(ns as unknown as BaseType['namespace'], name)
  if (found && ns === 'UNIQUE') {
    const filtered = found.filter(unique => unique.unique!.base === variant)
    if (filtered.length) found = filtered
  }
  // return any first item
  if (found && found.length) return found[0]
}

function findPriceByQueryId (queryId: string) {
  const [ns, encodedName] = queryId.split('::')
  const [name, variant] = encodedName.split(' // ')
  const priceEntry = findPriceByQuery({ ns, name, variant })
  if (priceEntry) {
    return autoCurrency(priceEntry.chaos)
  }
}

function getItemPrices (queryId: string) {
  const dropEntry = ITEM_DROP.find(entry => entry.query.includes(queryId))
  if (!dropEntry) return null

  const out = {
    related: [] as Array<{ name: string, icon: string, price?: CurrencyValue, highlight: boolean }>,
    items: [] as Array<{ name: string, icon: string, price?: CurrencyValue }>
  }
  for (const itemId of dropEntry.query) {
    const dbItem = findItemByQueryId(itemId)
    // Exile Lens: a name the item data lacks does not hide the others
    if (!dbItem) continue

    out.related.push({
      icon: dbItem.icon,
      name: dbItem.name,
      price: findPriceByQueryId(itemId),
      highlight: (itemId === queryId)
    })
  }
  for (const itemId of dropEntry.items) {
    const dbItem = findItemByQueryId(itemId)
    if (!dbItem) continue

    out.items.push({
      icon: dbItem.icon,
      name: dbItem.name,
      price: findPriceByQueryId(itemId)
    })
  }

  return out
}

export default defineComponent({
  components: { ItemQuickPrice },
  props: {
    item: {
      type: Object as PropType<ParsedItem | null>,
      default: null
    },
    clickPosition: {
      type: String,
      required: true
    }
  },
  setup (props) {
    const result = computed(() => {
      if (!props.item) return

      const queryId = getDetailsId(props.item)
      if (!queryId) return

      return getItemPrices(`${queryId.ns}::${queryId.name}${queryId.variant ? ` // ${queryId.variant}` : ''}`)
    })

    return { result }
  }
})
</script>

<style lang="postcss" module>
.wrapper {
  display: flex;
  margin-top: 1.5rem;
  max-width: min(100%, 24rem);
  background: var(--el-bg);
  border: 1px solid var(--el-border);
  box-shadow: var(--el-highlight), var(--el-shadow);
  color: var(--el-text-2);
}

.inventory {
  border-radius: var(--el-radius) 0 0 var(--el-radius);
  border-right: none;
}

.stash {
  border-radius: 0 var(--el-radius) var(--el-radius) 0;
  border-left: none;
}

.highlight {
  background: var(--el-accent-soft);
  box-shadow: inset 2px 0 0 var(--el-accent);
}

.name {
  margin-bottom: 0.25rem;
  text-align: left;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--el-text-3);
  font-size: 0.75rem;
}
</style>
