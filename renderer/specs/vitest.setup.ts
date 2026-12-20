import fs from 'fs'
import { fileURLToPath } from 'url'
import { vi } from 'vitest'
import { reactive } from 'vue'
import type { Config } from '@/web/Config'

/** The settings the app sees; `vi.unmock('@/web/Config')` gives the real ones */
export const settings = reactive({
  language: 'en',
  realm: 'pc-ggg',
  accountName: '',
  leagueId: 'Standard',
  widgets: [{ wmType: 'price-check', apiLatencySeconds: 2 }]
}) as unknown as Config

vi.mock('@/web/Config', () => ({
  AppConfig: (type?: string) => type ? settings.widgets.find(w => w.wmType === type) : settings,
  poeWebApi: () => 'www.pathofexile.com'
}))

vi.mock('@/web/background/IPC', () => ({
  Host: {
    proxy: vi.fn(async () => { throw new Error('tests do not use the network') }),
    onEvent: vi.fn(() => new AbortController()),
    sendEvent: vi.fn(),
    getConfig: vi.fn(async () => null),
    logs: { value: '' },
    version: { value: '0.0.0' },
    isElectron: true,
    isExileLens: true
  }
}))

// the app loads its data over HTTP; the tests read the same files
vi.stubGlobal('fetch', vi.fn(async (url: string) =>
  new Response(new Uint8Array(fs.readFileSync(fileURLToPath(url))))
))
