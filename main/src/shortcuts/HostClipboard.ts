import { clipboard, Clipboard } from 'electron'
import type { Logger } from '../RemoteLogger'

const POLL_DELAY = 48
const POLL_LIMIT = 500

// PoE must read clipboard within this timeframe,
// after that we restore clipboard.
// If game lagged for some reason, it will read
// wrong content (= restored clipboard, potentially containing password).
const RESTORE_AFTER = 120

// Electron's clipboard API is asynchronous (readText/writeText return
// promises), so every step that the game depends on is awaited in order.
export class HostClipboard {
  private pollPromise?: Promise<string>
  private elapsed = 0
  private shouldRestore = false

  private isRestored = true

  get isPolling () { return this.pollPromise != null }

  constructor (
    private logger: Logger
  ) {}

  updateOptions (restoreClipboard: boolean) {
    this.shouldRestore = restoreClipboard
  }

  // `pressCopyKeys` is called once the clipboard is prepared, so the game
  // never copies the item before we clear the old item text.
  async readItemText (pressCopyKeys: () => void): Promise<string> {
    this.elapsed = 0
    if (this.pollPromise) {
      pressCopyKeys()
      return await this.pollPromise
    }

    let resolvePoll!: (text: string) => void
    let rejectPoll!: (err: Error) => void
    this.pollPromise = new Promise((resolve, reject) => {
      resolvePoll = resolve
      rejectPoll = reject
    })
    const pollPromise = this.pollPromise

    let textBefore = ''
    try {
      textBefore = await clipboard.readText()
      if (isPoeItem(textBefore)) {
        textBefore = ''
        if (process.platform !== 'linux') {
          await clipboard.writeText('')
        } else {
          // workaround KDE's "Prevent empty clipboard" feature
          // see https://github.com/SnosMe/awakened-poe-trade/issues/1790#issuecomment-4062830614
          await clipboard.writeText(`__APT_FORCE_EMPTY_${Date.now()}`)
        }
      } else if (process.platform === 'linux') {
        // workaround bug in Proton 10+ https://github.com/SnosMe/awakened-poe-trade/issues/1846
        await clipboard.writeText(`__APT_FORCE_EMPTY_${Date.now()}`)
      }
    } catch (err) {
      this.pollPromise = undefined
      rejectPoll(err as Error)
      return await pollPromise
    }

    pressCopyKeys()

    const poll = async () => {
      const textAfter = await clipboard.readText()

      if (isPoeItem(textAfter)) {
        if (this.shouldRestore) {
          await clipboard.writeText(textBefore)
        }
        this.pollPromise = undefined
        resolvePoll(textAfter)
      } else {
        this.elapsed += POLL_DELAY
        if (this.elapsed < POLL_LIMIT) {
          setTimeout(() => { void poll() }, POLL_DELAY)
        } else {
          if (this.shouldRestore) {
            await clipboard.writeText(textBefore)
          }
          this.pollPromise = undefined
          this.logger.write('warn [ClipboardPoller] No item text found.')
          rejectPoll(new Error('Reading clipboard timed out'))
        }
      }
    }
    setTimeout(() => { void poll() }, POLL_DELAY)

    return await pollPromise
  }

  // when `shouldRestore` is false, this function continues
  // to work as a throttler for callback
  async restoreShortly (cb: (clipboard: Clipboard) => Promise<void>) {
    // Not only do we not overwrite the clipboard, but we don't exec callback.
    // This throttling helps against disconnects from "Too many actions".
    if (!this.isRestored) {
      return
    }

    this.isRestored = false
    try {
      const saved = await clipboard.readText()
      await cb(clipboard)
      setTimeout(() => {
        if (this.shouldRestore) {
          void clipboard.writeText(saved)
        }
        this.isRestored = true
      }, RESTORE_AFTER)
    } catch {
      this.isRestored = true
    }
  }
}

function isPoeItem (text: string) {
  return LANGUAGE_DETECTOR.find(({ firstLine }) => text.startsWith(firstLine))
}

const LANGUAGE_DETECTOR = [{
  lang: 'en',
  firstLine: 'Item Class: '
}, {
  lang: 'ru',
  firstLine: 'Класс предмета: '
}, {
  lang: 'fr',
  firstLine: 'Classe d\'objet: '
}, {
  lang: 'de',
  firstLine: 'Gegenstandsklasse: '
}, {
  lang: 'pt',
  firstLine: 'Classe do Item: '
}, {
  lang: 'es',
  firstLine: 'Clase de objeto: '
}, {
  lang: 'th',
  firstLine: 'ชนิดไอเทม: '
}, {
  lang: 'ko',
  firstLine: '아이템 종류: '
}, {
  lang: 'cmn-Hant',
  firstLine: '物品種類: '
}, {
  lang: 'cmn-Hans',
  firstLine: '物品类别: '
}]
