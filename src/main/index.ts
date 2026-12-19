// The main process: it creates the window and does the disk work (autosave,
// export, import) that the interface cannot do on its own.

import { app, BrowserWindow, dialog, ipcMain, Menu, shell } from 'electron'
import { promises as fs } from 'node:fs'
import { join } from 'node:path'
import { buildGameHtml, localeForGame, safeFileName } from '../shared/export-html'
import { buildCartridge } from '../shared/cartridge'
import { normalizeRecent, rememberRecent, type RecentProject } from '../shared/recent'
import type { GameTarget } from '../shared/api'
import { normalizeProject } from '../shared/doc'
import { normalizePrefs, type AppPrefs } from '../shared/prefs'
import { isLanguageCode, parseLocale, writeLocale } from '../shared/locales'
import { bankDownload, bankRead, bankRemove, bankStatus } from './bank'
import { t } from '../shared/i18n'
import type { FileResult, MenuAction, OpenResult, SystemInfo } from '../shared/api'

const APP_NAME = 'Lazy RPG Maker'

app.setName(APP_NAME)

let mainWindow: BrowserWindow | null = null
let writeCounter = 0
const writeQueues = new Map<string, Promise<void>>()

/** Where the automatic save lives. Not in the project: in the app folder. */
function autosavePath(): string {
  return join(app.getPath('userData'), 'draft.json')
}

/**
 * Where the languages a person made live.
 *
 * Not inside the program: that folder is read-only once the program is installed,
 * and a translation belongs to the person who wrote it. A file here shadows the one
 * that travels with the program of the same code, which is how a shipped language
 * can be corrected without touching the installation.
 */
function localesPath(): string {
  return join(app.getPath('userData'), 'locales')
}

function localePath(code: string): string {
  return join(localesPath(), `${code}.xml`)
}

/** Where the preferences of the editor live: beside the automatic save. */
function prefsPath(): string {
  return join(app.getPath('userData'), 'prefs.json')
}

/** What the editor should wear and speak, read before the window is made. */
async function readPrefs(): Promise<AppPrefs> {
  try {
    const raw = await fs.readFile(prefsPath(), 'utf8')
    return normalizePrefs(JSON.parse(raw))
  } catch {
    return normalizePrefs(null)
  }
}

/** The list of projects opened lately: a start window reads it. */
function recentPath(): string {
  return join(app.getPath('userData'), 'recent.json')
}

async function readRecent(): Promise<RecentProject[]> {
  try {
    return normalizeRecent(JSON.parse(await fs.readFile(recentPath(), 'utf8')))
  } catch {
    return []
  }
}

async function rememberProject(file: string): Promise<void> {
  try {
    let name = file
    try {
      const parsed = JSON.parse(await fs.readFile(file, 'utf8')) as { name?: string }
      if (typeof parsed.name === 'string' && parsed.name.trim()) name = parsed.name
    } catch {
      // The name of the file will do.
    }
    const list = await readRecent()
    await fs.writeFile(
      recentPath(),
      `${JSON.stringify(rememberRecent(list, { path: file, name, at: Date.now() }), null, 2)}\n`,
      'utf8'
    )
  } catch {
    // A shortcut that cannot be written is not worth a message.
  }
}

/** The bundled game engine, pasted into every exported HTML file. */
function runtimePath(): string {
  return join(__dirname, '../runtime/engine.js')
}

/** The same engine, wrapped for the cartridge a handheld loads. */
function cartridgePath(): string {
  return join(__dirname, '../runtime/cartridge.js')
}

function createWindow(): void {
  const win = new BrowserWindow({
    width: 1320,
    height: 860,
    minWidth: 1000,
    minHeight: 680,
    backgroundColor: '#0f1116',
    title: APP_NAME,
    show: false,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      // The AI page that writes dialogue with you is a page in a panel, not a
      // window of its own: it is a webview, and it needs to be allowed.
      webviewTag: true,
      // A game played in a window that sits behind another one keeps its clock:
      // without this the picture stops while the window is covered.
      backgroundThrottling: false
    }
  })
  mainWindow = win

  // Avoid the white flash on launch: show the window only when it is ready.
  // If the interface never says it is ready, show it anyway after a few seconds:
  // an empty window is better than an app that never appears.
  const fallback = setTimeout(() => {
    if (!win.isDestroyed()) win.show()
  }, 3000)

  win.once('ready-to-show', () => {
    clearTimeout(fallback)
    if (!win.isDestroyed()) win.show()
  })

  win.on('closed', () => {
    clearTimeout(fallback)
    if (mainWindow === win) mainWindow = null
  })

  // External links open in the browser, never inside the app (HTTPS only).
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\//i.test(url)) {
      void shell.openExternal(url)
    }
    return { action: 'deny' }
  })

  // A link clicked in the interface must not turn the workshop into somebody
  // else's page, and a picture dropped on the window must not replace it with the
  // picture — nor a folder with the list of the files inside it. The window lives
  // on its own page and nowhere else; https addresses go to the browser instead.
  win.webContents.on('will-navigate', (event, url) => {
    const devUrl = process.env['ELECTRON_RENDERER_URL']
    if (devUrl && url.startsWith(devUrl)) return
    if (/^file:/i.test(url) && new URL(url).pathname.endsWith('/index.html')) return
    if (/^about:/i.test(url)) return
    event.preventDefault()
    if (/^https:\/\//i.test(url)) void shell.openExternal(url)
  })

  // The panel that holds an AI page gets no bridge, no Node and no preload: it
  // is somebody else's page, and it stays that way. Only https gets in.
  win.webContents.on('will-attach-webview', (event, preferences, params) => {
    delete preferences.preload
    preferences.nodeIntegration = false
    preferences.contextIsolation = true
    preferences.sandbox = true
    if (!/^https:\/\//i.test(params.src)) event.preventDefault()
  })

  const devUrl = process.env['ELECTRON_RENDERER_URL']
  if (devUrl) {
    void win.loadURL(devUrl)
  } else {
    void win.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

/** Sends a command to the interface (for example "undo"). */
function sendAction(action: MenuAction): void {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('menu:action', action)
  }
}

function createMenu(): void {
  const menu = Menu.buildFromTemplate([
    {
      label: t('File'),
      submenu: [
        {
          label: t('New project'),
          accelerator: 'CmdOrCtrl+N',
          click: () => sendAction('new-project')
        },
        {
          label: t('Open the lazy village'),
          click: () => sendAction('example-village')
        },
        { type: 'separator' },
        { label: t('Import project…'), click: () => sendAction('import-project') },
        { label: t('Export project…'), click: () => sendAction('export-project') },
        { type: 'separator' },
        {
          label: t('Export game…'),
          accelerator: 'CmdOrCtrl+E',
          click: () => sendAction('export-game')
        },
        { type: 'separator' },
        { role: 'quit', label: t('Quit') }
      ]
    },
    {
      label: t('Edit'),
      submenu: [
        { label: t('Undo'), accelerator: 'CmdOrCtrl+Z', click: () => sendAction('undo') },
        { label: t('Redo'), accelerator: 'CmdOrCtrl+Shift+Z', click: () => sendAction('redo') }
      ]
    },
    {
      label: t('Play'),
      submenu: [{ label: t('Play now'), accelerator: 'F5', click: () => sendAction('play') }]
    },
    {
      label: t('Help'),
      submenu: [{ label: t('About'), click: () => sendAction('about') }]
    }
  ])
  Menu.setApplicationMenu(menu)
}

/**
 * Writes a file atomically and serializes writes per destination path, so two
 * overlapping autosaves (e.g. timer + window blur on Windows) never collide on
 * the same temporary file.
 */
async function writeFileSafely(path: string, content: string | Uint8Array): Promise<void> {
  const previous = writeQueues.get(path) ?? Promise.resolve()
  const next = previous
    .catch(() => undefined)
    .then(async () => {
      const temporary = `${path}.${process.pid}.${++writeCounter}.tmp`
      try {
        await fs.writeFile(temporary, content)
        await fs.rename(temporary, path)
      } catch (error) {
        await fs.rm(temporary, { force: true }).catch(() => undefined)
        throw error
      }
    })
  writeQueues.set(path, next)
  try {
    await next
  } finally {
    if (writeQueues.get(path) === next) writeQueues.delete(path)
  }
}

async function exportGame(
  target: GameTarget,
  projectJson: string,
  name: string
): Promise<FileResult> {
  const cartridge = target === 'cartridge'
  let runtime: string
  try {
    runtime = await fs.readFile(cartridge ? cartridgePath() : runtimePath(), 'utf8')
  } catch {
    return {
      path: null,
      message: t('The game engine is missing: run "npm run build" once and try again.')
    }
  }

  let project: unknown
  try {
    project = JSON.parse(projectJson)
  } catch {
    return { path: null, message: t('The project could not be read.') }
  }

  const suffix = cartridge ? '.jsgame' : target === 'mobile' ? '-phone.html' : '.html'
  const chosen = await dialog.showSaveDialog({
    title: t('Where should the game go?'),
    defaultPath: join(app.getPath('documents'), `${safeFileName(name)}${suffix}`),
    filters: cartridge
      ? [{ name: t('Cartridge for RetroArch'), extensions: ['jsgame', 'zip'] }]
      : [{ name: t('Web page'), extensions: ['html'] }]
  })
  if (chosen.canceled || !chosen.filePath) return { path: null, message: null }

  try {
    // The game speaks the language the project names, or the one the workshop
    // is set to when the project names none: the choice travels with the game.
    const normalized = normalizeProject(project)
    const locale = localeForGame(normalized, (await readPrefs()).language)
    if (cartridge) {
      const packed = buildCartridge(normalized, runtime, { locale })
      await fs.writeFile(chosen.filePath, packed.archive)
      return {
        path: chosen.filePath,
        message: t('Cartridge saved: add it to the games folder of your frontend.')
      }
    }
    const html = buildGameHtml(normalized, runtime, { mobile: target === 'mobile', locale })
    await writeFileSafely(chosen.filePath, html)
    return {
      path: chosen.filePath,
      message:
        target === 'mobile'
          ? t('Game saved: open it in the browser of the phone and keep it.')
          : t('Game saved: double click it to play.')
    }
  } catch (error) {
    return { path: null, message: t('Could not save the game: {reason}', { reason: String(error) }) }
  }
}

async function exportProject(projectJson: string, name: string): Promise<FileResult> {
  const chosen = await dialog.showSaveDialog({
    title: t('Where should the project go?'),
    defaultPath: join(app.getPath('documents'), `${safeFileName(name)}.lazyrpg`),
    filters: [{ name: t('Lazy RPG Maker project'), extensions: ['lazyrpg', 'json'] }]
  })
  if (chosen.canceled || !chosen.filePath) return { path: null, message: null }
  try {
    await writeFileSafely(chosen.filePath, projectJson)
    return { path: chosen.filePath, message: t('Project saved.') }
  } catch (error) {
    return { path: null, message: t('Could not save: {reason}', { reason: String(error) }) }
  }
}

async function importProject(): Promise<OpenResult> {
  const chosen = await dialog.showOpenDialog({
    title: t('Open a project'),
    properties: ['openFile'],
    filters: [{ name: t('Lazy RPG Maker project'), extensions: ['lazyrpg', 'json'] }]
  })
  const file = chosen.filePaths[0]
  if (chosen.canceled || !file) return { path: null, content: null, message: null }
  try {
    const content = await fs.readFile(file, 'utf8')
    await rememberProject(file)
    return { path: file, content, message: null }
  } catch (error) {
    return {
      path: null,
      content: null,
      message: t('Could not read the file: {reason}', { reason: String(error) })
    }
  }
}

function registerHandlers(): void {
  ipcMain.handle('autosave:read', async () => {
    try {
      return await fs.readFile(autosavePath(), 'utf8')
    } catch {
      return null
    }
  })

  ipcMain.handle('autosave:write', async (_event, content: string) => {
    await writeFileSafely(autosavePath(), String(content))
  })

  ipcMain.handle(
    'game:export',
    async (_event, target: GameTarget, projectJson: string, name: string) =>
      exportGame(target, projectJson, name)
  )

  ipcMain.handle('project:export', async (_event, projectJson: string, name: string) =>
    exportProject(projectJson, name)
  )

  ipcMain.handle('project:import', async () => importProject())

  ipcMain.handle('project:recent', async () => readRecent())

  ipcMain.handle('project:recent:open', async (_event, file: string) => {
    // Only a file the start window is showing: the interface asks to open one of
    // its own rows, and this is the whole of what that means.
    const list = await readRecent()
    if (!list.some((entry) => entry.path === file)) {
      return { path: null, content: null, message: t('That project is not on the list.') }
    }
    try {
      return { path: file, content: await fs.readFile(file, 'utf8'), message: null }
    } catch {
      return {
        path: null,
        content: null,
        message: t('That project has moved or gone: open it by hand.')
      }
    }
  })

  ipcMain.handle('system:info', (): SystemInfo => ({
    version: app.getVersion(),
    electron: process.versions.electron,
    chrome: process.versions.chrome,
    node: process.versions.node,
    platform: process.platform,
    arch: process.arch
  }))

  // The page where the texts of a language are written, in a window of its own:
  // it is a page of the program, but not the program, and it closes alone.
  ipcMain.handle('i18n:open', async (_event, code: string) => {
    const clean = String(code)
    if (!isLanguageCode(clean)) return
    const page = new BrowserWindow({
      width: 980,
      height: 860,
      minWidth: 640,
      backgroundColor: '#0f1116',
      title: `${APP_NAME} — ${clean}`,
      autoHideMenuBar: true,
      webPreferences: {
        preload: join(__dirname, '../preload/index.js'),
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false
      }
    })
    const query = { code: clean }
    if (process.env.ELECTRON_RENDERER_URL) {
      void page.loadURL(`${process.env.ELECTRON_RENDERER_URL}/translate.html?code=${clean}`)
    } else {
      void page.loadFile(join(__dirname, '../renderer/translate.html'), { query })
    }
  })

  ipcMain.handle('i18n:read', async (_event, code: string) => {
    if (!isLanguageCode(String(code))) return null
    try {
      return await fs.readFile(localePath(String(code)), 'utf8')
    } catch {
      return null
    }
  })

  ipcMain.handle('i18n:write', async (_event, code: string, xml: string): Promise<FileResult> => {
    const clean = String(code)
    if (!isLanguageCode(clean)) return { path: null, message: t('That is not a language code.') }
    // What is written is read back before it is written: a file the program cannot
    // open again is worse than a file that refused to be saved.
    const file = parseLocale(String(xml))
    if (file.code !== clean) return { path: null, message: t('The file names another language.') }
    await fs.mkdir(localesPath(), { recursive: true })
    await writeFileSafely(localePath(clean), writeLocale(file))
    return { path: localePath(clean), message: null }
  })

  ipcMain.handle('i18n:list', async () => {
    try {
      const names = await fs.readdir(localesPath())
      const found: Array<{ code: string; name: string }> = []
      for (const name of names) {
        if (!name.endsWith('.xml')) continue
        const code = name.slice(0, -4)
        if (!isLanguageCode(code)) continue
        const file = parseLocale(await fs.readFile(join(localesPath(), name), 'utf8'))
        found.push({ code, name: file.name || code })
      }
      return found
    } catch {
      return []
    }
  })

  ipcMain.handle('prefs:read', async () => {
    try {
      return await fs.readFile(prefsPath(), 'utf8')
    } catch {
      return null
    }
  })

  ipcMain.handle('prefs:write', async (_event, json: string) => {
    let parsed: unknown = null
    try {
      parsed = JSON.parse(String(json))
    } catch {
      parsed = null
    }
    const prefs = normalizePrefs(parsed)
    await writeFileSafely(prefsPath(), JSON.stringify(prefs, null, 2))
    createMenu()
  })

  // The sampled bank of this computer. Everything stays on the machine: the
  // instruments are downloaded once from the page of their authors, and read
  // from the disk afterwards.
  ipcMain.handle('bank:status', () => bankStatus())
  ipcMain.handle('bank:download', async () => {
    await bankDownload((progress) => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('bank:progress', progress)
      }
    })
    return bankStatus()
  })
  ipcMain.handle('bank:read', (_event, instrument: string) => bankRead(String(instrument)))
  ipcMain.handle('bank:remove', async () => {
    await bankRemove()
    return bankStatus()
  })

  ipcMain.handle('system:showFile', async (_event, path: string) => {
    if (typeof path === 'string' && path.length > 0) {
      shell.showItemInFolder(path)
    }
  })

  ipcMain.handle('system:openLink', async (_event, url: string) => {
    if (typeof url === 'string' && /^https:\/\//i.test(url)) {
      await shell.openExternal(url)
    }
  })
}

app.whenReady().then(async () => {
  await readPrefs()
  registerHandlers()
  createMenu()
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})