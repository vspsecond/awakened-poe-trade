import { describe, expect, it } from 'vitest'
import type { Stat, StatOrGroup } from '@/assets/data'
import { appData, hasId, Language, loadGame, parse, REDUCED_WORDINGS, TEXTS } from './helper'

/** How the game writes the line of a stat: under a header, or with its kind at the end */
const WRITTEN: Record<string, (line: string) => string> = {
  explicit: line => `{ ${TEXTS.PREFIX_MODIFIER} "Doom" }\n${line}`,
  implicit: line => `{ ${TEXTS.IMPLICIT_MODIFIER} }\n${line}`,
  fractured: line => `{ ${TEXTS.FRACTURED_PREFIX} "Doom" }\n${line}`,
  crafted: line => `{ ${TEXTS.CRAFTED_PREFIX} "Doom" }\n${line}`,
  enchant: line => `${line} (enchant)`
}

const itemText = (mod: string, base: string) => `${TEXTS.ITEM_CLASS}?
${TEXTS.RARITY}${TEXTS.RARITY_RARE}
Doom Grip
${base}
--------
${TEXTS.ITEM_LEVEL}84
--------
${mod}
`

describe.each<Language>(['en', 'ru'])('every stat, in %s', (language) => {
  it('is read back from an item with its value and trade id', async () => {
    await loadGame(language)
    const base = { en: 'Ruby Ring', ru: 'Кольцо с рубином' }[language]
    const problems: string[] = []
    let checked = 0

    for (const stat of appData<StatOrGroup>(language, 'stats')) {
      // a group's stats share a text; the item decides between them
      if ('stats' in stat) continue
      for (const type in WRITTEN) {
        const ids = stat.trade.ids?.[type]
        if (!ids) continue
        for (const matcher of stat.matchers) {
          const { negate, value } = matcher
          const string = matcher.advanced ?? matcher.string
          const holes = string.split('#').length - 1
          checked += 1
          const item = parse(itemText(WRITTEN[type](string.replace(/#/g, '7')), base))
          const [found] = item.statsByType
          const foundIds = found?.stat.trade.ids?.[found.type] ?? []
          const roll = found?.sources[0].contributes?.value
          if (
            item.unknownModifiers.length ||
            found?.type !== type ||
            !ids.every(id => hasId(foundIds, id)) ||
            (holes === 1 && value === undefined && roll !== (negate ? -7 : 7))
          ) {
            problems.push(`${type}: ${string} -> ${found ? `${foundIds} = ${roll}` : 'not read'}`)
          }
        }
      }
    }
    expect(checked).toBeGreaterThan(10000)
    expect(problems).toEqual([])
  })
})

it('is read as two stats on a map where the game has two', async () => {
  await loadGame('en')
  const idsOn = (map: string) => {
    const mod = WRITTEN.explicit([
      'Monsters cannot be Stunned',
      "Monsters' Action Speed cannot be modified to below Base Value",
      "Monsters' Movement Speed cannot be modified to below Base Value"
    ].join('\n'))
    return parse(itemText(mod, map)).statsByType.map(({ stat }) => stat.trade.ids.explicit[0])
  }
  expect(idsOn('Map (Tier 16)')).toEqual(['explicit.stat_1041951480', 'explicit.stat_798009319'])
  expect(idsOn('Nightmare Map')).toEqual(['explicit.stat_1041951480', 'explicit.stat_2758454849', 'explicit.stat_777421120'])
})

const each = (language: Language): Stat[] =>
  appData<StatOrGroup>(language, 'stats').flatMap(entry => 'stats' in entry ? entry.stats : [entry])

it('knows which wording the trade site counts', () => {
  const problems: string[] = []
  for (const stat of each('en')) {
    for (const id of Object.values(stat.trade.ids ?? {}).flat()) {
      const same = stat.matchers.filter(matcher => matcher.string === REDUCED_WORDINGS[id])
      if (same.length && same.every(matcher => matcher.negate) !== !!stat.trade.inverted) {
        problems.push(`${id} ${REDUCED_WORDINGS[id]}`)
      }
    }
  }
  expect(problems).toEqual([])
})

it('is searched the same way in both languages', () => {
  const [en, ru] = (['en', 'ru'] as const).map(language => new Set(
    each(language).map(({ ref, better, trade }) => JSON.stringify({ ref, better, trade }))
  ))
  expect(ru).toEqual(en)
})
