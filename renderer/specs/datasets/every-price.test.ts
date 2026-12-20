import { beforeAll, describe, expect, it, vi } from 'vitest'
import { ITEM_BY_REF, StatOrGroup } from '@/assets/data'
import { Host } from '@/web/background/IPC'
import { usePoeninja } from '@/web/background/Prices'
import { getDetailsId } from '@/web/price-check/trends/getDetailsId'
import { appData, Language, loadGame, parse, plainItem, TEXTS } from './helper'
import prices from './prices.json'

vi.mock('@/web/background/Leagues', async () => {
  const { ref } = await import('vue')
  const league = { id: 'Standard', isPopular: true, realm: 'pc-ggg' }
  return {
    useLeagues: () => ({ selected: ref(league), selectedId: ref(league.id) })
  }
})

// priced by poe.ninja, but the app shows no price for them
const UNUSED = /^(Wombgift|ScryingOrb|Flask|ShrineBelt|UniqueIdol|ImbuedGem|ValdoMap|ClusterJewel|ForbiddenJewel|Viscera|IncursionTemple)$/

function isUsed ({ type, name, variant }: typeof ALL[number]): boolean {
  return !UNUSED.test(type) &&
    // one name for several prices, so the app shows none
    !name.startsWith('Foulborn ') &&
    // shown for wearable bases only
    !(type === 'BaseType' && /(Jewel|Tincture)$/.test(name)) &&
    // on its base before a change of the game
    !(name === "Asphyxia's Wrath" && variant === 'Two-Point Arrow Quiver')
}

const names = prices as Record<string, string[][]>
const ALL = Object.entries(names).flatMap(([type, lines]) =>
  lines.map(([name, variant]) => ({ type, name, variant })))

// the price file as the app downloads it; each item has its own price
const overviews = JSON.stringify({
  currencyOverviews: [],
  itemOverviews: Object.keys(names).map(type => ({
    type,
    lines: ALL.flatMap((line, i) => line.type === type
      ? { name: line.name, variant: line.variant, chaos: i + 1, graph: [] }
      : [])
  }))
})

// ---- the items behind these names

type Line = [ref: string, value?: number]
type Variants = Record<string, Line[]>
const forEach = (names: string[], line: (name: string) => Line[]): Variants =>
  Object.fromEntries(names.map(name => [name, line(name)]))
const JEWELS: Variants = {
  '1 Jewel': [['Has # Abyssal Sockets', 1]],
  '2 Jewels': [['Has # Abyssal Sockets', 2]]
}
const LIFE: Line = ['+# to maximum Life', 60]
const SHIELD: Line = ['+# to maximum Energy Shield', 60]

/** What a unique is priced by: "4 Flasks, Heavy Belt" */
const VARIANTS: Record<string, Variants> = {
  "Atziri's Splendour": {
    'Armour': [['#% increased Armour', 90], LIFE],
    'Evasion': [['#% increased Evasion Rating', 90], LIFE],
    'ES': [['#% increased Energy Shield', 90], SHIELD],
    'Armour/Evasion': [['#% increased Armour and Evasion', 90], LIFE],
    'Armour/ES': [['#% increased Armour and Energy Shield', 90], SHIELD],
    'Armour/ES/Life': [['#% increased Armour and Energy Shield', 90], LIFE],
    'Evasion/ES': [['#% increased Evasion and Energy Shield', 90], SHIELD],
    'Evasion/ES/Life': [['#% increased Evasion and Energy Shield', 90], LIFE],
    'Armour/Evasion/ES': [['#% increased Armour, Evasion and Energy Shield', 90]]
  },
  'Bubonic Trail': JEWELS,
  'Lightpoacher': JEWELS,
  'Shroud of the Lightless': JEWELS,
  'Tombfist': JEWELS,
  'Mageblood': forEach(['2 Flasks', '3 Flasks', '4 Flasks', '5 Flasks'], variant =>
    [['Leftmost # Magic Utility Flask constantly applies its Flask Effect to you', parseInt(variant)]]),
  // named only by its base when it has the best roll
  'Voices': forEach(['Large Cluster Jewel', '3 passives', '5 passives', '7 passives'], variant =>
    [['Adds # Small Passive Skills which grant nothing', parseInt(variant) || 1]]),
  "Ralakesh's Impatience": forEach(['Endurance', 'Frenzy', 'Power'], variant =>
    [[`Count as having maximum number of ${variant} Charges`]]),
  'The First Crest': forEach(['Experience', 'Relics', 'Tainted Currency'], variant =>
    [[`Aureus Coins are converted to ${variant} upon defeating the Herald of the Scourge`]]),
  'Impresence': forEach(['Chaos', 'Cold', 'Fire', 'Lightning', 'Physical'], variant =>
    [[`Adds # to # ${variant} Damage`, 9]]),
  "Volkuur's Guidance": forEach(['Cold', 'Fire', 'Lightning'], variant =>
    [[`Adds # to # ${variant} Damage to Spells and Attacks`, 9]]),
  'Grand Spectrum': {
    'Endurance': [['+# to Minimum Endurance Charges per Grand Spectrum', 1]],
    'Frenzy': [['+# to Minimum Frenzy Charges per Grand Spectrum', 1]],
    'Power': [['+# to Minimum Power Charges per Grand Spectrum', 1]],
    'Life': [['#% increased Maximum Life per Grand Spectrum', 5]],
    'Critical Strike Chance': [['#% increased Critical Strike Chance per Grand Spectrum', 25]],
    'Minion Critical Strike Multiplier': [['Minions have +#% to Critical Strike Multiplier per Grand Spectrum', 10]],
    'Elemental Damage': [['#% increased Elemental Damage per Grand Spectrum', 15]],
    'Elemental Resistances': [['+#% to all Elemental Resistances per Grand Spectrum', 7]],
    'Avoid Elemental Ailments': [['#% chance to Avoid Elemental Ailments per Grand Spectrum', 12]]
  }
}

describe.each<Language>(['en', 'ru'])('every priced item, in %s', (language) => {
  const stats = appData<StatOrGroup>(language, 'stats').flatMap(entry => 'stats' in entry ? entry.stats : [entry])
  const statLine = ([ref, value]: Line) => {
    const { matchers } = stats.find(stat => stat.ref === ref)!
    const { string } = matchers.find(matcher => matcher.value === value) ?? matchers[0]
    return string.replace(/#/g, String(value))
  }
  const mods = (title: string, lines: Line[]) =>
    '\n--------\n' + lines.map(line => `{ ${title} }\n${statLine(line)}`).join('\n')

  function uniqueText (name: string, variant = ''): string {
    const item = ITEM_BY_REF('UNIQUE', name)!
      .find(({ unique }, _, all) => all.length === 1 || variant.includes(unique!.base))!
    const links = { '5L': 'R-R-R-R-R R', '6L': 'R-R-R-R-R-R' }[variant.slice(-2)]
    const sockets = links ? `\n--------\n${TEXTS.SOCKETS}${links} ` : ''
    const lines = VARIANTS[name]?.[variant.split(', ')[0]]
    return plainItem(item, { after: sockets + (lines ? mods('Unique Modifier', lines) : '') })
  }

  // "Drox Map (Tier 16)"
  function mapText (name: string): string {
    const [, boss, refName, tier] = /^(?:(.+?) )??((?:Vaal Temple |Nightmare |Shaper Guardian |Blighted |Blight-ravaged )?Map)(?: \(Tier (\d+)\))?$/.exec(name)!
    let after = (tier) ? TEXTS.MAP_TIER.source.replace(/\\(?=[()])|\$$/g, '').replace('(\\d+)', tier) : ''
    if (refName.startsWith('Blight')) {
      after += `\n--------\n${TEXTS.MAP_AREA}${ITEM_BY_REF('AREA', 'Strand')![0].name}`
    }
    if (boss) {
      const ref = boss.startsWith('The ') ? `Map is occupied by ${boss}` : `Map contains ${boss}'s Citadel`
      after += mods(TEXTS.IMPLICIT_MODIFIER, [[ref]])
    }
    return plainItem(ITEM_BY_REF('ITEM', refName)![0], { after })
  }

  // "21/23c"
  function gemText (name: string, variant: string): string {
    const [, level, quality, corrupted] = /^(\d+)(?:\/(\d+))?(c?)$/.exec(variant)!
    const [, vaal, transfigured] = /^(.*?)(?: \((.*)\))?$/.exec(name)!
    const gem = ITEM_BY_REF('GEM', vaal)![0]
    let text = plainItem(gem)
    if (transfigured) {
      // a Vaal gem of a changed skill names that skill first
      const ordinary = text.split('\n')[2]
      text = text.replace(`\n${ordinary}\n`, `\n${ITEM_BY_REF('GEM', transfigured)![0].name}\n`)
    }
    return text.replace(`${TEXTS.GEM_LEVEL}1`, `${TEXTS.GEM_LEVEL}${level}${quality ? `\n${TEXTS.QUALITY}+${quality}%` : ''}`) +
      (corrupted ? `--------\n${TEXTS.CORRUPTED}\n` : '')
  }

  // "86+, Shaper/Hunter"
  function baseText (name: string, variant: string): string {
    const [level, influences] = variant.split(', ')
    const lines = influences?.split('/').map(influence =>
      TEXTS[`INFLUENCE_${influence.toUpperCase()}` as 'INFLUENCE_ELDER'])
    // all of them are an implicit modifier of one base
    if (lines && lines.length > 2) lines.length = 0
    return plainItem(ITEM_BY_REF('ITEM', name)![0], {
      itemLevel: parseInt(level),
      after: lines?.length ? `\n--------\n${lines.join('\n')}` : ''
    })
  }

  function itemText ({ type, name, variant }: typeof ALL[number]): string {
    if (type.startsWith('Unique')) return uniqueText(name, variant)
    switch (type) {
      case 'Map':
      case 'BlightedMap':
      case 'BlightRavagedMap':
        return mapText(name)
      case 'SkillGem':
        return gemText(name, variant)
      case 'BaseType':
        return baseText(name, variant)
      case 'DivinationCard':
        return plainItem(ITEM_BY_REF('DIVINATION_CARD', name)![0])
      case 'Beast':
        return plainItem(ITEM_BY_REF('CAPTURED_BEAST', name)![0])
    }
    return plainItem(ITEM_BY_REF('ITEM', name)![0])
  }

  beforeAll(async () => {
    await loadGame(language)
    vi.mocked(Host.proxy).mockImplementation(async () => new Response(overviews))
    const { queuePricesFetch, initialLoading } = usePoeninja()
    queuePricesFetch()
    await vi.waitFor(() => expect(initialLoading()).toBe(false))
  })

  it('gets its own price', () => {
    const { findPriceByQuery } = usePoeninja()
    const problems: string[] = []
    let checked = 0
    for (const [i, line] of ALL.entries()) {
      if (!isUsed(line)) continue
      checked += 1
      let query
      try {
        query = getDetailsId(parse(itemText(line)))
      } catch (error) {
        problems.push(`${line.type}: ${line.name}, ${line.variant}: ${String(error).split('\n')[0]}`)
        continue
      }
      if (!query || findPriceByQuery(query)?.chaos !== i + 1) {
        problems.push(`${line.type}: ${line.name}, ${line.variant} -> ${JSON.stringify(query)}`)
      }
    }
    expect(checked).toBeGreaterThan(2500)
    expect(problems).toEqual([])
  })
})
