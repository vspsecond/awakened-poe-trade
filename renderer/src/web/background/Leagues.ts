import { computed, shallowRef, readonly } from 'vue'
import { createGlobalState } from '@vueuse/core'
import { AppConfig, poeWebApi } from '@/web/Config'
import { Host } from './IPC'
import { useNotices } from './notices'

// pc-ggg, pc-garena
export const PERMANENT_SC = ['Standard', '標準模式']
const PERMANENT_HC = ['Hardcore', '專家模式']

interface ApiLeague {
  id: string
  event?: boolean
  rules: Array<{ id: string }>
}

interface League {
  id: string
  isPopular: boolean
}

export const useLeagues = createGlobalState(() => {
  const isLoading = shallowRef(false)
  const error = shallowRef<string | null>(null)
  const tradeLeagues = shallowRef<League[]>([])

  const selectedId = computed<string | undefined>({
    get () {
      return (tradeLeagues.value.length)
        ? AppConfig().leagueId
        : undefined
    },
    set (id) {
      AppConfig().leagueId = id
    }
  })

  const selected = computed(() => {
    const { leagueId } = AppConfig()
    if (!tradeLeagues.value || !leagueId) return undefined
    const listed = tradeLeagues.value.find(league => league.id === leagueId)
    return {
      id: leagueId,
      realm: AppConfig().realm,
      isPopular: !isPrivateLeague(leagueId) && Boolean(listed?.isPopular)
    }
  })

  async function load () {
    isLoading.value = true
    error.value = null

    try {
      const response = await Host.proxy(`${poeWebApi()}/api/leagues?type=main&realm=pc`)
      if (!response.ok) throw new Error(JSON.stringify(Object.fromEntries(response.headers)))
      const leagues: ApiLeague[] = await response.json()

      const listed = leagues
        .filter(league =>
          !league.rules.some(rule => rule.id === 'NoParties' ||
            (rule.id === 'HardMode' && !league.event)))
      tradeLeagues.value = listed
        .map(league => {
          return { id: league.id, isPopular: true }
        })

      const leagueIsAlive = tradeLeagues.value.some(league => league.id === selectedId.value)
      if (!leagueIsAlive && !isPrivateLeague(selectedId.value ?? '')) {
        const endedId = selectedId.value
        const picked = pickLeague(listed, endedId)
        if (!picked) throw new Error('The trade site lists no leagues')
        selectedId.value = picked.id
        // every price changes with it: say so, except on the first start
        if (endedId) useNotices().notify('league_changed', endedId, picked.id)
      }
    } catch (e) {
      error.value = (e as Error).message
    } finally {
      isLoading.value = false
    }
  }

  return {
    isLoading,
    error,
    selectedId,
    selected,
    list: readonly(tradeLeagues),
    load
  }
})

// The league to use when the previous one is gone: the challenge league of
// the same kind (hardcore or not), not an event, whatever the order; else the
// permanent one of that kind.
export function pickLeague (leagues: ApiLeague[], endedId: string | undefined): ApiLeague | undefined {
  const wasHardcore = /^(Hardcore|HC)( |$)|專家/.test(endedId ?? '')
  const permanent = [...PERMANENT_SC, ...PERMANENT_HC]
  return leagues.find(league =>
    !permanent.includes(league.id) && !league.event &&
    league.rules.some(rule => rule.id === 'Hardcore') === wasHardcore) ??
    leagues.find(league => (wasHardcore ? PERMANENT_HC : PERMANENT_SC).includes(league.id)) ??
    leagues.find(league => permanent.includes(league.id)) ?? leagues[0]
}

function isPrivateLeague (id: string) {
  if (id.includes('Ruthless')) {
    return true
  }
  return /\(PL\d+\)$/.test(id)
}
