import { describe, expect, it } from 'vitest'
import { summarizeListings } from '@/web/price-check/trade/listing-summary'

type Group = Parameters<typeof summarizeListings>[0][number]

const listings = (...prices: Array<[number, string, Partial<Group>?]>) =>
  prices.map(([priceAmount, priceCurrency, rest], i) => ({
    id: String(i),
    accountName: `seller${i}`,
    accountStatus: 'online',
    priceAmount,
    priceCurrency,
    listedTimes: 1,
    ...rest
  }) as Group)

describe('the typical asking price', () => {
  it('compares chaos and divine by the rate, and marks the far cheaper ones', () => {
    const summary = summarizeListings(
      listings([10, 'chaos'], [150, 'chaos'], [1, 'divine'], [250, 'chaos'], [2, 'divine']), 200)
    expect(summary?.typical).toMatchObject({ priceAmount: 1, priceCurrency: 'divine' })
    expect([...summary!.outliers]).toEqual(['0'])
  })

  it('leaves out odd currencies, offline sellers, own listings and repeated sellers', () => {
    const summary = summarizeListings(listings(
      [1, 'exalted'], [1, 'chaos', { accountStatus: 'offline' }], [2, 'chaos', { isMine: true }],
      [50, 'chaos', { accountName: 'a' }], [55, 'chaos', { accountName: 'a' }],
      [60, 'chaos'], [70, 'chaos']), 200)
    expect(summary?.sellers).toBe(3)
    expect(summary?.typical.priceAmount).toBe(60)
  })

  it('is not shown without a rate or with too few sellers', () => {
    expect(summarizeListings(listings([90, 'chaos'], [1, 'divine'], [2, 'divine']), undefined)).toBeNull()
    expect(summarizeListings(listings([90, 'chaos'], [95, 'chaos']), 200)).toBeNull()
  })
})
