import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { Host } from '@/web/background/IPC'
import { RATE_LIMIT_RULES } from '@/web/price-check/trade/common'
import { createTradeRequest, requestResults, requestTradeResultList } from '@/web/price-check/trade/pathofexile-trade'
import { readTradeJson, TradeSiteError } from '@/web/price-check/trade/TradeSiteError'
import { loadGame, parse, presetsOf } from '@specs/datasets/helper'

const RING = `Item Class: Rings
Rarity: Rare
Doom Grip
Ruby Ring
--------
Item Level: 84
--------
{ Prefix Modifier "Rapturous" (Tier: 1) — Life }
+100(90-100) to maximum Life
`

const answer = (body: object | string, init?: ResponseInit) => {
  vi.mocked(Host.proxy).mockImplementationOnce(async () =>
    new Response(typeof body === 'string' ? body : JSON.stringify(body), init))
}
const requests = () => vi.mocked(Host.proxy).mock.calls

let league = 0
/** Answers are kept for a while: another league is another search */
const search = () => {
  const [{ filters, stats }] = presetsOf(parse(RING))
  return requestTradeResultList(createTradeRequest(filters, stats), `League ${league++}`)
}

describe('an item search', () => {
  beforeAll(() => loadGame('en'))
  beforeEach(() => {
    vi.mocked(Host.proxy).mockReset()
    // as if enough time went by for the next request
    for (const limiter of [...RATE_LIMIT_RULES.SEARCH, ...RATE_LIMIT_RULES.FETCH]) limiter.stack.length = 0
  })

  it('asks the trade site once for the same item', async () => {
    const found = { id: 'query', result: ['a', 'b'], total: 2 }
    answer(found)
    expect(await search()).toMatchObject(found)
    league -= 1
    expect(await search()).toMatchObject(found)

    expect(requests()).toHaveLength(1)
    const [url, init] = requests()[0]
    expect(url).toBe(`www.pathofexile.com/api/trade/search/League ${league - 1}`)
    expect(JSON.parse(init!.body as string)).toMatchObject({
      query: {
        status: { option: 'securable' },
        stats: [{ type: 'and', filters: [{ id: 'pseudo.pseudo_total_life', value: { min: 90 } }] }]
      },
      sort: { price: 'asc' }
    })
  })

  it('shows the price, the state and the seller of every offer', async () => {
    const account = (name: string, online?: object) => ({ name, lastCharacterName: 'Exile', online })
    const offer = (id: string, listing: object, item = {}) => ({
      id,
      item: { ilvl: 84, ...item },
      listing: { indexed: '2026-12-20T00:00:00Z', ...listing }
    })
    answer({
      result: [
        offer('shop', { price: { amount: 2, currency: 'divine' }, fee: 3000, account: account('seller#1') }),
        offer('mine', { price: { amount: 5, currency: 'chaos' }, account: account('me#1', {}) }, { corrupted: true, note: '~price 5 chaos' }),
        // sold in the meantime
        null,
        offer('gem', { account: account('seller#2', { status: 'afk' }) }, {
          properties: [{ type: 5, values: [['20 (Max)', 0]] }, { type: 6, values: [['+23%', 1]] }]
        })
      ]
    })
    const rows = await requestResults('query', ['shop', 'mine', 'sold', 'gem'], { accountName: 'me#1' })
    expect(requests()[0][0]).toBe('www.pathofexile.com/api/trade/fetch/shop,mine,sold,gem?query=query')
    expect(rows).toMatchObject([
      { priceAmount: 2, priceCurrency: 'divine', hasFee: true, accountStatus: 'online', isMine: false, itemLevel: '84' },
      { priceAmount: 5, priceCurrency: 'chaos', hasFee: false, accountStatus: 'online', isMine: true, hasNote: true, corrupted: true },
      { priceCurrency: 'no price', accountStatus: 'afk', accountName: 'seller#2', level: '20 (Max)', quality: '+23%' }
    ])
  })

  it('waits as long as the site says, without asking again', async () => {
    answer('', { status: 429, headers: { 'retry-after': '60' } })
    await expect(search()).rejects.toThrow('Retry after 60 seconds')
    await expect(search()).rejects.toThrow('Retry after 60 seconds')
    expect(requests()).toHaveLength(1)
  })
})

describe('an answer of the trade site', () => {
  const LOGIN_PAGE = '<!DOCTYPE html><title>Path of Exile</title>'

  it('is read when it is fine', async () => {
    expect(await readTradeJson(new Response('{"result":["a"],"error":null}'))).toMatchObject({ result: ['a'] })
  })

  it.each([
    ['a web page instead of data', LOGIN_PAGE, 200, 'page'],
    ['a maintenance page', LOGIN_PAGE, 503, 'status'],
    ['an empty answer', '', 502, 'status'],
    ['data without an explanation', '{}', 403, 'status'],
    ['nothing at all', 'null', 500, 'status'],
    ['too many requests', '{"error":{"code":3,"message":"Rate limit exceeded"}}', 429, 'limit']
  ])('is %s', async (_, body, status, kind) => {
    const error = await readTradeJson(new Response(body, { status })).catch(error => error)
    expect(error).toBeInstanceOf(TradeSiteError)
    expect(error).toMatchObject({ kind, status })
  })

  it('keeps the explanation of the site', async () => {
    const body = '{"error":{"code":2,"message":"Unknown item base type"}}'
    await expect(readTradeJson(new Response(body, { status: 400 }))).rejects.toThrow('Unknown item base type')
  })
})
