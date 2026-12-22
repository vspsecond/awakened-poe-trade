import fs from 'fs'
import path from 'path'
import { beforeAll, describe, expect, it } from 'vitest'
import { MAP_MODS, SEARCHES, translateMapMods, translateReadyMade } from '@/web/stash-search/ready-made'
import type { StashSearchWidget } from '@/web/stash-search/widget'
import { isOutdated } from '@/web/map-check/common'
import type { WidgetSpec } from '@/web/overlay/interfaces'
import WidgetItemCheck from '@/web/item-check/WidgetItemCheck.vue'
import WidgetStashSearch from '@/web/stash-search/WidgetStashSearch.vue'
import type { ItemCheckWidget } from '@/web/item-check/widget'
import { type Language, loadGame } from '@specs/datasets/helper'

const gameData = (language: string) => ['stats.ndjson', 'items.ndjson', 'client_strings.js']
  .map(file => fs.readFileSync(path.resolve(__dirname, '../../public/data', language, file), 'utf8'))
  .join('\n').toLowerCase()

const specOf = (component: unknown) => (component as { widget: WidgetSpec }).widget

describe.each<[Language, number]>([['en', 0], ['ru', 1]])('the ready-made texts, in %s', (language, column) => {
  beforeAll(() => loadGame(language))

  it('are words the game uses', () => {
    const data = gameData(language)
    for (const row of SEARCHES) {
      // "Rarity: Normal" and "Pack Size: +3" are put together by the game
      const word = row[column].replaceAll('"', '').split(': ')
      expect(data).toContain((word[1] === '+3' ? word[0] : word.at(-1)!).toLowerCase())
    }
  })

  it('follow the language in both widgets; own texts stay', () => {
    const widgets = specOf(WidgetStashSearch).defaultInstances!() as StashSearchWidget[]
    widgets[0].entries[0].text = 'my own'
    for (const widget of widgets) translateReadyMade(widget, language)
    expect(widgets.flatMap(w => w.entries.map(e => e.text)))
      .toEqual(['my own', ...SEARCHES.slice(1).map(row => row[column])])

    const { maps } = specOf(WidgetItemCheck).initInstance!() as ItemCheckWidget
    translateMapMods(maps, language)
    expect(maps.selectedStats.map(s => s.matcher)).toEqual(MAP_MODS.map(row => row[column]))
    expect(maps.selectedStats.filter(stat => isOutdated(1, stat))).toEqual([])
  })
})
