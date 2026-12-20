// Rebuilds the test data in this folder after a game patch:
//   node specs/datasets/update.mjs <trade lists folder> <league>
// <trade lists folder> has the trade site's public lists, saved from
// https://www.pathofexile.com/api/trade/data/{stats,items,static,filters}
// as stats.json, items.json, static.json and filters.json.
// Modifiers, bases and uniques come from Path of Building (MIT, see README.md).
import fs from 'fs'
import path from 'path'

const REPO = 'PathOfBuildingCommunity/PathOfBuilding'
const HERE = import.meta.dirname
const [,, LISTS, LEAGUE] = process.argv

// ---- the trade site: every id a search may use

const list = (name) => JSON.parse(fs.readFileSync(path.join(LISTS, `${name}.json`), 'utf8')).result

const stats = {}
// wordings that count down: for "#% reduced ..." the site expects 20, not -20
const reduced = {}
// ids with the same text, mostly one of them from before a change of the game
const twins = {}
for (const entry of list('stats').flatMap(group => group.entries)) {
  const dot = entry.id.indexOf('.')
  ;(stats[entry.id.slice(0, dot)] ??= []).push(entry.id.slice(dot + 1))
  const text = `${entry.type} ${entry.text.replace(/ \((Local|Legacy)\)$/, '')}`
  ;(twins[text] ??= []).push(entry.id)
  if (/#.*\b(reduced|less|slower|fewer|lose)\b|\blose\b.*#/i.test(entry.text)) {
    reduced[entry.id] = entry.text.replace(/ \((Local|\w+ Jewels?|Shields|Staves|Maps)\)$/, '')
  }
}
const items = list('items').flatMap(group => group.entries)
const filters = {}
for (const group of list('filters')) {
  filters[group.id] = {}
  for (const filter of group.filters) {
    filters[group.id][filter.id] = filter.option?.options?.map(option => option.id) ?? null
  }
}
const unique = (values) => [...new Set(values.filter(Boolean))].sort()
fs.writeFileSync(path.join(HERE, 'trade-site.json'), JSON.stringify({
  stats,
  reduced,
  twins: Object.values(twins).filter(ids => ids.length > 1),
  types: unique(items.map(item => item.type)),
  names: unique(items.map(item => item.name)),
  // uniques whose base changed, or that have several
  bases: Object.fromEntries(
    unique(items.map(item => item.name))
      .map(name => [name, unique(items.filter(item => item.name === name).map(item => item.type))])
      .filter(([, types]) => types.length > 1)),
  // "The Beachhead" with the disc "warfortshill"
  discs: unique(items.map(item => item.disc)),
  tags: unique(list('static').flatMap(group => group.entries.map(entry => entry.id))),
  filters
}).replaceAll('],', '],\n') + '\n')

// ---- the prices the app downloads: only the names, the values change daily

const response = await fetch(`https://poe.ninja/poe1/api/economy/current/dense/overviews?league=${encodeURIComponent(LEAGUE)}&language=en`)
if (!response.ok) throw new Error(`prices: ${response.status}`)
const prices = await response.json()
// priced by what they roll, not by name; the app shows no price for them
const ROLLED = ['ImbuedGem', 'ValdoMap', 'ClusterJewel', 'ForbiddenJewel', 'Viscera', 'IncursionTemple']
fs.writeFileSync(path.join(HERE, 'prices.json'), '{\n' + [...prices.currencyOverviews, ...prices.itemOverviews]
  // currencies and fragments come twice
  .filter(({ type, lines }, i, all) => lines.length && all.findLastIndex(other => other.type === type) === i)
  .map(({ type, lines }) => {
    const names = []
    const seen = new Set()
    for (const { name, variant } of ROLLED.includes(type) ? [] : lines) {
      // thousands of combinations of a base or gem with a level: each name
      // and each variant is there at least once
      if (lines.length > 5000 && seen.has(name) && seen.has(variant)) continue
      seen.add(name).add(variant)
      names.push(variant ? [name, variant] : [name])
    }
    return `${JSON.stringify(type)}:${JSON.stringify(names)}`
  })
  .join(',\n') + '}\n')

// ---- Path of Building

async function pob (file) {
  const url = `https://raw.githubusercontent.com/${REPO}/dev/src/Data/${file}.lua`
  const response = await fetch(url)
  if (!response.ok) throw new Error(`${response.status} ${url}`)
  return (await response.text()).replaceAll('\r', '')
}

const STRING = /"((?:[^"\\]|\\.)*)"/g
const strings = (lua) => Array.from(lua.matchAll(STRING), m => m[1].replaceAll('\\n', '\n').replace(/\\(.)/g, '$1'))
const field = (lua, name) => new RegExp(`\\b${name} = "((?:[^"\\\\]|\\\\.)*)"`).exec(lua)?.[1]

/** "+(8-12) to Strength" -> "+# to Strength" */
const template = (text) => text.replace(/([+-]?)\(-?[\d.]+--?[\d.]+\)|([+-]?)\d+(?:\.\d+)?/g, '$1$2#')

const BASES = 'amulet axe belt body boots bow claw dagger flask gloves graft helmet jewel mace quiver ring shield staff sword tincture wand'.split(' ')
const KINDS = {
  ModExplicit: 'explicit',
  ModDelve: 'explicit',
  ModVeiled: 'explicit',
  ModFlask: 'explicit',
  ModTincture: 'explicit',
  ModGraft: 'explicit',
  ModJewel: 'explicit',
  ModJewelAbyss: 'explicit',
  ModJewelCluster: 'explicit',
  ModCorrupted: 'corrupted',
  ModEldritch: 'eldritch',
  ModSynthesis: 'synthesised',
  ModFoulborn: 'unique',
  ModItemExclusive: 'unique'
}

// "Maelstrom Staff" -> "Maelström Staff"
const plainLetters = (name) => name.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
const accented = new Map(items
  .flatMap(item => [item.name, item.type])
  .filter(name => name && plainLetters(name) !== name)
  .map(name => [plainLetters(name), name]))
const spelled = (name) => accented.get(plainLetters(name)) ?? name

const bases = []
for (const lua of await Promise.all(BASES.map(name => pob(`Bases/${name}`)))) {
  for (const [, name, base] of lua.matchAll(/itemBases\["(.*)"\] = \{\n([\s\S]*?)\n\}/g)) {
    const tags = /\btags = \{(.*)\}/.exec(base)[1].match(/\w+(?= = true)/g)
    const influences = strings(/\binfluenceTags = \{(.*)\}/.exec(base)?.[1] ?? '')
    bases.push({
      name: spelled(name.replace(/ \(.*\)$/, '')),
      type: [field(base, 'type'), field(base, 'subType')].filter(name => name && /^(?!Armour|Evasion|Energy)/.test(name)).join(' '),
      tags: new Set([...tags, ...influences])
    })
  }
}

// the same modifier in the list of the trade site, where some numbers are fixed:
// "Enemies within 6 metres ..." is another stat than "... within # metres"
const plain = (text) => template(text).replaceAll('+#', '#')
const numbers = (text) => text.match(/\(-?[\d.]+--?[\d.]+\)|\d+(?:\.\d+)?|#/g) ?? []
const siteStats = new Map()
for (const { id, text, type } of list('stats').flatMap(group => group.entries)) {
  if (!/^\w+\.stat_\d+$/.test(id)) continue
  const wording = text.replace(/ \((Local|Legacy)\)$/, '')
  const key = `${type} ${plain(wording)}`
  siteStats.set(key, [...(siteStats.get(key) ?? []), { id: Number(id.split('_')[1]), numbers: numbers(wording) }])
}
function idsByText (type, line, ids) {
  const own = numbers(line)
  const rolls = (stat) => stat.numbers.filter(text => text === '#').length
  const same = (siteStats.get(`${type} ${plain(line)}`) ?? [])
    .filter(stat => stat.numbers.every((text, i) => text === '#' || text === own[i]))
  const known = same.filter(stat => ids.includes(stat.id))
  if (known.length) return known.map(stat => stat.id)
  const least = Math.min(...same.map(rolls))
  return same.filter(stat => rolls(stat) === least).map(stat => stat.id)
}

const mods = []
for (const [file, kind] of Object.entries(KINDS)) {
  for (const line of (await pob(file)).split('\n')) {
    if (!line.includes('tradeHashes = ')) continue
    const type = field(line, 'type')
    const head = line
      .slice(line.indexOf('= {') + 3, line.indexOf('statOrder = '))
      .replace(/\b(type|affix|group) = "(?:[^"\\]|\\.)*",/g, '')
      .replace(/modTags = \{.*?\},/, '')
    const hashes = line.slice(line.indexOf('tradeHashes = '))
    const lines = strings(head)
    // the ones without a text are other effects of the modifier
    let ids = Array.from(hashes.matchAll(/\[(\d+)\] = \{ (?!"" \})/g), m => Number(m[1]))
    if (lines.length === 1 && kind !== 'unique') {
      // some ids in the source belong to another modifier; trust the text
      const own = idsByText((kind === 'explicit' && type !== 'Corrupted') ? 'explicit' : 'implicit', lines[0], ids)
      if (own.length) ids = own
      else if (/ is in your Presence, |^Enemies within/.test(lines[0])) ids = []
    }
    const weights = /weightVal = \{(.*?)\}/.exec(line)[1].match(/\d+/g) ?? []
    mods.push({
      file,
      kind: (type === 'Corrupted') ? 'corrupted' : (kind === 'eldritch') ? type.toLowerCase() : kind,
      suffix: type === 'Suffix',
      name: field(line, 'affix') ?? '',
      local: /Local/.test(field(line, 'group') ?? ''),
      lines,
      ids,
      spawn: strings(/weightKey = \{(.*?)\}/.exec(line)[1]).map((tag, i) => [tag, Number(weights[i])])
    })
  }
}
// the crafting bench; some of its modifiers have two lines, each a stat
for (const line of (await pob('ModMaster')).split('\n')) {
  if (!line.includes('types = ')) continue
  const lines = strings(line.slice(0, line.indexOf('statOrder = ')).replace(/\b(type|affix) = "(?:[^"\\]|\\.)*",|modTags = \{.*?\},/g, ''))
  mods.push({
    kind: 'crafted',
    suffix: field(line, 'type') === 'Suffix',
    name: field(line, 'affix'),
    lines,
    ids: lines.flatMap(text => idsByText('crafted', text, [])),
    types: strings(line.slice(line.indexOf('types = ')))
  })
}

// one line per wording: where it can roll, and its trade ids
const OWN_ITEMS = {
  ModFlask: /Flask/,
  ModTincture: /Tincture/,
  ModGraft: /Graft/,
  ModJewel: /^Jewel$|^Jewel Timeless/,
  ModJewelAbyss: /Jewel Abyss/,
  ModJewelCluster: /Jewel Cluster/
}
const SPECIAL = /Flask|Tincture|Graft|Jewel/
const rows = new Map()
for (const mod of mods) {
  if (mod.kind === 'unique' || !mod.lines.length) continue
  const on = new Map()
  for (const base of bases) {
    if (mod.kind === 'crafted') {
      if (!on.has(base.type) && mod.types.includes(base.type)) on.set(base.type, base.name)
      continue
    }
    if (on.has(base.type) || base.tags.has('demigods') || (base.tags.has('not_for_sale') && !/Abyss|Cluster/.test(base.type))) continue
    const own = OWN_ITEMS[mod.file]
    if (own ? !own.test(base.type) : SPECIAL.test(base.type)) continue
    if (mod.kind === 'synthesised') {
      // the data does not say where; a local modifier needs the right item
      const text = mod.lines.join(' ')
      const item = !mod.local
        ? 'Amulet'
        : /Armour|Evasion|Energy Shield|Block|Ward/.test(text) ? 'Shield' : 'One Handed Sword'
      if (base.type.startsWith(item)) on.set(item, base.name)
    } else {
      const spawn = mod.spawn.find(([tag]) => base.tags.has(tag))
      // the weights of corrupted modifiers are not known
      const can = (mod.kind === 'corrupted') ? (spawn && (spawn[0] !== 'default' || own)) : spawn?.[1] > 0
      if (can) on.set(base.type, base.name)
    }
  }
  if (!on.size) continue
  const key = JSON.stringify([mod.kind, mod.lines.map(template), mod.ids])
  const row = rows.get(key)
  if (row) {
    for (const [type, name] of on) {
      if (!row.on.has(type)) row.on.set(type, name)
    }
  } else {
    rows.set(key, { ...mod, on })
  }
}

fs.writeFileSync(path.join(HERE, 'modifiers.ndjson'), Array.from(rows.values(), ({ kind, suffix, name, lines, ids, on }) =>
  JSON.stringify({ kind, suffix, name, lines, ids, on: [...on.values()] }) + '\n'
).join(''))

// ---- uniques, as they drop now

const idsOf = new Map()
for (const mod of mods) {
  const key = template(mod.lines.join('\n'))
  if (!idsOf.has(key)) idsOf.set(key, new Set())
  for (const id of mod.ids) idsOf.get(key).add(id)
}

const uniques = new Map()
for (const lua of await Promise.all(BASES.map(name => pob(`Uniques/${name}`)))) {
  for (const [, text] of lua.matchAll(/\[\[\n?([\s\S]*?)\]\]/g)) {
    const all = text.split('\n').map(line => line.trim())
    const count = (prefix) => all.filter(line => line.startsWith(prefix)).length
    const value = (prefix) => Number(all.find(line => line.startsWith(prefix))?.slice(prefix.length))
    const start = all.findIndex(line => line.startsWith('Implicits: '))
    const variant = value('Selected Variant: ') || count('Variant: ')
    const base = all
      .slice(1, 12)
      .filter(line => new RegExp(`^(\\{variant:([\\d,]+,)?${variant}(,[\\d,]+)?\\})?[^{]`).test(line))
      .map(line => spelled(line.replace(/\{.*?\}/g, '').replace(/ \(.*\)$/, '')))
      .filter(line => bases.some(base => base.name === line))
      .at(-1)
    if (start === -1 || !base || all[0].includes(':')) continue
    const implicitCount = value('Implicits: ')

    const current = []
    for (const [i, raw] of all.slice(start + 1).entries()) {
      const ids = /\{variant:([\d,]+)\}/.exec(raw)?.[1]
      const line = raw.replace(/\{.*?\}/g, '')
      if (!line || (ids && !ids.split(',').includes(String(variant)))) continue
      current.push({ line, implicit: i < implicitCount })
    }
    const out = { name: spelled(all[0]), base, implicits: [], mods: [] }
    for (let i = 0; i < current.length;) {
      const { line, implicit } = current[i]
      // a modifier of several lines
      const part = [4, 3, 2]
        .map(n => current.slice(i, i + n).map(row => row.line))
        .find(lines => lines.length > 1 && idsOf.has(template(lines.join('\n'))))
      const lines = part ?? [line]
      out[implicit ? 'implicits' : 'mods'].push({ lines, ids: [...(idsOf.get(template(lines.join('\n'))) ?? [])] })
      i += lines.length
    }
    uniques.set(out.name, out)
  }
}
fs.writeFileSync(path.join(HERE, 'uniques.ndjson'), Array.from(uniques.values(), item => JSON.stringify(item) + '\n').join(''))

console.log(`${rows.size} modifiers, ${uniques.size} uniques`)
