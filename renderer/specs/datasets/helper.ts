import fs from 'fs'
import path from 'path'
import { BaseType, CLIENT_STRINGS as _$, init, ITEM_BY_REF } from '@/assets/data'
import { ItemCategory, parseClipboard, ParsedItem } from '@/parser'
import { createPresets } from '@/web/price-check/filters/create-presets'
import type { FilterOrGroup } from '@/web/price-check/filters/interfaces'
import { apiToSatisfySearch } from '@/web/price-check/trade/common'
import { createTradeRequest as createBulkRequest } from '@/web/price-check/trade/pathofexile-bulk'
import { createTradeRequest } from '@/web/price-check/trade/pathofexile-trade'
import { settings } from '../vitest.setup'

const read = (file: string) => fs.readFileSync(path.resolve(__dirname, file), 'utf8')
const readLines = <T>(file: string) => read(file)
  .split('\n')
  .filter(Boolean)
  .map(line => JSON.parse(line) as T)
/** A file of this folder, one JSON value per line */
export const testData = <T>(file: string) => readLines<T>(file)
/** The app's own data: items or stats */
export const appData = <T>(language: Language, file: string) =>
  readLines<T>(`../../public/data/${language}/${file}.ndjson`)

export type Language = 'en' | 'ru'

export async function loadGame (language: Language) {
  settings.language = language
  await init(language)
}

export function parse (text: string): ParsedItem {
  return parseClipboard(text).match(
    item => item,
    (error) => { throw new Error(`${error}\n${text}`) }
  )
}

type Preset = ReturnType<typeof createPresets>['presets'][number]

const choose = (stat: FilterOrGroup): FilterOrGroup => stat.group
  ? { ...stat, meta: { ...stat.meta, disabled: false }, stats: stat.stats.map(stat => ({ ...stat, disabled: false })) } as FilterOrGroup
  : { ...stat, disabled: false }

/** The search of one tab of the price check, with the app's default settings */
export function searchOf (item: ParsedItem, preset: Preset, all = false) {
  const stats = all ? preset.stats.map(choose) : preset.stats
  if (apiToSatisfySearch(item, stats, preset.filters) === 'bulk') {
    return { api: 'bulk' as const, query: createBulkRequest(preset.filters, item, ['divine', 'chaos']).query }
  }
  return { api: 'trade' as const, query: createTradeRequest(preset.filters, stats).query }
}

export function presetsOf (item: ParsedItem) {
  return createPresets(item, {
    league: 'Standard',
    merchantOnly: true,
    currency: null,
    collapseListings: 'app',
    activateStockFilter: false,
    searchStatRange: 10,
    useEn: true
  }).presets
}

// ---- what the trade site knows (trade-site.json)

const SITE = JSON.parse(read('trade-site.json')) as {
  stats: Record<string, string[]>
  reduced: Record<string, string>
  twins: string[][]
  types: string[]
  names: string[]
  bases: Record<string, string[]>
  discs: string[]
  tags: string[]
  filters: Record<string, Record<string, Array<string | null> | null>>
}
const STAT_IDS = new Set(Object.entries(SITE.stats).flatMap(([type, ids]) => ids.map(id => `${type}.${id}`)))
/** Stats the site counts in the "reduced" direction, with their text */
export const REDUCED_WORDINGS = SITE.reduced
export const TRADE_TYPES = new Set(SITE.types)
export const TRADE_NAMES = new Set(SITE.names)
/** The bases of uniques that have more than one */
export const TRADE_BASES = SITE.bases
const TRADE_DISCS = new Set(SITE.discs)
const TRADE_TAGS = new Set(SITE.tags)

export const isOnTradeSite = (id: string) => STAT_IDS.has(id)

const TWINS = new Map(SITE.twins.flatMap(ids => ids.map(id => [id, ids])))
/** The trade ids found have this one, or one with the same text */
export function hasId (found: string[], id: string) {
  const same = TWINS.get(id) ?? [id]
  return found.some(id => same.includes(id.replace(/^\{\w+\}/, '')) || same.includes(id.split('|')[0]))
}

type Named = string | { option: string, discriminator?: string } | undefined
const named = (value: Named) => typeof value === 'object' ? value.option : value

/** Everything in a search the trade site would not understand */
export function mistakes (search: ReturnType<typeof searchOf>): string[] {
  if (search.api === 'bulk') {
    return [...search.query.want, ...search.query.have]
      .filter(tag => !TRADE_TAGS.has(tag))
      .map(tag => `currency ${tag}`)
  }
  const out: string[] = []
  const { query } = search
  for (const { id } of query.stats.flatMap(group => group.filters)) {
    if (!STAT_IDS.has(id)) out.push(`stat ${id}`)
  }
  for (const [group, { filters }] of Object.entries(query.filters)) {
    for (const [name, value] of Object.entries(filters)) {
      const options = SITE.filters[group]?.[name]
      const option = named(value as Named)
      if (options === undefined) {
        out.push(`filter ${group}.${name}`)
      } else if (options && !options.includes(option ?? null)) {
        out.push(`option ${group}.${name}=${option}`)
      }
    }
  }
  const type = query.type as Named
  const name = query.name as Named
  if (type && !TRADE_TYPES.has(named(type)!)) out.push(`type ${named(type)}`)
  if (name && !TRADE_NAMES.has(named(name)!)) out.push(`name ${named(name)}`)
  for (const value of [type, name]) {
    if (typeof value === 'object' && value.discriminator && !TRADE_DISCS.has(value.discriminator)) {
      out.push(`disc ${value.discriminator}`)
    }
  }
  return out
}

/** Mistakes of every tab of the price check, also with all stats chosen */
export function allMistakes (item: ParsedItem): string[] {
  return [...new Set(presetsOf(item).flatMap(preset => [
    ...mistakes(searchOf(item, preset)),
    ...mistakes(searchOf(item, preset, true))
  ]))]
}

// ---- item text as the game copies it

/** "+(5-8) to Strength" -> "+7(5-8) to Strength" */
export function roll (line: string): string {
  return line.replace(/([+-]?)\((-?[\d.]+)-(-?[\d.]+)\)/g, (_, sign: string, from: string, to: string) => {
    const digits = Math.max(...[from, to].map(text => text.split('.')[1]?.length ?? 0))
    const [min, max] = [from, to].map(text => Number(`${sign === '-' ? '-' : ''}${text}`))
    const value = Number(((min + max) / 2).toFixed(digits))
    const range = (min === max) ? '' : `(${min}-${max})`
    return `${sign === '+' ? '+' : ''}${value}${range}`
  })
}

/** An item as it drops, with no modifiers */
export function plainItem (base: BaseType, { rarity = _$.RARITY_NORMAL, itemLevel = 84, after = '' } = {}): string {
  const { namespace, unique, craftable, gem } = base
  let name = base.name
  const sections = [`${_$.ITEM_LEVEL}${itemLevel}`]
  if (namespace === 'UNIQUE') {
    rarity = _$.RARITY_UNIQUE
    name += `\n${knownBase(unique!.base)!.name}`
  } else if (namespace === 'GEM') {
    rarity = _$.RARITY_GEM
    sections[0] = `?\n${_$.GEM_LEVEL}1`
    if (gem!.vaal) {
      // the skill of the ordinary gem is named first
      sections.push(name)
      name = ITEM_BY_REF('GEM', base.refName.replace(/^Vaal (Impurity)?/, (_, purity) => purity ? 'Purity' : ''))?.[0].name ?? name
    }
  } else if (namespace === 'DIVINATION_CARD') {
    rarity = _$.RARITY_DIVCARD
  } else if (namespace === 'CAPTURED_BEAST') {
    rarity = _$.RARITY_RARE
    name = `Doom\n${name}`
    sections.push(_$.BEAST_HELP)
  } else if (base.refName === 'Viscera') {
    sections.push(_$.VISCERA_HELP)
  } else if (!craftable) {
    rarity = _$.RARITY_CURRENCY
  }
  return [
    `${_$.ITEM_CLASS}?\n${_$.RARITY}${rarity}\n${name}${after}`,
    ...sections
  ].join('\n--------\n') + '\n'
}

export const knownBase = (name: string) => ITEM_BY_REF('ITEM', name)?.[0]
export { ItemCategory, _$ as TEXTS }
export type { BaseType }
