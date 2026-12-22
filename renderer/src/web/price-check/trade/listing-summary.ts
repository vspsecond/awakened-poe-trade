import type { PricingResult } from './pathofexile-trade'

type Group = PricingResult & { listedTimes: number }

export interface ListingSummary {
  /** the listing in the middle, shown as it is listed */
  typical: PricingResult
  /** how many sellers the figure comes from */
  sellers: number
  /** ids of the counted listings under half the typical price */
  outliers: Set<string>
}

/** One fetch page: the cheap end is what a seller has to beat. */
const MAX_SELLERS = 10
const MIN_SELLERS = 3

function counted (group: Group): boolean {
  return !group.isMine && !group.stackSize && group.priceAmount > 0 &&
    group.accountStatus !== 'offline'
}

/** The currencies that can be compared with each other. */
const RATED = ['chaos', 'divine']

/** The value in chaos, or null when the rate is unknown. */
function inChaos (group: Group, chaosPerDivine: number | undefined): number | null {
  if (group.priceCurrency === 'chaos') return group.priceAmount
  return (chaosPerDivine && chaosPerDivine > 0) ? group.priceAmount * chaosPerDivine : null
}

/**
 * The typical asking price of one search: the upper middle of the first ten
 * sellers, each at their lowest price. Listings under half of it are outliers
 * (price fixing sits at the bottom). Null when no honest figure exists.
 */
export function summarizeListings (
  groups: readonly Group[],
  chaosPerDivine: number | undefined
): ListingSummary | null {
  const seen = new Set<string>()
  const first: Group[] = []
  for (const group of groups) {
    if (first.length === MAX_SELLERS) break
    if (!counted(group) || seen.has(group.accountName)) continue
    seen.add(group.accountName)
    first.push(group)
  }
  const isSame = (list: Group[]) => list.every(s => s.priceCurrency === list[0].priceCurrency)
  // a few prices in odd currencies cannot be compared: leave them out
  const sellers = isSame(first) ? first : first.filter(s => RATED.includes(s.priceCurrency))
  if (sellers.length < MIN_SELLERS) return null

  const sameCurrency = isSame(sellers)
  const values = sellers.map(s => sameCurrency ? s.priceAmount : inChaos(s, chaosPerDivine))
  if (values.some(v => v === null)) return null

  const ranked = sellers
    .map((group, i) => ({ group, value: values[i]! }))
    .sort((a, b) => a.value - b.value)
  const middle = ranked[ranked.length >> 1]
  return {
    typical: middle.group,
    sellers: sellers.length,
    outliers: new Set(ranked.filter(r => r.value < middle.value / 2).map(r => r.group.id))
  }
}
