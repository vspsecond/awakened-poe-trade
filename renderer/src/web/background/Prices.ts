import { shallowRef, watch, readonly } from 'vue'
import { createGlobalState } from '@vueuse/core'
import { Host } from '@/web/background/IPC'
import { useLeagues } from './Leagues'
import { useNotices } from './notices'

interface NinjaDenseInfo {
  chaos: number
  graph: Array<number | null>
  name: string
  variant?: string
}

type PriceDatabase = Array<{ ns: string, url: string, lines: string }>
const RETRY_INTERVAL_MS = 4 * 60 * 1000
const FAIL_PAUSE_MS = 30 * 1000
const UPDATE_INTERVAL_MS = 31 * 60 * 1000
const INTEREST_SPAN_MS = 20 * 60 * 1000
const SOURCE_TIMEOUT_MS = 20 * 1000
const COPY_MAX_AGE_MS = 24 * 60 * 60 * 1000

interface DbQuery {
  ns: string
  name: string
  variant: string | undefined
}

export interface CurrencyValue {
  min: number
  max: number
  currency: 'chaos' | 'div'
}

export const usePoeninja = createGlobalState(() => {
  const leagues = useLeagues()

  const xchgRate = shallowRef<number | undefined>(undefined)

  const isLoading = shallowRef(false)
  let PRICES_DB: PriceDatabase = []
  let lastUpdateTime = 0
  let downloadController: AbortController | undefined
  let lastInterestTime = 0
  let lastFailTime = 0
  let failureShown = false

  async function load (force: boolean = false) {
    const league = leagues.selected.value
    if (!league || !league.isPopular || league.realm !== 'pc-ggg') return

    if (!force && (
      (Date.now() - lastUpdateTime) < UPDATE_INTERVAL_MS ||
      (Date.now() - lastInterestTime) > INTEREST_SPAN_MS
    )) return
    if (downloadController) downloadController.abort()
    const controller = new AbortController()
    downloadController = controller

    try {
      isLoading.value = true
      PRICES_DB = await downloadPrices(league.id, controller.signal)
      const divine = findPriceByQuery({ ns: 'ITEM', name: 'Divine Orb', variant: undefined })
      if (divine && divine.chaos >= 30) {
        xchgRate.value = divine.chaos
      }
      lastUpdateTime = Date.now()
      failureShown = false
    } catch (e) {
      // replaced by a newer download (another league)
      if (downloadController !== controller) return
      lastFailTime = Date.now()
      console.warn(e)
      // Exile Lens: say once why a price check shows "?" instead of prices
      const isWanted = (Date.now() - lastInterestTime) < INTEREST_SPAN_MS
      if (isWanted && !PRICES_DB.length && !failureShown) {
        failureShown = true
        useNotices().notify('prices_failed')
      }
    } finally {
      if (downloadController === controller) isLoading.value = false
    }
  }

  function queuePricesFetch () {
    lastInterestTime = Date.now()
    // a price check must not restart a running download or repeat a failed one
    if (isLoading.value || (Date.now() - lastFailTime) < FAIL_PAUSE_MS) return
    load()
  }

  function selectedLeagueToUrl (): string {
    const league = leagues.selectedId.value!
    switch (league) {
      case 'Standard': return 'standard'
      case 'Hardcore': return 'hardcore'
      default: {
        let ninjaId = league.replace('Hardcore ', '').toLowerCase()
        if (league.startsWith('Hardcore ')) {
          ninjaId += 'hc'
        }
        return ninjaId
      }
    }
  }

  function findPriceByQuery (query: DbQuery) {
    // NOTE: order of keys is important
    const searchString = JSON.stringify({
      name: query.name,
      variant: query.variant,
      chaos: 0
    }).replace(':0}', ':')

    for (const { ns, url, lines } of PRICES_DB) {
      if (ns !== query.ns) continue

      const startPos = lines.indexOf(searchString)
      if (startPos === -1) continue
      const endPos = lines.indexOf('}', startPos)

      const info: NinjaDenseInfo = JSON.parse(lines.slice(startPos, endPos + 1))

      return {
        ...info,
        url: `https://poe.ninja/poe1/economy/${selectedLeagueToUrl()}/${url}/${denseInfoToDetailsId(info)}`
      }
    }
    return null
  }

  function autoCurrency (value: number | [number, number]): CurrencyValue {
    if (Array.isArray(value)) {
      if (value[1] > (xchgRate.value || 9999)) {
        return { min: chaosToStable(value[0]), max: chaosToStable(value[1]), currency: 'div' }
      }
      return { min: value[0], max: value[1], currency: 'chaos' }
    }
    if (value > ((xchgRate.value || 9999) * 0.94)) {
      if (value < ((xchgRate.value || 9999) * 1.06)) {
        return { min: 1, max: 1, currency: 'div' }
      } else {
        return { min: chaosToStable(value), max: chaosToStable(value), currency: 'div' }
      }
    }
    return { min: value, max: value, currency: 'chaos' }
  }

  function chaosToStable (count: number) {
    return count / (xchgRate.value || 9999)
  }

  setInterval(() => {
    load()
  }, RETRY_INTERVAL_MS)

  watch(leagues.selectedId, () => {
    xchgRate.value = undefined
    PRICES_DB = []
    // if this download fails, the next price check tries again
    lastUpdateTime = 0
    load(true)
  })

  return {
    xchgRate: readonly(xchgRate),
    findPriceByQuery,
    autoCurrency,
    queuePricesFetch,
    initialLoading: () => isLoading.value && !PRICES_DB.length
  }
})

// Exile Lens: the prices from poe.ninja, and when it cannot be reached
// (blocked by a provider), from the copy in our own repository.
export async function downloadPrices (league: string, signal: AbortSignal): Promise<PriceDatabase> {
  try {
    return readPrices(await fetchText(
      `poe.ninja/poe1/api/economy/current/dense/overviews?league=${encodeURIComponent(league)}&language=en`,
      AbortSignal.any([signal, AbortSignal.timeout(SOURCE_TIMEOUT_MS)])))
  } catch (e) {
    if (signal.aborted) throw e
    console.warn(e)
  }
  // poe.ninja's answer of the last half hour, saved by exile-lens's workflow
  // prices.yml (scripts/save-prices.mjs)
  const copy = await fetchText(
    `raw.githubusercontent.com/vspsecond/exile-lens/prices/poe1/${encodeURIComponent(league)}.json`, signal)
  const savedAt = /^{"savedAt":"([^"]+)"/.exec(copy)?.[1] ?? ''
  if (!(Date.now() - Date.parse(savedAt) < COPY_MAX_AGE_MS)) {
    throw new Error('the copy of the prices is too old')
  }
  return readPrices(copy)
}

async function fetchText (url: string, signal: AbortSignal): Promise<string> {
  // an old or failed answer must not come from the browser's cache
  const response = await Host.proxy(url, { signal, cache: 'no-cache' })
  if (!response.ok) throw new Error(`prices: HTTP ${response.status}`)
  return await response.text()
}

function readPrices (jsonBlob: string): PriceDatabase {
  const database = splitJsonBlob(jsonBlob)
  if (!database.length) throw new Error('the price data is empty')
  return database
}

function denseInfoToDetailsId (info: NinjaDenseInfo): string {
  return ((info.variant) ? `${info.name}, ${info.variant}` : info.name)
    .normalize('NFKD')
    .replace(/[^a-zA-Z0-9:\- ]/g, '')
    .toLowerCase()
    .replace(/ /g, '-')
}

function splitJsonBlob (jsonBlob: string): PriceDatabase {
  const NINJA_OVERVIEW = '{"type":"'
  const NAMESPACE_MAP: Array<{ ns: string, url: string, type: string }> = [
    { ns: 'ITEM', url: 'currency', type: 'Currency' },
    { ns: 'ITEM', url: 'fragments', type: 'Fragment' },
    { ns: 'ITEM', url: 'delirium-orbs', type: 'DeliriumOrb' },
    { ns: 'ITEM', url: 'artifacts', type: 'Artifact' },
    { ns: 'ITEM', url: 'base-types', type: 'BaseType' },
    { ns: 'ITEM', url: 'fossils', type: 'Fossil' },
    { ns: 'ITEM', url: 'resonators', type: 'Resonator' },
    { ns: 'ITEM', url: 'incubators', type: 'Incubator' },
    { ns: 'ITEM', url: 'oils', type: 'Oil' },
    { ns: 'ITEM', url: 'vials', type: 'Vial' },
    { ns: 'ITEM', url: 'invitations', type: 'Invitation' },
    { ns: 'ITEM', url: 'blighted-maps', type: 'BlightedMap' },
    { ns: 'ITEM', url: 'blight-ravaged-maps', type: 'BlightRavagedMap' },
    { ns: 'ITEM', url: 'essences', type: 'Essence' },
    { ns: 'ITEM', url: 'maps', type: 'Map' },
    { ns: 'ITEM', url: 'tattoos', type: 'Tattoo' },
    { ns: 'ITEM', url: 'omens', type: 'Omen' },
    { ns: 'ITEM', url: 'coffins', type: 'Coffin' },
    { ns: 'ITEM', url: 'allflame-embers', type: 'AllflameEmber' },
    { ns: 'ITEM', url: 'djinn-coins', type: 'DjinnCoin' },
    { ns: 'ITEM', url: 'astrolabes', type: 'Astrolabe' },
    { ns: 'ITEM', url: 'runegrafts', type: 'Runegraft' },
    { ns: 'ITEM', url: 'ducats', type: 'Ducat' },
    { ns: 'ITEM', url: 'enshrouding-crystals', type: 'EnshroudingCrystal' },
    { ns: 'ITEM', url: 'corpses', type: 'Corpse' },
    { ns: 'ITEM', url: 'threads', type: 'Thread' },
    { ns: 'DIVINATION_CARD', url: 'divination-cards', type: 'DivinationCard' },
    { ns: 'CAPTURED_BEAST', url: 'beasts', type: 'Beast' },
    { ns: 'UNIQUE', url: 'unique-jewels', type: 'UniqueJewel' },
    { ns: 'UNIQUE', url: 'unique-flasks', type: 'UniqueFlask' },
    { ns: 'UNIQUE', url: 'unique-weapons', type: 'UniqueWeapon' },
    { ns: 'UNIQUE', url: 'unique-armours', type: 'UniqueArmour' },
    { ns: 'UNIQUE', url: 'unique-accessories', type: 'UniqueAccessory' },
    { ns: 'UNIQUE', url: 'unique-maps', type: 'UniqueMap' },
    { ns: 'UNIQUE', url: 'unique-relics', type: 'UniqueRelic' },
    { ns: 'UNIQUE', url: 'unique-tinctures', type: 'UniqueTincture' },
    { ns: 'GEM', url: 'skill-gems', type: 'SkillGem' }
  ]

  const database: PriceDatabase = []
  let startPos = jsonBlob.indexOf(NINJA_OVERVIEW)
  if (startPos === -1) return []

  while (true) {
    const endPos = jsonBlob.indexOf(NINJA_OVERVIEW, startPos + 1)

    const type = jsonBlob.slice(
      startPos + NINJA_OVERVIEW.length,
      jsonBlob.indexOf('"', startPos + NINJA_OVERVIEW.length)
    )
    const lines = jsonBlob.slice(startPos, (endPos === -1) ? jsonBlob.length : endPos)

    const isSupported = NAMESPACE_MAP.find(entry => entry.type === type)
    if (isSupported) {
      database.push({ ns: isSupported.ns, url: isSupported.url, lines })
    }

    if (endPos === -1) break
    startPos = endPos
  }
  return database
}

export function displayRounding (value: number, fraction: boolean = false): string {
  if (fraction && Math.abs(value) < 1) {
    if (value === 0) return '0'
    const r = `1\u200A/\u200A${displayRounding(1 / value)}`
    return r === '1\u200A/\u200A1' ? '1' : r
  }
  if (Math.abs(value) < 10) {
    // Exile Lens: 0.04 stays 0.04 and does not become 0
    const rounded = (Math.abs(value) < 0.05) ? value.toPrecision(1) : value.toFixed(1)
    return Number(rounded).toString().replace('.', '\u200A.\u200A')
  }
  return Math.round(value).toString()
}
