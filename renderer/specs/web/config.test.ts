import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { HostConfig } from '@ipc/types'
import { Host } from '@/web/background/IPC'
import type { PriceCheckWidget, Widget } from '@/web/overlay/widgets'
// first, as in the app: the windows and the settings import each other
import '@/web/overlay/widget-registry'
import { AppConfig, initConfig, poeWebApi, pushHostConfig, saveConfig } from '@/web/Config'

vi.unmock('@/web/Config')
vi.mock('vue3-apexcharts', () => ({ default: {} }))
vi.stubGlobal('document', {
  documentElement: { style: {}, classList: { toggle: vi.fn() } }
})

const plain = <T>(value: T): T => JSON.parse(JSON.stringify(value))

/** Starts the app with these saved settings; returns the ones it uses */
async function start (saved: string | null = null) {
  vi.mocked(Host.getConfig).mockResolvedValue(saved)
  await initConfig()
  vi.mocked(Host.sendEvent).mockClear()
  return plain(AppConfig())
}

const sentToHost = () => vi.mocked(Host.sendEvent).mock.calls.map(([event]) => event)

function hotkeys () {
  vi.mocked(Host.sendEvent).mockClear()
  pushHostConfig()
  return (sentToHost()[0].payload as HostConfig).shortcuts
}

describe('the saved settings', () => {
  let defaults: Awaited<ReturnType<typeof start>>
  beforeEach(async () => { defaults = await start() })

  it('come back as they were', async () => {
    defaults.fontSize = 20
    defaults.leagueId = 'Standard'
    defaults.commands = [{ text: '/kingsmarch', hotkey: 'F7', send: false }]
    const priceCheck = defaults.widgets.find(w => w.wmType === 'price-check') as PriceCheckWidget
    priceCheck.searchStatRange = 25

    const used = await start(JSON.stringify(defaults))
    expect(used.widgets[0].wmType).toBe('settings')
    const byId = (a: Widget, b: Widget) => a.wmId - b.wmId
    used.widgets.sort(byId)
    defaults.widgets.sort(byId)
    expect(used).toEqual(defaults)
  })

  it.each([
    ['damaged', '{"configVersion": 18, "wid'],
    ['of an old format', '{"configVersion": 12, "widgets": []}'],
    ['without a version', '{}'],
    ['not settings at all', 'null'],
    ['with a widget that is none', '{"configVersion": 18, "widgets": [null]}']
  ])('start from the defaults when they are %s', async (_, saved) => {
    expect(await start(saved)).toEqual(defaults)
  })

  it('from the original app keep what this one has', async () => {
    const saved = plain(defaults)
    saved.configVersion = 16
    saved.widgets = saved.widgets.filter(w => w.wmType !== 'price-check')
    for (const [i, wmType] of ['timer', 'map-check', 'item-search'].entries()) {
      saved.widgets.push({ ...saved.widgets[0], wmId: 90 + i, wmType, wmFlags: ['skip-menu'] as never })
    }
    saved.commands = [{ text: '/kingsmarch', hotkey: 'F7', send: true }]

    const used = await start(JSON.stringify(saved))
    expect(used.configVersion).toBe(defaults.configVersion)
    expect(used.commands).toEqual(saved.commands)
    expect(used.widgets.map(w => w.wmType).sort()).toEqual(defaults.widgets.map(w => w.wmType).sort())
    expect(new Set(used.widgets.map(w => w.wmId)).size).toBe(used.widgets.length)
  })

  it.each([[0, 16], [3, 10], [500, 32], ['', 16]])('with the text size %j use %i', async (fontSize, used) => {
    expect((await start(JSON.stringify({ ...defaults, fontSize }))).fontSize).toBe(used)
  })

  it('are written only when they changed, and not while a window is open', () => {
    saveConfig()
    vi.mocked(Host.sendEvent).mockClear()
    saveConfig()
    expect(Host.sendEvent).not.toHaveBeenCalled()

    const settings = AppConfig('settings')!
    AppConfig().overlayKey = 'F1'
    settings.wmWants = 'show'
    saveConfig()
    expect(Host.sendEvent).not.toHaveBeenCalled()

    settings.wmWants = 'hide'
    saveConfig()
    const [{ name, payload }] = sentToHost()
    expect(name).toBe('CLIENT->MAIN::save-config')
    expect(JSON.parse((payload as { contents: string }).contents).overlayKey).toBe('F1')
  })
})

describe('the hotkeys sent to the app', () => {
  beforeEach(async () => { await start() })

  it('are all the keys that are set', () => {
    Object.assign(AppConfig<PriceCheckWidget>('price-check')!, {
      hotkeyHold: 'Ctrl', hotkey: 'A', hotkeyLocked: 'Ctrl + B'
    })
    AppConfig().overlayKey = 'Ctrl + C'
    AppConfig().commands = [
      { text: '/hideout', hotkey: 'Ctrl + D', send: true },
      { text: '@last ty', hotkey: null, send: true }
    ]
    expect(hotkeys()).toMatchObject([
      { shortcut: 'Ctrl + A', action: { target: 'price-check', focusOverlay: false } },
      { shortcut: 'Ctrl + B', action: { target: 'price-check', focusOverlay: true } },
      { shortcut: 'Ctrl + C', action: { type: 'toggle-overlay' } },
      { shortcut: 'Ctrl + D', action: { type: 'paste-in-chat', text: '/hideout', send: true } }
    ])
  })

  it('are different ones at the start', () => {
    const used = hotkeys().map(s => s.shortcut)
    expect(used.length).toBeGreaterThan(3)
    expect(new Set(used).size).toBe(used.length)
  })
})

it.each([
  ['en', false, 'www.pathofexile.com'],
  ['ru', false, 'ru.pathofexile.com'],
  ['ru', true, 'www.pathofexile.com']
] as const)('searches in %s (international site: %s) on %s', async (language, useIntlSite, site) => {
  await start()
  Object.assign(AppConfig(), { language, useIntlSite })
  expect(poeWebApi()).toBe(site)
})

it("has the game's log read only after the map timer was turned on", async () => {
  const readsLog = () => {
    vi.mocked(Host.sendEvent).mockClear()
    pushHostConfig()
    return (sentToHost()[0].payload as HostConfig).mapTimer
  }
  const saved = await start()
  expect(readsLog()).toBe(false)
  Object.assign(saved.widgets.find(w => w.wmType === 'map-timer')!, { enabled: true })
  await start(JSON.stringify(saved))
  expect(readsLog()).toBe(true)
})
