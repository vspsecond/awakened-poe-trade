import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Host } from '@/web/background/IPC'
import { downloadPrices } from '@/web/background/Prices'

const overview = (chaos: number) =>
  `"currencyOverviews":[{"type":"Currency","lines":[{"name":"Divine Orb","chaos":${chaos},"graph":[]}]}]}`
const copy = (ageMs: number) =>
  `{"savedAt":"${new Date(Date.now() - ageMs).toISOString()}",${overview(150)}`
const HOUR = 60 * 60 * 1000

let asked: string[] = []
function answer (answers: Record<string, () => Response>) {
  asked = []
  vi.spyOn(Host, 'proxy').mockImplementation(async (url, init) => {
    expect(init?.cache).toBe('no-cache')
    asked.push(String(url))
    return answers[String(url).split('/')[0]]()
  })
}
const download = () => downloadPrices('Hardcore New', new AbortController().signal)
const blocked = () => new Response('', { status: 502 })

beforeEach(() => { vi.spyOn(console, 'warn').mockImplementation(() => {}) })

describe('the prices of PoE 1', () => {
  it('come from poe.ninja', async () => {
    answer({ 'poe.ninja': () => new Response(`{${overview(200)}`) })
    expect((await download())[0].lines).toContain('"chaos":200')
    expect(asked).toHaveLength(1)
  })

  it.each([
    ['is blocked', blocked],
    ['has no prices', () => new Response('{"currencyOverviews":[]}')]
  ])('come from our copy when poe.ninja %s', async (_, ninja) => {
    answer({ 'poe.ninja': ninja, 'raw.githubusercontent.com': () => new Response(copy(HOUR)) })
    expect((await download())[0].lines).toContain('"chaos":150')
    expect(asked[1]).toBe('raw.githubusercontent.com/vspsecond/exile-lens/prices/poe1/Hardcore%20New.json')
  })

  it.each([
    ['is days old', () => new Response(copy(25 * HOUR)), 'too old'],
    ['is blocked too', blocked, 'HTTP 502']
  ])('fail when our copy %s', async (_, github, message) => {
    answer({ 'poe.ninja': blocked, 'raw.githubusercontent.com': github })
    await expect(download()).rejects.toThrow(message)
  })
})
