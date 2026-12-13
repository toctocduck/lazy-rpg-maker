// The main process: it creates the window and does the disk work (autosave,
// export, import) that the interface cannot do on its own.

import { app, BrowserWindow, dialog, ipcMain, Menu, shell } from 'electron'
import { promises as fs } from 'node:fs'
import { join } from 'node:path'
import { buildGameHtml, safeFileName } from '../shared/export-html'
import { normalizeProject } from '../shared/doc'
import { normalizePrefs, prefsLanguage, type AppPrefs } from '../shared/prefs'
import { bankDownload, bankRead, bankRemove, bankStatus } from './bank'
import { kokoroLoad, kokoroQuiet, kokoroRemove, kokoroSay, kokoroStatus, kokoroUnload } from './kokoro'
import { setLanguage, t } from '../shared/i18n'
import type { FileResult, MenuAction, OpenResult, SystemInfo, VoiceRequest } from '../shared/api'

const APP_NAME = 'Lazy RPG Maker'

app.setName(APP_NAME)

// The voices of the system. Chromium keeps speech synthesis switched off on
// Linux unless it is told that a speech dispatcher is there, and both the helper
// and the game speak through it: without this line the list of voices is empty
// and nothing is ever read aloud.
app.commandLine.appendSwitch('enable-speech-dispatcher')

let mainWindow: BrowserWindow | null = null

/** Where the automatic save lives. Not in the project: in the app folder. */
function autosavePath(): string {
  return join(app.getPath('userData'), 'draft.json')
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

/** The bundled game engine, pasted into every exported HTML file. */
function runtimePath(): string {
  return join(__dirname, '../runtime/gioco.js')
}

function createWindow(): void {
  mainWindow = new BrowserWindow({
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
      // The helper that writes dialogue with you is a page in a panel, not a
      // window of its own: it is a webview, and it needs to be allowed.
      webviewTag: true
    }
  })

  // Avoid the white flash on launch: show the window only when it is ready.
  // If the interface never says it is ready, show it anyway after a few seconds:
  // an empty window is better than an app that never appears.
  const fallback = setTimeout(() => mainWindow?.show(), 3000)
  mainWindow.once('ready-to-show', () => {
    clearTimeout(fallback)
    mainWindow?.show()
  })

  // External links open in the browser, never inside the app.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    void shell.openExternal(url)
    return { action: 'deny' }
  })

  // The panel that holds an AI page gets no bridge, no Node and no preload: it
  // is somebody else's page, and it stays that way. Only https gets in.
  mainWindow.webContents.on('will-attach-webview', (event, preferences, params) => {
    delete preferences.preload
    preferences.nodeIntegration = false
    preferences.contextIsolation = true
    preferences.sandbox = true
    if (!/^https:\/\//.test(params.src)) event.preventDefault()
  })

  const devUrl = process.env['ELECTRON_RENDERER_URL']
  if (devUrl) {
    void mainWindow.loadURL(devUrl)
  } else {
    void mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

/** Sends a command to the interface (for example "undo"). */
function sendAction(action: MenuAction): void {
  mainWindow?.webContents.send('menu:action', action)
}

function createMenu(): void {
  const menu = Menu.buildFromTemplate([
    {
      label: t('File'),
      submenu: [
        {
          label: t('New project…'),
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

/** Writes a file so that a crash in the middle cannot leave a half file behind. */
async function writeFileSafely(path: string, content: string | Uint8Array): Promise<void> {
  const temporary = `${path}.tmp`
  await fs.writeFile(temporary, content)
  await fs.rename(temporary, path)
}

async function exportGame(projectJson: string, name: string): Promise<FileResult> {
  let runtime: string
  try {
    runtime = await fs.readFile(runtimePath(), 'utf8')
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

  const chosen = await dialog.showSaveDialog({
    title: t('Where should the game go?'),
    defaultPath: join(app.getPath('documents'), `${safeFileName(name)}.html`),
    filters: [{ name: t('Web page'), extensions: ['html'] }]
  })
  if (chosen.canceled || !chosen.filePath) return { path: null, message: null }

  try {
    const html = buildGameHtml(normalizeProject(project), runtime)
    await writeFileSafely(chosen.filePath, html)
    return { path: chosen.filePath, message: t('Game saved: double click it to play.') }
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
    await writeFileSafely(autosavePath(), content)
  })

  ipcMain.handle('game:export', async (_event, projectJson: string, name: string) =>
    exportGame(projectJson, name)
  )

  ipcMain.handle('project:export', async (_event, projectJson: string, name: string) =>
    exportProject(projectJson, name)
  )

  ipcMain.handle('project:import', async () => importProject())

  ipcMain.handle('system:language', () => app.getLocale())

  ipcMain.handle('system:info', (): SystemInfo => ({
    version: app.getVersion(),
    electron: process.versions.electron,
    chrome: process.versions.chrome,
    node: process.versions.node,
    platform: process.platform,
    arch: process.arch
  }))

  ipcMain.handle('prefs:read', async () => {
    try {
      return await fs.readFile(prefsPath(), 'utf8')
    } catch {
      return null
    }
  })

  ipcMain.handle('prefs:write', async (_event, json: string) => {
    const prefs = normalizePrefs(JSON.parse(String(json)))
    await fs.writeFile(prefsPath(), JSON.stringify(prefs, null, 2), 'utf8')
    // The application menu is built with t() as well: a language change has to
    // reach it, or half the app would keep speaking the old one.
    setLanguage(prefsLanguage(prefs, app.getLocale()))
    createMenu()
  })

  // The voice engine of this computer. Everything stays on the machine: the
  // model is downloaded once from the page of its authors, and read from the
  // disk afterwards.
  ipcMain.handle('bank:status', () => bankStatus())
  ipcMain.handle('bank:download', async () => {
    await bankDownload((progress) => {
      mainWindow?.webContents.send('bank:progress', progress)
    })
    return bankStatus()
  })
  ipcMain.handle('bank:read', (_event, instrument: string) => bankRead(String(instrument)))
  ipcMain.handle('bank:remove', async () => {
    await bankRemove()
    return bankStatus()
  })

  ipcMain.handle('voice:status', () => kokoroStatus())

  ipcMain.handle('voice:load', async () => {
    await kokoroLoad((progress) => {
      mainWindow?.webContents.send('voice:progress', progress)
    })
    return kokoroStatus()
  })

  ipcMain.handle('voice:say', async (_event, request: VoiceRequest) => kokoroSay(request))
  ipcMain.handle('voice:quiet', () => kokoroQuiet())
  ipcMain.handle('voice:unload', () => kokoroUnload())

  ipcMain.handle('voice:remove', async () => {
    await kokoroRemove()
    return kokoroStatus()
  })

  ipcMain.handle('system:showFile', async (_event, path: string) => {
    shell.showItemInFolder(path)
  })

  ipcMain.handle('system:openLink', async (_event, url: string) => {
    if (/^https:\/\//i.test(url)) await shell.openExternal(url)
  })
}

app.whenReady().then(async () => {
  const prefs = await readPrefs()
  setLanguage(prefsLanguage(prefs, app.getLocale()))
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
