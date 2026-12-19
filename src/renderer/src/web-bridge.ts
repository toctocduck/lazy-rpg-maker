// The bridge for a plain web page: the same LazyApi the preload script exposes
// in Electron, implemented with what a browser (or the Android WebView) has.
// In Electron the preload runs first and window.lazy is already there, so this
// file does nothing; on the web it installs the bridge before the app starts.

import type {
  BankProgress,
  BankStatus,
  FileResult,
  GameTarget,
  LazyApi,
  MenuApi,
  OpenResult,
  SystemInfo
} from '../../shared/api'
import { BANK_BASE_URL, SAMPLED_INSTRUMENTS } from '../../shared/banks'
import { normalizeProject } from '../../shared/doc'
import { buildGameHtml, localeForGame, safeFileName } from '../../shared/export-html'
import { buildCartridge } from '../../shared/cartridge'
import { normalizePrefs } from '../../shared/prefs'
import { t } from '../../shared/i18n'
import { isElectron, isNativeApp, platformName } from './runtime'

declare const __APP_VERSION__: string | undefined

const AUTOSAVE_KEY = 'lazyrpg.autosave'
const PREFS_KEY = 'lazyrpg.prefs'
// One key per language a person made, so the list is the keys of this browser.
const LOCALE_KEY = 'lazyrpg.locale.'
const DB_NAME = 'lazy-rpg-maker'
const DB_STORE = 'bank'

function storageGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

function storageSet(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value)
  } catch {
    /* storage full or blocked: the session still works, saves do not persist */
  }
}

// ---------------------------------------------------------------- bank (IndexedDB)
//
// The sampled bank is a few megabytes per instrument: localStorage would not
// hold it, IndexedDB does, and it survives the app being closed.

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1)
    request.onupgradeneeded = () => {
      request.result.createObjectStore(DB_STORE)
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function idbPut(key: string, value: string): Promise<void> {
  const db = await openDb()
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(DB_STORE, 'readwrite')
      tx.objectStore(DB_STORE).put(value, key)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  } finally {
    db.close()
  }
}

async function idbGet(key: string): Promise<string | null> {
  const db = await openDb()
  try {
    return await new Promise<string | null>((resolve, reject) => {
      const tx = db.transaction(DB_STORE, 'readonly')
      const request = tx.objectStore(DB_STORE).get(key)
      request.onsuccess = () => resolve((request.result as string | undefined) ?? null)
      request.onerror = () => reject(request.error)
    })
  } finally {
    db.close()
  }
}

async function idbEntries(): Promise<Array<[string, string]>> {
  const db = await openDb()
  try {
    return await new Promise<Array<[string, string]>>((resolve, reject) => {
      const tx = db.transaction(DB_STORE, 'readonly')
      const request = tx.objectStore(DB_STORE).getAllKeys()
      const values = tx.objectStore(DB_STORE).getAll()
      tx.oncomplete = () => {
        const keys = (request.result as string[]) ?? []
        const all = (values.result as string[]) ?? []
        resolve(keys.map((key, index) => [key, all[index] ?? '']))
      }
      tx.onerror = () => reject(tx.error)
    })
  } finally {
    db.close()
  }
}

async function idbClear(): Promise<void> {
  const db = await openDb()
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(DB_STORE, 'readwrite')
      tx.objectStore(DB_STORE).clear()
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  } finally {
    db.close()
  }
}

let bankBusy = false
const bankListeners = new Set<(progress: BankProgress) => void>()

function bankSend(progress: BankProgress): void {
  for (const listener of bankListeners) listener(progress)
}

async function bankStatusWeb(): Promise<BankStatus> {
  try {
    const entries = await idbEntries()
    const wanted = new Set(SAMPLED_INSTRUMENTS)
    let files = 0
    let bytes = 0
    for (const [key, value] of entries) {
      if (wanted.has(key) && value.length > 0) {
        files++
        bytes += value.length
      }
    }
    return { files, bytes, cached: files === SAMPLED_INSTRUMENTS.length, busy: bankBusy }
  } catch {
    return { files: 0, bytes: 0, cached: false, busy: bankBusy }
  }
}

async function bankDownloadWeb(): Promise<BankStatus> {
  if (bankBusy) return bankStatusWeb()
  bankBusy = true
  try {
    let index = 0
    for (const name of SAMPLED_INSTRUMENTS) {
      index++
      const existing = await idbGet(name)
      if (existing && existing.length > 0) {
        bankSend({ status: 'file', name, loaded: index, total: SAMPLED_INSTRUMENTS.length })
        continue
      }
      const response = await fetch(`${BANK_BASE_URL}/${name}-ogg.js`)
      if (!response.ok) throw new Error(`${name}: ${response.status}`)
      await idbPut(name, await response.text())
      bankSend({ status: 'file', name, loaded: index, total: SAMPLED_INSTRUMENTS.length })
    }
    bankSend({ status: 'done' })
  } catch (error) {
    bankSend({ status: 'error', message: error instanceof Error ? error.message : String(error) })
    throw error
  } finally {
    bankBusy = false
  }
  return bankStatusWeb()
}

async function bankReadWeb(instrument: string): Promise<string | null> {
  if (!SAMPLED_INSTRUMENTS.includes(instrument)) return null
  try {
    return await idbGet(instrument)
  } catch {
    return null
  }
}

// ---------------------------------------------------------------- files

/**
 * Hands a file to the user. In a browser it is a download; inside the Android
 * app there is no download folder to aim at, so the file is written to the
 * cache and the system share sheet lets the user keep it wherever they want.
 */
/** Base64, because a binary file crosses into the Android app that way. */
function toBase64(bytes: Uint8Array): string {
  let binary = ''
  const chunk = 0x8000
  for (let index = 0; index < bytes.length; index += chunk) {
    binary += String.fromCharCode(...bytes.subarray(index, index + chunk))
  }
  return btoa(binary)
}

async function handOverFile(
  fileName: string,
  content: string | Uint8Array,
  mime: string,
  message: string
): Promise<FileResult> {
  if (isNativeApp()) {
    try {
      const { Filesystem, Directory } = await import('@capacitor/filesystem')
      const { Share } = await import('@capacitor/share')
      const written = await Filesystem.writeFile({
        path: fileName,
        data: typeof content === 'string' ? content : toBase64(content),
        directory: Directory.Cache,
        recursive: true
      })
      await Share.share({ title: fileName, url: written.uri, dialogTitle: fileName })
      return { path: written.uri, message }
    } catch (error) {
      const reason = String(error)
      // The user closing the share sheet is not a failure worth a toast.
      if (/cancel/i.test(reason)) return { path: null, message: null }
      return { path: null, message: t('Could not save: {reason}', { reason }) }
    }
  }
  const blob = new Blob([typeof content === 'string' ? content : new Uint8Array(content)], {
    type: mime
  })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = fileName
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
  return { path: fileName, message }
}

/** The name a language gives itself, read out of the header of its file. */
function nameInLocale(xml: string): string {
  const head = xml.match(/<locale\b[^>]*>/)
  return head?.[0].match(/\sname\s*=\s*"([^"]*)"/)?.[1] ?? ""
}

/** The bundled game engine, next to the page, copied there by the web build. */
async function runtimeText(file: string): Promise<string> {
  const response = await fetch(file)
  if (!response.ok) throw new Error(`${file}: ${response.status}`)
  return response.text()
}

async function exportGameWeb(
  target: GameTarget,
  projectJson: string,
  name: string
): Promise<FileResult> {
  const cartridge = target === 'cartridge'
  let runtime: string
  try {
    runtime = await runtimeText(cartridge ? 'cartridge.js' : 'engine.js')
  } catch {
    return {
      path: null,
      message: t('The game engine is missing: run "npm run build" once and try again.')
    }
  }
  try {
    const project = normalizeProject(JSON.parse(projectJson))
    // The game speaks the language the project names, or the one the workshop
    // is set to when the project names none: the choice travels with the game.
    let preference = ''
    try {
      const raw = storageGet(PREFS_KEY)
      preference = normalizePrefs(raw ? JSON.parse(raw) : null).language
    } catch {
      preference = ''
    }
    const locale = localeForGame(project, preference)
    if (cartridge) {
      const packed = buildCartridge(project, runtime, { locale })
      return await handOverFile(
        packed.fileName,
        packed.archive,
        'application/zip',
        t('Cartridge saved: add it to the games folder of your frontend.')
      )
    }
    const mobile = target === 'mobile'
    const html = buildGameHtml(project, runtime, { mobile, locale })
    return await handOverFile(
      `${safeFileName(name)}${mobile ? '-phone' : ''}.html`,
      html,
      'text/html',
      mobile
        ? t('Game saved: open it in the browser of the phone and keep it.')
        : t('Game saved: double click it to play.')
    )
  } catch (error) {
    return { path: null, message: t('Could not save the game: {reason}', { reason: String(error) }) }
  }
}

async function exportJsonWeb(projectJson: string, name: string): Promise<FileResult> {
  return handOverFile(`${safeFileName(name)}.lazyrpg`, projectJson, 'application/json', t('Project saved.'))
}

/** Opens the system file picker; the cancel event covers the user backing out. */
function pickFile(accept: string): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = accept
    input.addEventListener('change', () => resolve(input.files?.[0] ?? null))
    input.addEventListener('cancel', () => resolve(null))
    input.click()
  })
}

async function importJsonWeb(): Promise<OpenResult> {
  const file = await pickFile('.json,.lazyrpg,application/json')
  if (!file) return { path: null, content: null, message: null }
  try {
    return { path: file.name, content: await file.text(), message: null }
  } catch (error) {
    return {
      path: null,
      content: null,
      message: t('Could not read the file: {reason}', { reason: String(error) })
    }
  }
}

// ---------------------------------------------------------------- system

async function infoWeb(): Promise<SystemInfo> {
  return {
    version: typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : 'web',
    electron: isElectron ? 'yes' : '—',
    chrome: typeof navigator !== 'undefined' ? navigator.userAgent : '—',
    node: '—',
    platform: platformName(),
    arch: ''
  }
}

async function openLinkWeb(url: string): Promise<void> {
  if (!/^https:\/\//i.test(url)) return
  if (isNativeApp()) {
    const { Browser } = await import('@capacitor/browser')
    await Browser.open({ url })
  } else {
    window.open(url, '_blank', 'noopener,noreferrer')
  }
}

// ---------------------------------------------------------------- install

function installWebBridge(): void {
  if (typeof window === 'undefined' || window.lazy) return

  const api: LazyApi = {
    autosave: {
      read: () => Promise.resolve(storageGet(AUTOSAVE_KEY)),
      write: (content: string) => {
        storageSet(AUTOSAVE_KEY, content)
        return Promise.resolve()
      }
    },
    game: {
      exportGame: (target: GameTarget, projectJson: string, name: string) =>
        exportGameWeb(target, projectJson, name)
    },
    project: {
      exportJson: (projectJson: string, name: string) => exportJsonWeb(projectJson, name),
      importJson: () => importJsonWeb(),
      // A browser has no folder to keep a list of files in, so there are no
      // recent projects here: the project lives in this browser only.
      recent: () => Promise.resolve([]),
      openRecent: () => Promise.resolve({ path: null, content: null, message: null })
    },
    i18n: {
      // The page of one language, in another tab of the same page: a browser has
      // no windows of its own to open, and a tab is the honest equal of one.
      open: (code: string) => {
        const clean = code
        window.open(`translate.html?code=${encodeURIComponent(clean)}`, '_blank')
        return Promise.resolve()
      },
      read: (code: string) => Promise.resolve(storageGet(LOCALE_KEY + code)),
      // A page cannot write into a folder, so it keeps the file in this browser and
      // hands a copy over: the same file a translator could have typed by hand.
      write: async (code: string, xml: string): Promise<FileResult> => {
        storageSet(LOCALE_KEY + code, xml)
        return handOverFile(`lazy-rpg-maker-${code}.xml`, xml, 'application/xml', t('Translation saved.'))
      },
      list: () =>
        Promise.resolve(
          Object.keys(window.localStorage)
            .filter((key) => key.startsWith(LOCALE_KEY))
            .map((key) => key.slice(LOCALE_KEY.length))
            .map((code) => ({ code, name: nameInLocale(storageGet(LOCALE_KEY + code) || '') || code }))
        )
    },
    prefs: {
      read: () => Promise.resolve(storageGet(PREFS_KEY)),
      write: (json: string) => {
        storageSet(PREFS_KEY, json)
        return Promise.resolve()
      }
    },
    bank: {
      status: () => bankStatusWeb(),
      download: () => bankDownloadWeb(),
      read: (instrument: string) => bankReadWeb(instrument),
      remove: async () => {
        await idbClear()
        return bankStatusWeb()
      },
      listen: (callback: (progress: BankProgress) => void) => {
        bankListeners.add(callback)
        return () => {
          bankListeners.delete(callback)
        }
      }
    },
    system: {
      info: () => infoWeb(),
      showFile: () => Promise.resolve(),
      openLink: (url: string) => openLinkWeb(url),
      platform: platformName()
    }
  }

  // A web page has no application menu: the actions live in the page's own
  // menu button, so the listener is a polite no-op here.
  const menu: MenuApi = {
    listen: () => () => undefined
  }

  window.lazy = api
  window.lazyMenu = menu
}

installWebBridge()
