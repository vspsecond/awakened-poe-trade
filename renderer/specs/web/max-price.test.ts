import { beforeAll, describe, expect, it } from 'vitest'
import { maxPriceUnit, parseMaxPrice } from '@/web/price-check/trade/max-price'
import { createTradeRequest } from '@/web/price-check/trade/pathofexile-trade'
import { loadGame, parse, presetsOf, testData } from '@specs/datasets/helper'

describe('the maximum price', () => {
  beforeAll(() => loadGame('en'))

  it.each([
    ['5', 5], ['1,5', 1.5], ['1.5', 1.5], ['1,000', 1000], ['1 000', 1000], [' 20 ', 20],
    ['', null], ['0', null], ['-3', null], ['abc', null]
  ])('reads "%s"', (text, price) => {
    expect(parseMaxPrice(text)).toBe(price)
  })

  it('is counted in chaos unless only divines are searched', () => {
    expect(['chaos', 'divine', 'chaos_divine', null].map(maxPriceUnit)).toEqual(['chaos', 'div', 'chaos', 'chaos'])
  })

  it('goes into the search, next to the currency', () => {
    const [{ text }] = testData<{ text: string }>('real-items.ndjson')
    const { filters, stats } = presetsOf(parse(text))[0]
    const price = () => createTradeRequest(filters, stats).query.filters.trade_filters?.filters.price
    expect(price()).toBe(undefined)
    filters.trade.maxPrice = 20
    filters.trade.currency = 'divine'
    expect(price()).toEqual({ option: 'divine', max: 20 })
  })
})
