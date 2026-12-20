import { beforeAll, describe, expect, it } from 'vitest'
import prices from './prices.json'
import { ITEM_BY_REF } from '@/assets/data'
import {
  allMistakes, hasId, isOnTradeSite, knownBase, loadGame, parse, presetsOf, roll, searchOf, testData, TRADE_BASES
} from './helper'

interface Lines { lines: string[], ids: number[] }
interface Unique {
  name: string
  base: string
  implicits: Lines[]
  mods: Lines[]
}

// the app knows no uniques from before the current game, like those of the
// old prophecies; everything with a price in this league can drop
const CURRENT = new Set(Object.entries(prices as Record<string, string[][]>)
  .filter(([type]) => type.startsWith('Unique'))
  .flatMap(([, rows]) => rows.map(([name]) => name.replace(/^Foulborn /, ''))))

// the stat of a tincture has the same text as the one of other items
const OTHER_ID = ['Mightblood Ire']

function itemText (item: Unique): string {
  const mods = (title: string, all: Lines[]) =>
    all.map(mod => `{ ${title} }\n${mod.lines.map(roll).join('\n')}`)
  return [
    [`Item Class: Any\nRarity: Unique\n${item.name}\n${item.base}`],
    ['Item Level: 84'],
    mods('Implicit Modifier', item.implicits),
    mods('Unique Modifier', item.mods)
  ]
    .filter(section => section.length)
    .map(section => section.join('\n') + '\n')
    .join('--------\n')
}

describe('every unique item', () => {
  beforeAll(() => loadGame('en'))

  it('is recognised and searched by the right stats', () => {
    const uniques = testData<Unique>('uniques.ndjson')
    const problems: string[] = []
    let checked = 0
    for (const unique of uniques) {
      let item
      try {
        item = parse(itemText(unique))
      } catch (error) {
        if (CURRENT.has(unique.name)) problems.push(`${unique.name}, ${unique.base}: ${String(error).split('\n')[0]}`)
        continue
      }
      if (item.info.refName !== unique.name) {
        problems.push(`${unique.name}: taken for ${item.info.refName}`)
      }
      const found = item.statsByType.flatMap(({ stat, type }) => stat.trade.ids[type] ?? [])
      const check = (type: string, mods: Lines[]) => {
        for (const mod of mods) {
          const ids = mod.ids.map(id => `${type}.stat_${id}`).filter(isOnTradeSite)
          if (ids.length && !ids.some(id => hasId(found, id)) && !OTHER_ID.includes(unique.name)) {
            problems.push(`${unique.name}: ${mod.lines.join(' / ')} (${ids.join()})`)
          }
        }
      }
      check('implicit', unique.implicits)
      check('explicit', unique.mods)
      checked += 1
      problems.push(...allMistakes(item).map(mistake => `${unique.name}: ${mistake}`))
    }
    expect(checked).toBeGreaterThan(700)
    expect(problems).toEqual([])
  })
  it('is searched on the base it has, also after that base changed', () => {
    const problems = Object.entries(TRADE_BASES).flatMap(([name, bases]) => {
      const info = ITEM_BY_REF('UNIQUE', name)
      if (!info) return []
      return bases.filter(knownBase).filter(base => {
        const item = parse(itemText({ name, base, implicits: [], mods: [] }))
        return presetsOf(item).some(preset => {
          const search = searchOf(item, preset)
          return search.api !== 'trade' || search.query.type !== base || search.query.name !== name
        })
      }).map(base => `${name}, ${base}`)
    })
    expect(problems).toEqual([])
  })
  // the trade site finds worse items than yours when this is the wrong way round
  it.each([
    ['Praxis', 'Paua Ring', '-(8-4) to Total Mana Cost of Skills', 'max'],
    ['Titucius\' Span', 'Crude Bow', '-(80-50) Physical Damage taken from Projectile Attacks', 'max'],
    ['Solaris Lorica', 'Copper Plate', '-(30-40) Chaos Damage taken', 'max'],
    ['Rashkaldor\'s Patience', 'Jade Amulet', 'Items and Gems have (5-15)% increased Attribute Requirements', 'max'],
    ['Andvarius', 'Gold Ring', '-(25-15)% to all Elemental Resistances', 'min'],
    ['Andvarius', 'Gold Ring', '+(50-70)% to Item Rarity', 'min']
  ] as const)('%s on %s: a better %s is the %s', (name, base, line, side) => {
    const item = parse(itemText({ name, base, implicits: [], mods: [{ lines: [line], ids: [] }] }))
    const [{ stats }] = presetsOf(item)
    const { roll } = stats.filter(stat => !stat.group).find(stat => /explicit|pseudo/.test(stat.tag))!
    expect([roll!.min ? 'min' : '', roll!.max ? 'max' : ''].join('')).toBe(side)
  })
})
