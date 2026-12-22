import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ItemFilters } from '@/web/price-check/filters/interfaces'
import { useTradeApi } from '@/web/price-check/trade/trade-api'
import { requestResults, requestTradeResultList, type PricingResult } from '@/web/price-check/trade/pathofexile-trade'

vi.mock('@/web/price-check/trade/pathofexile-trade', () => ({
  createTradeRequest: vi.fn(() => ({})),
  requestTradeResultList: vi.fn(),
  requestResults: vi.fn()
}))

const page = async (_: string, ids: string[]) =>
  ids.map(id => ({ id, accountName: id }) as PricingResult)

describe('the listings', () => {
  const api = useTradeApi()
  const start = () => api.search({ trade: { league: 'test' } } as ItemFilters, [])

  beforeEach(() => {
    vi.mocked(requestResults).mockReset().mockImplementation(page)
    vi.mocked(requestTradeResultList).mockResolvedValue({
      id: 'test',
      result: Array.from({ length: 33 }, (_, i) => `test-${i}`),
      total: 33,
      inexact: false
    } as Awaited<ReturnType<typeof requestTradeResultList>>)
  })

  it('come one page per click', async () => {
    await start()
    expect(requestResults).toHaveBeenCalledTimes(2)
    expect(api.nextPageSize.value).toBe(10)

    // a second click while the page loads sends nothing
    await Promise.all([api.loadMore(), api.loadMore()])
    expect(requestResults).toHaveBeenCalledTimes(3)
    expect(api.nextPageSize.value).toBe(3)
    await api.loadMore()
    expect(api.groupedResults.value).toHaveLength(33)
    expect(api.nextPageSize.value).toBe(0)
  })

  it('stay when a later page fails', async () => {
    vi.mocked(requestResults)
      .mockImplementationOnce(page)
      .mockRejectedValueOnce(new Error('second page'))
    await start()
    expect(api.error.value).toBeNull()
    expect(api.loadMoreError.value?.message).toBe('second page')
    expect(api.groupedResults.value).toHaveLength(10)

    // the button goes on where it stopped
    await api.loadMore()
    expect(api.loadMoreError.value).toBeNull()
    expect(api.groupedResults.value.at(-1)?.id).toBe('test-19')
  })

  it('are replaced by the error when there are none', async () => {
    vi.mocked(requestResults).mockRejectedValueOnce(new Error('first page'))
    await start()
    expect(api.error.value).toBe('first page')
  })
})
