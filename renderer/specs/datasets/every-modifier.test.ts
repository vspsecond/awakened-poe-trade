import { beforeAll, describe, expect, it } from 'vitest'
import { StatBetter } from '@/assets/data'
import { allMistakes, hasId, isOnTradeSite, knownBase, loadGame, parse, roll, testData } from './helper'

interface Modifier {
  kind: 'explicit' | 'crafted' | 'corrupted' | 'exarch' | 'eater' | 'synthesised'
  suffix: boolean
  name: string
  lines: string[]
  ids: number[]
  on: string[]
}

const IMPLICIT = {
  corrupted: 'Corruption Implicit Modifier',
  exarch: 'Searing Exarch Implicit Modifier (Lesser)',
  eater: 'Eater of Worlds Implicit Modifier (Lesser)',
  synthesised: 'Implicit Modifier'
}

// Path of Building still has them, the game does not
const REMOVED = /when on Full Life$|Hit an Enemy Recently$|Socketed (Skills|Spells) have|Souls Per Use$|Onslaught when you use a Flask$|^(Cannot be .* while moving|Adds .* against Poisoned Enemies|.* Frenzy Charge when Hit|.* Damage taken from Hits|.* to Quality|.* Damage while Dead|Grants Level 10 Elemental Weakness|.* while moving|.* for each Corrupted Item Equipped|Hits have .* against you)$/

function itemText (mod: Modifier, base: string): string {
  const magic = /Flask|Tincture/.test(base)
  const name = magic
    ? (mod.suffix ? `${base} ${mod.name}` : `${mod.name} ${base}`).trim()
    : `Doom Grip\n${base}`
  const affix = `${mod.suffix ? 'Suffix' : 'Prefix'} Modifier "${mod.name || 'Doom'}"`
  const header = (mod.kind === 'explicit')
    ? `${affix} (Tier: 1)`
    : (mod.kind === 'crafted') ? `Master Crafted ${affix}` : IMPLICIT[mod.kind]
  return `Item Class: Any
Rarity: ${magic ? 'Magic' : 'Rare'}
${name}
--------
Item Level: 84
--------
{ ${header} }
${mod.lines.map(roll).join('\n')}
`
}

describe('every modifier items can roll', () => {
  beforeAll(() => loadGame('en'))

  it('is searched by its own trade id on every item it rolls on', () => {
    const problems: string[] = []
    let checked = 0
    for (const mod of testData<Modifier>('modifiers.ndjson')) {
      const ids = mod.ids
        .map(id => `${/explicit|crafted/.test(mod.kind) ? mod.kind : 'implicit'}.stat_${id}`)
        .filter(isOnTradeSite)
      for (const base of mod.on) {
        if (!knownBase(base)) continue
        checked += 1
        const item = parse(itemText(mod, base))
        const found = item.statsByType.flatMap(({ stat, type }) => stat.trade.ids[type] ?? [])
        const missing = ids.filter(id => !hasId(found, id))
        const wrong = allMistakes(item)
        const unread = ids.length > 0 && item.unknownModifiers.length > 0
        if (((missing.length || unread) && !mod.lines.some(line => REMOVED.test(line))) || wrong.length) {
          problems.push(`${base}: ${mod.lines.join(' / ')} -> ${[...found, ...wrong].join(', ') || 'not read'}, not ${missing.join(', ')}`)
        }
      }
    }
    expect(checked).toBeGreaterThan(5000)
    expect(problems).toEqual([])
  })

  // the trade site finds worse items than yours when this is the wrong way round
  it('is searched for better rolls, not worse ones', () => {
    const problems: string[] = []
    for (const mod of testData<Modifier>('modifiers.ndjson')) {
      // an item's own modifiers help the player, if they are not a trade-off
      if (!/explicit|crafted/.test(mod.kind) || mod.lines.length > 1) continue
      const base = mod.on.find(knownBase)
      if (!base) continue
      for (const { stat, sources } of parse(itemText(mod, base)).statsByType) {
        const value = sources[0].contributes?.value
        if (value && stat.better !== StatBetter.NotComparable && stat.better === -Math.sign(value)) {
          problems.push(mod.lines[0])
        }
      }
    }
    expect(problems).toEqual([])
  })
})
