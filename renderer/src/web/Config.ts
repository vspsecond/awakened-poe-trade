import { reactive as deepReactive, shallowRef, toRaw } from 'vue'
import isDeepEqual from 'fast-deep-equal'
import { Host } from '@/web/background/IPC'
import { HostConfig, ShortcutAction } from '@ipc/types'
import type * as widget from './overlay/widgets'
import { upgradeLook, type MapTimerWidget } from './map-timer/widget'
import type { StashSearchWidget } from './stash-search/widget'
import type { ItemCheckWidget } from './item-check/widget'
import { translateMapMods, translateReadyMade } from './stash-search/ready-made'
import { registry as widgetRegistry } from './overlay/widget-registry.js'
import { applyNewYearTheme } from './ui/new-year'

const _config = shallowRef<Config | null>(null)
let _lastSavedConfig: Config | null = null

export function AppConfig (): Config
export function AppConfig<T extends widget.Widget> (type: string): T | undefined
export function AppConfig (type?: string) {
  if (!type) {
    return _config.value!
  } else {
    return _config.value!.widgets.find(w => w.wmType === type)
  }
}

export function updateConfig (updates: Config) {
  _config.value = deepReactive(JSON.parse(JSON.stringify(updates)))
  _config.value!.fontSize = usableFontSize(_config.value!.fontSize)
  document.documentElement.style.fontSize = `${_config.value!.fontSize}px`
  applyNewYearTheme(_config.value!.newYearTheme)
  const { language, widgets } = _config.value!
  for (const widget of widgets) {
    if (widget.wmType === 'stash-search') {
      translateReadyMade(widget as StashSearchWidget, language)
    } else if (widget.wmType === 'item-check') {
      translateMapMods((widget as ItemCheckWidget).maps, language)
    }
  }
}

// an empty or tiny size would leave no readable settings to change it back
function usableFontSize (size: unknown): number {
  return (typeof size === 'number' && size > 0) ? Math.min(Math.max(size, 10), 32) : 16
}

export function saveConfig (opts?: { isTemporary: boolean }) {
  const rawConfig = toRaw(_config.value!)
  if (rawConfig.widgets.some(w => w.wmZorder === 'exclusive' && w.wmWants === 'show')) {
    return
  }

  if (!isDeepEqual(rawConfig, _lastSavedConfig)) {
    _lastSavedConfig = JSON.parse(JSON.stringify(rawConfig))
    Host.sendEvent({
      name: 'CLIENT->MAIN::save-config',
      payload: {
        contents: JSON.stringify(AppConfig()),
        isTemporary: opts?.isTemporary ?? false
      }
    })
  }
}

export function pushHostConfig () {
  Host.sendEvent({
    name: 'CLIENT->MAIN::update-host-config',
    payload: getConfigForHost()
  })
}

export async function initConfig () {
  Host.onEvent('MAIN->CLIENT::config-changed', (e) => {
    _lastSavedConfig = JSON.parse(e.contents) // should be a deep copy
    updateConfig(JSON.parse(e.contents))
  })

  const contents = await Host.getConfig()
  if (!contents) {
    updateConfig(defaultConfig())
    return
  }

  let config: Config
  try {
    config = JSON.parse(contents)
  } catch {
    updateConfig(defaultConfig())
    saveConfig({ isTemporary: true })
    return

    // TODO
    // dialog.showErrorBox(
    //   'Awakened PoE Trade - Incompatible configuration',
    //   // ----------------------
    //   'You are trying to use an older version of Awakened PoE Trade with a newer incompatible configuration file.\n' +
    //   'You need to install the latest version to continue using it.'
    // )
  }

  try {
    updateConfig(upgradeConfig(config))
  } catch (e) {
    // Exile Lens: readable, but not settings; without any the overlay stays blank
    console.error(e)
    updateConfig(defaultConfig())
  }
}

export function poeWebApi () {
  const { language, useIntlSite } = AppConfig()
  if (useIntlSite) {
    return 'www.pathofexile.com'
  }
  switch (language) {
    case 'en': return 'www.pathofexile.com'
    case 'ru': return 'ru.pathofexile.com'
    case 'cmn-Hant': return 'pathofexile.tw'
    case 'ko': return 'poe.kakaogames.com'
  }
}

export interface Config {
  configVersion: number
  leagueId?: string
  overlayKey: string
  overlayBackground: string
  overlayBackgroundClose: boolean
  restoreClipboard: boolean
  commands: Array<{
    text: string
    hotkey: string | null
    send: boolean
  }>
  gameConfig: string | null
  windowTitle: string
  accountName: string
  stashScroll: boolean
  language: 'en' | 'ru' | 'cmn-Hant' | 'ko'
  realm: 'pc-ggg' | 'pc-garena'
  useIntlSite: boolean
  widgets: widget.Widget[]
  fontSize: number
  showAttachNotification: boolean
  newYearTheme: boolean
}

export const defaultConfig = (): Config => ({
  configVersion: 18,
  overlayKey: 'Shift + Space',
  overlayBackground: 'rgba(129, 139, 149, 0.15)',
  overlayBackgroundClose: true,
  restoreClipboard: false,
  showAttachNotification: true,
  commands: [{
    text: '/hideout',
    hotkey: 'F5',
    send: true
  }, {
    text: '/exit',
    hotkey: 'F9',
    send: true
  }, {
    text: '@last ty',
    hotkey: null,
    send: true
  }, {
    text: '/invite @last',
    hotkey: null,
    send: true
  }, {
    text: '/tradewith @last',
    hotkey: null,
    send: true
  }, {
    text: '/hideout @last',
    hotkey: null,
    send: true
  }],
  gameConfig: null,
  windowTitle: 'Path of Exile',
  accountName: '',
  stashScroll: true,
  language: 'en',
  realm: 'pc-ggg',
  useIntlSite: false,
  fontSize: 16,
  newYearTheme: true,
  widgets: widgetRegistry.widgets.reduce<widget.Widget[]>((widgets, { widget }) => {
    const res: widget.Widget[] = []
    if (widget.instances === 'single') {
      res.push(widget.initInstance!())
    } else if (widget.instances === 'multi' && widget.defaultInstances != null) {
      res.push(...widget.defaultInstances())
    }
    for (const config of res) {
      config.wmId = widgets.length + 1
      widgets.push(config)
    }
    return widgets
  }, [])
})

function upgradeConfig (_config: Config): Config {
  /* eslint-disable @typescript-eslint/no-explicit-any */
  const config = _config as Omit<Config, 'widgets'> & { widgets: Array<Record<string, any>> }

  // Configs older than v16 need migrations of widgets that this build
  // no longer ships, so they start from defaults instead.
  if (!(config.configVersion >= 16) || !Array.isArray(config.widgets)) {
    return defaultConfig()
  }

  if (config.configVersion < 17) {
    for (const widget of config.widgets) {
      widget.wmFlags = widget.wmFlags.map((flag: string) =>
        (flag === 'skip-menu') ? 'menu::skip' : flag)
    }
    const settings = config.widgets.find(w => w.wmType === 'settings')
    if (settings) settings.wmTitle = '{icon=fa-cog}'

    config.configVersion = 17
  }

  if (config.configVersion < 18) {
    config.useIntlSite = (config.language === 'cmn-Hant' && config.realm === 'pc-ggg')

    config.configVersion = 18
  }

  // Drop widgets of features removed from this build (timer, item search,
  // image strip, delve grid).
  config.widgets = config.widgets.filter(w => widgetRegistry.getWidgetComponent(w.wmType) != null)
  // Restore any built-in widget that is missing.
  const known = new Set(config.widgets.map(w => w.wmType))
  for (const def of defaultConfig().widgets) {
    if (!known.has(def.wmType)) {
      config.widgets.push({
        ...def,
        wmId: Math.max(0, ...config.widgets.map(_ => _.wmId)) + 1
      })
    }
  }
  // make sure icon for settings comes first in the widget menu
  config.widgets.sort((a, b) => {
    if (a.wmType === 'settings') return -1
    if (b.wmType === 'settings') return 1
    return 0
  })

  const priceCheck = config.widgets.find(w => w.wmType === 'price-check') as widget.PriceCheckWidget
  if (priceCheck.merchantOnly === undefined) {
    priceCheck.merchantOnly = true
  }
  if (priceCheck.defaultCurrency === undefined) {
    priceCheck.defaultCurrency = null
  }
  if (config.newYearTheme === undefined) {
    config.newYearTheme = true
  }
  // Exile Lens: the timer's look, since 0.18
  const mapTimer = config.widgets.find(w => w.wmType === 'map-timer')
  if (mapTimer) upgradeLook(mapTimer)
  /* eslint-enable */

  return config as unknown as Config
}

function getConfigForHost (): HostConfig {
  const actions: ShortcutAction[] = []

  const config = AppConfig()
  const priceCheck = AppConfig('price-check') as widget.PriceCheckWidget
  if (priceCheck.hotkey) {
    actions.push({
      shortcut: `${priceCheck.hotkeyHold} + ${priceCheck.hotkey}`,
      action: { type: 'copy-item', target: 'price-check', focusOverlay: false },
      keepModKeys: true
    })
  }
  if (priceCheck.hotkeyLocked) {
    actions.push({
      shortcut: priceCheck.hotkeyLocked,
      action: { type: 'copy-item', target: 'price-check', focusOverlay: true }
    })
  }
  actions.push({
    shortcut: config.overlayKey,
    action: { type: 'toggle-overlay' },
    keepModKeys: true
  })
  const itemCheck = AppConfig<ItemCheckWidget>('item-check')!
  for (const [shortcut, target] of [
    [itemCheck.wikiKey, 'open-wiki'],
    [itemCheck.craftOfExileKey, 'open-craft-of-exile'],
    [itemCheck.poedbKey, 'open-poedb'],
    [itemCheck.stashSearchKey, 'search-similar']
  ] as const) {
    if (shortcut) {
      actions.push({ shortcut, action: { type: 'copy-item', target } })
    }
  }
  if (itemCheck.hotkey) {
    actions.push({
      shortcut: itemCheck.hotkey,
      action: { type: 'copy-item', target: 'item-check', focusOverlay: true }
    })
  }
  for (const command of config.commands) {
    if (command.hotkey) {
      actions.push({
        shortcut: command.hotkey,
        action: { type: 'paste-in-chat', text: command.text, send: command.send }
      })
    }
  }
  for (const widget of config.widgets) {
    if (widget.wmType !== 'stash-search') continue
    const { enableHotkeys, entries } = widget as StashSearchWidget
    for (const { hotkey, text } of enableHotkeys ? entries : []) {
      if (hotkey) {
        actions.push({ shortcut: hotkey, action: { type: 'stash-search', text } })
      }
    }
  }

  return {
    shortcuts: actions,
    restoreClipboard: config.restoreClipboard,
    gameConfig: config.gameConfig,
    stashScroll: config.stashScroll,
    overlayKey: config.overlayKey,
    windowTitle: config.windowTitle,
    language: config.language,
    mapTimer: AppConfig<MapTimerWidget>('map-timer')!.enabled
  }
}
