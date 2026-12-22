import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ParsedItem } from '@/parser'
import { ItemCategory, ItemRarity } from '@/parser'
import { ModifierType } from '@/parser/modifiers'
import { Host } from '@/web/background/IPC'
import { findSimilarItems, openCoE, openPoedb, openWiki } from '@/web/item-check/hotkeyable-actions'
import { decisionCreate, decisionHasColor, isOutdated, nextDecision } from '@/web/map-check/common'
import { prepareMapStat } from '@/web/map-check/prepare-map-stats'
import { type Language, loadGame, parse, testData } from '@specs/datasets/helper'

const ITEMS = testData<{ text: string }>('../datasets/real-items.ndjson').map(({ text }) => text)

describe('the pages opened for an item', () => {
  const open = vi.fn()
  beforeAll(() => {
    vi.stubGlobal('window', { open })
    return loadGame('en')
  })
  beforeEach(() => { open.mockReset() })

  const opened = (action: (item: ParsedItem) => void, item: ParsedItem) => {
    action(item)
    return open.mock.calls.at(-1)![0] as string
  }

  it('are the ones of its name, on the PoE 1 sites', () => {
    const item = { info: { refName: "Facetor's Lens" } } as ParsedItem
    expect(opened(openWiki, item)).toBe("https://www.poewiki.net/wiki/Facetor's Lens")
    expect(opened(openPoedb, item)).toBe('https://poedb.tw/us/Facetors_Lens')
  })

  it('get the whole item text', () => {
    for (const text of ITEMS) {
      const url = new URL(opened(openCoE, { rawText: text } as ParsedItem))
      expect(url.searchParams.get('eimport')).toBe(text)
      expect(url.searchParams.get('game')).toBe('poe1')
    }
  })
})

describe.each<Language>(['en', 'ru'])('find in stash, in %s', (language) => {
  beforeAll(() => loadGame(language))

  it('is one search for the name the game shows', () => {
    vi.mocked(Host.sendEvent).mockClear()
    findSimilarItems({ info: { name: 'Кольцо "A"' } } as ParsedItem)
    expect(vi.mocked(Host.sendEvent).mock.calls).toEqual([[{
      name: 'CLIENT->MAIN::user-action',
      payload: { action: 'stash-search', text: '"Кольцо \\"A\\""' }
    }]])
  })
})

describe('the map check', () => {
  beforeAll(() => loadGame('en'))

  it('remembers every modifier of the real maps', () => {
    const maps = ITEMS.map(parse).filter(item =>
      item.category === ItemCategory.Map && item.rarity !== ItemRarity.Unique)
    maps.push(parse(MAP))
    const stats = maps.flatMap(item => item.statsByType)
      .filter(calc => calc.type === ModifierType.Explicit).map(prepareMapStat)
    expect(stats.map(({ matcher, roll }) => [matcher, roll])).toEqual(expect.arrayContaining([
      ['Players have #% to all maximum Resistances', -8],
      ['Monsters cannot be Leeched from', undefined]
    ]))
    const decision = decisionCreate('d', 1)
    for (const { matcher } of stats) {
      expect(isOutdated(1, { matcher, decision }), matcher).toBe(false)
    }
    expect(isOutdated(1, { matcher: 'no such text', decision })).toBe(true)
  })

  it('keeps a separate decision for each of the three profiles', () => {
    const decisions = decisionCreate('s', 3, decisionCreate('d', 1))
    expect(decisions).toBe('d-s')
    expect([1, 2, 3].map(n => decisionHasColor(decisions, n))).toEqual([true, false, false])
    expect(['-', 'd', 'w', 'g', 's'].map(nextDecision).join('')).toBe('dwgsd')
  })
})

const MAP = `Item Class: Maps
Rarity: Rare
Profane Bearings
Map (Tier 16)
--------
Item Level: 85
--------
Monster Level: 83
--------
{ Suffix Modifier "of Exposure" (Tier: 1) }
Players have -8(-12--9)% to all maximum Resistances
{ Suffix Modifier "of Congealment" (Tier: 1) }
Monsters cannot be Leeched from
--------
Travel to a Map by using this in a personal Map Device. Maps can only be used once.
`
