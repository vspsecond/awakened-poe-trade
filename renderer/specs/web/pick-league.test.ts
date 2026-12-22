import { describe, expect, it, vi } from 'vitest'
import { Host } from '@/web/background/IPC'
import { AppConfig } from '@/web/Config'
import { pickLeague, useLeagues } from '@/web/background/Leagues'

const HC = [{ id: 'Hardcore' }]
const STANDARD = { id: 'Standard', rules: [] }
const HARDCORE = { id: 'Hardcore', rules: HC }
const NEW = { id: 'New', rules: [] }
const HC_NEW = { id: 'Hardcore New', rules: HC }
const EVENT = { id: 'Race', event: true, rules: [] }

// A wrong pick shows the prices of another league.
describe('the league to use when the last one is gone', () => {
  it('is of the same kind, in any place of the list', () => {
    const all = [STANDARD, HARDCORE, EVENT, HC_NEW, NEW]
    expect(pickLeague(all, 'Old')?.id).toBe('New')
    expect(pickLeague(all, undefined)?.id).toBe('New')
    expect(pickLeague(all, 'Hardcore Old')?.id).toBe('Hardcore New')
    expect(pickLeague(all, 'HC Old')?.id).toBe('Hardcore New')
  })

  it('is the permanent one of that kind between leagues', () => {
    expect(pickLeague([HARDCORE, EVENT, STANDARD], 'Old')?.id).toBe('Standard')
    expect(pickLeague([STANDARD, EVENT, HARDCORE], 'Hardcore Old')?.id).toBe('Hardcore')
    expect(pickLeague([], 'Old')).toBeUndefined()
  })
})

it('permanent Hardcore can be chosen and stays chosen', async () => {
  AppConfig().leagueId = 'Hardcore'
  const ssf = { id: 'SSF Standard', rules: [{ id: 'NoParties' }] }
  vi.mocked(Host.proxy).mockResolvedValueOnce(
    new Response(JSON.stringify([STANDARD, HARDCORE, ssf, NEW, HC_NEW])))
  const leagues = useLeagues()
  await leagues.load()
  expect(leagues.error.value).toBeNull()
  expect(leagues.list.value.map(league => league.id))
    .toEqual(['Standard', 'Hardcore', 'New', 'Hardcore New'])
  expect(leagues.selectedId.value).toBe('Hardcore')
})
