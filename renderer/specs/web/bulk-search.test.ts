import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { Host } from '@/web/background/IPC'
import { RATE_LIMIT_RULES } from '@/web/price-check/trade/common'
import { execBulkSearch } from '@/web/price-check/trade/pathofexile-bulk'
import { knownBase, loadGame, parse, plainItem, presetsOf } from '@specs/datasets/helper'

/** An offer: `pay` of a currency for `get` of the item */
type Offer = [currency: string, pay: number, get: number, seller?: string]

const answer = (offers: Offer[], total = offers.length) => {
  const result = Object.fromEntries(offers.map(([currency, pay, get, seller = 'seller#1'], i) => [`offer${i}`, {
    id: `offer${i}`,
    listing: {
      indexed: '2026-12-20T00:00:00Z',
      offers: [{ exchange: { currency, amount: pay }, item: { amount: get, stock: 40 } }],
      account: { name: seller, lastCharacterName: 'Exile', online: i % 2 ? { status: 'afk' } : {} }
    }
  }]))
  vi.mocked(Host.proxy).mockImplementationOnce(async () =>
    new Response(JSON.stringify({ id: 'query', total, result })))
}
const rows = (currency: string, count: number) =>
  Array.from({ length: count }, (_, i): Offer => [currency, i + 1, 1])

let league = 0
function search (name: string, have: string[], stack?: number) {
  const item = parse(plainItem(knownBase(name)!))
  const [{ filters }] = presetsOf(item)
  // answers are kept for a while: another league is another search
  filters.trade.league = `League ${league++}`
  if (stack) filters.stackSize = { value: stack, disabled: false }
  return execBulkSearch(item, filters, have, { accountName: 'me#1' })
}

describe('currency exchange search', () => {
  beforeAll(() => loadGame('en'))
  beforeEach(() => {
    vi.mocked(Host.proxy).mockReset()
    // as if enough time went by for the next request
    for (const limiter of RATE_LIMIT_RULES.EXCHANGE) limiter.stack.length = 0
  })

  it('lists the offers of each currency, the cheapest unit first', async () => {
    answer([['divine', 1, 10], ['chaos', 30, 2], ['divine', 5, 100, 'me#1'], ['chaos', 12, 1]])
    const [divine, chaos] = await search('Exalted Orb', ['divine', 'chaos'], 5)

    const [url, init] = vi.mocked(Host.proxy).mock.calls[0]
    expect(url).toBe(`www.pathofexile.com/api/trade/exchange/League ${league - 1}`)
    expect(JSON.parse(init!.body as string)).toEqual({
      engine: 'new',
      query: { have: ['divine', 'chaos'], want: ['exalted'], status: { option: 'online' }, minimum: 5 },
      sort: { have: 'asc' }
    })
    expect(divine!.listed.map(row => [row.exchangeAmount, row.itemAmount, row.isMine, row.accountStatus]))
      .toEqual([[5, 100, true, 'online'], [1, 10, false, 'online']])
    expect(chaos!.listed.map(row => [row.exchangeAmount, row.accountStatus])).toEqual([[12, 'afk'], [30, 'afk']])
    expect([divine!.total, chaos!.total]).toEqual([2, 2])
  })

  it('leaves a currency for later when the answer has too few of its offers', async () => {
    answer([...rows('divine', 90), ...rows('chaos', 3)], 400)
    const [divine, chaos] = await search('Exalted Orb', ['divine', 'chaos'])
    expect(divine!.listed).toHaveLength(20)
    expect(chaos).toBe(null)
  })

  it('shows nothing instead of an error without offers', async () => {
    answer([])
    const [divine, chaos] = await search('Exalted Orb', ['divine', 'chaos'])
    expect([divine!.total, divine!.listed, chaos!.total, chaos!.listed]).toEqual([0, [], 0, []])
  })
})
