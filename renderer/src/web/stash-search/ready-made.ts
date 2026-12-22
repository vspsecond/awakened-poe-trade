import type { StashSearchWidget } from './widget'
import type { MapCheckConfig } from '../map-check/common'

// Exile Lens: the ready-made searches and map modifiers are words of the game,
// so they follow its language. [English, Russian]
export const SEARCHES = [
  ['"Pack Size: +3"', '"Размер групп монстров: +3"'],
  ['"cannot be Leeched"', '"нельзя похищать"'],
  ['"cannot Regenerate"', '"не могут регенерировать"'],
  ['"less Recovery Rate"', '"Скорость восстановления здоровья"'],
  ['Currency', 'Валюта'],
  ['"Divination Card"', '"Гадальная карта"'],
  ['Fossil', 'ископаемое'],
  ['"Rarity: Normal"', '"Редкость: Обычный"']
]

export const MAP_MODS = [
  ['Players have #% to all maximum Resistances', '#% к максимуму всех сопротивлений игроков'],
  ['Monsters cannot be Leeched from', 'У монстров нельзя похищать ресурсы'],
  ['Area contains two Unique Bosses', 'В области можно встретить двух уникальных боссов']
]

const TITLES = [
  ['Map rolling', 'Свойства карт'],
  ['Dump sorting', 'Разбор вкладки']
]

function translate (text: string, rows: string[][], language: string): string {
  const row = rows.find(row => row.includes(text))
  return row?.[(language === 'ru') ? 1 : 0] ?? text
}

export function translateReadyMade (widget: StashSearchWidget, language: string) {
  widget.wmTitle = translate(widget.wmTitle, TITLES, language)
  for (const entry of widget.entries) {
    entry.text = translate(entry.text, SEARCHES, language)
  }
}

export function translateMapMods (maps: MapCheckConfig, language: string) {
  for (const stat of maps.selectedStats) {
    const matcher = translate(stat.matcher, MAP_MODS, language)
    // the player may have marked the other wording too
    if (!maps.selectedStats.some(other => other.matcher === matcher)) {
      stat.matcher = matcher
    }
  }
}
