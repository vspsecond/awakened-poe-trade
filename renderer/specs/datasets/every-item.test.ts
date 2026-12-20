import { beforeAll, describe, expect, it } from 'vitest'
import type { MercenaryBuild, StatOrGroup } from '@/assets/data'
import { allMistakes, appData, BaseType, ItemCategory, Language, loadGame, parse, plainItem, TEXTS } from './helper'

describe.each<Language>(['en', 'ru'])('every item, in %s', (language) => {
  beforeAll(() => loadGame(language))

  const all = appData<BaseType>(language, 'items')
  const byRef = (ref: string) => all.find(item => item.refName === ref)!
  // named inside other items
  const areas = all.filter(item => item.namespace === 'AREA')
  const builds = all.filter(item => item.namespace === 'MERCENARY_BUILD')
  const stats = appData<StatOrGroup>(language, 'stats').flatMap(entry => 'stats' in entry ? entry.stats : [entry])
  const isMapArea = (area: BaseType) => /^\d+$/.test(area.tradeDisc!)
  const isSeaArea = (area: BaseType) => area.tradeDisc && !isMapArea(area)

  /** A mercenary with all the skills it can have */
  function warrant (build: BaseType): string[] {
    const { mercenaryBuild } = build
    const { skills } = (typeof mercenaryBuild === 'string' ? builds.find(item => item.refName === mercenaryBuild)! : build).mercenaryBuild as MercenaryBuild
    return [
      `${TEXTS.MERCENARY_LEVEL}83\n${TEXTS.MERCENARY_BUILD}${build.name}`,
      ...skills.map(skill => stats.find(stat => stat.ref === skill.name)!.matchers[0].string)
    ]
  }

  function check (base: BaseType, ...content: string[]): string[] {
    const after = content.map(lines => `\n--------\n${lines}`).join('')
    try {
      const item = parse(plainItem(base, { after }))
      const found = item.vaalGem ?? item.info
      // two Russian bases can share a name
      const taken = (found.refName !== base.refName && found.name !== base.name)
      return [
        ...(taken ? [`${base.name}: taken for ${found.refName}`] : []),
        ...allMistakes(item).map(mistake => `${base.refName}${after}: ${mistake}`)
      ]
    } catch (error) {
      return [`${base.refName}${after}: ${String(error).split('\n')[0]}`]
    }
  }

  it('is recognised and searched under its name on the trade site', () => {
    const faction = stats.find(stat => stat.ref.startsWith('Has Logbook Faction'))!
    const content = (base: BaseType): string[] => {
      switch (base.refName) {
        case 'Blighted Map':
        case 'Blight-ravaged Map':
        case 'Scrying Orb':
          return [`${TEXTS.MAP_AREA}${areas.find(isMapArea)!.name}`]
        case 'Expedition Logbook':
          return [`?\n${faction.matchers[0].string}\n? (implicit)`]
        case 'Mercenary Warrant':
          return warrant(builds[0])
      }
      switch (base.craftable?.category) {
        case ItemCategory.HeistBlueprint:
          return [`${TEXTS.AREA_LEVEL}83\n${TEXTS.HEIST_WINGS_REVEALED}1/4`]
        case ItemCategory.Chart:
          return [`${areas.find(isSeaArea)!.name}\n${TEXTS.AREA_LEVEL}83`]
      }
      return []
    }
    expect(all
      .filter(base => !areas.includes(base) && !builds.includes(base))
      .flatMap(base => check(base, ...content(base)))
    ).toEqual([])
  })

  it('is searched with its area or mercenary', () => {
    expect([
      ...areas.filter(isMapArea).flatMap(area => [
        ...check(byRef('Blighted Map'), `${TEXTS.MAP_AREA}${area.name}`),
        ...check(byRef('Blight-ravaged Map'), `${TEXTS.MAP_AREA}${area.name}`)
      ]),
      ...areas.filter(isSeaArea).flatMap(area =>
        check(byRef('Sandy Seabed Chart'), `${area.name}\n${TEXTS.AREA_LEVEL}83`)),
      ...builds.flatMap(build => check(byRef('Mercenary Warrant'), ...warrant(build)))
    ]).toEqual([])
  })
})
