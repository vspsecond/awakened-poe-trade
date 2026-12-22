import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Host } from '@/web/background/IPC'
import { useLeagues } from '@/web/background/Leagues'
import { useNotices } from '@/web/background/notices'
import { settings } from '../vitest.setup'

const shown = () => useNotices().notices.value.map(({ code, params }) => [code, ...params])

beforeEach(() => { vi.useFakeTimers() })
afterEach(() => {
  useNotices().setOnScreen(true)
  vi.advanceTimersByTime(60_000)
  expect(shown()).toEqual([])
  vi.useRealTimers()
})

describe('the messages on the screen', () => {
  it('wait until the player sees the overlay', () => {
    const { notify, setOnScreen } = useNotices()
    setOnScreen(false)
    notify('no_item_text')
    vi.advanceTimersByTime(60_000)
    expect(shown()).toEqual([['no_item_text']])
    setOnScreen(true)
    vi.advanceTimersByTime(3_500)
    expect(shown()).toHaveLength(1)
    vi.advanceTimersByTime(1_000)
    expect(shown()).toEqual([])
  })

  it('are shown once each, four at most', () => {
    const { notify } = useNotices()
    notify('hotkey_taken', 'F5')
    notify('hotkey_taken', 'F9')
    notify('hotkey_taken', 'F5')
    expect(shown()).toEqual([['hotkey_taken', 'F9'], ['hotkey_taken', 'F5']])
    for (const key of ['F1', 'F2', 'F3']) notify('hotkey_taken', key)
    expect(shown().map(([, key]) => key)).toEqual(['F5', 'F1', 'F2', 'F3'])
  })
})

describe('the league', () => {
  // as the site lists them: softcore, hardcore, solo, Ruthless and events
  const LEAGUES = [
    ['Standard'], ['Hardcore', 'Hardcore'], ['SSF Standard', 'NoParties'],
    ['Covens'], ['Hardcore Covens', 'Hardcore'], ['SSF Covens', 'NoParties'],
    ['Ruthless Covens', 'HardMode'], ['HC Ruthless Covens', 'Hardcore', 'HardMode']
  ].map(([id, ...rules]) => ({ id, rules: rules.map(id => ({ id })) }))
  const answer = (leagues: object[], status = 200) =>
    vi.mocked(Host.proxy).mockImplementation(async () => new Response(JSON.stringify(leagues), { status }))
  const load = async (leagueId?: string) => {
    settings.leagueId = leagueId
    await useLeagues().load()
    return settings.leagueId
  }
  beforeEach(() => { answer(LEAGUES) })

  it('is the challenge league on the first start, without a message', async () => {
    expect(await load()).toBe('Covens')
    expect(useLeagues().list.value.map(({ id }) => id)).toEqual(['Standard', 'Hardcore', 'Covens', 'Hardcore Covens'])
    expect(shown()).toEqual([])
  })

  it.each([
    ['Mirage', 'Covens'],
    ['Hardcore Mirage', 'Hardcore Covens']
  ])('%s becomes %s when it ended, with a message', async (ended, next) => {
    expect(await load(ended)).toBe(next)
    expect(shown()).toEqual([['league_changed', ended, next]])
  })

  it.each(['Standard', 'Friends (PL12345)', 'Ruthless Covens'])('stays %s', async (id) => {
    expect(await load(id)).toBe(id)
    expect(useLeagues().error.value).toBe(null)
    // poe.ninja has prices only for the big ones
    expect(useLeagues().selected.value?.isPopular).toBe(id === 'Standard')
  })

  it('is not an event, and Standard between leagues', async () => {
    answer([{ ...LEAGUES[3], id: 'Race', event: true }, ...LEAGUES.slice(0, 3)])
    expect(await load('Covens')).toBe('Standard')
  })

  it('stays when the trade site is down', async () => {
    answer([], 503)
    expect(await load('Covens')).toBe('Covens')
    expect(useLeagues().error.value).not.toBe(null)
    expect(useLeagues().isLoading.value).toBe(false)
  })
})
