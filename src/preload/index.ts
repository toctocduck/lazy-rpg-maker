// The bridge: it exposes only the few functions the interface needs, in a
// controlled way. The interface cannot see Node, the files or the system.

import { contextBridge, ipcRenderer } from 'electron'
import type { BankProgress, LazyApi, MenuAction, MenuApi, VoiceProgress } from '../shared/api'

const api: LazyApi = {
  autosave: {
    read: () => ipcRenderer.invoke('autosave:read'),
    write: (content: string) => ipcRenderer.invoke('autosave:write', content)
  },
  game: {
    exportHtml: (projectJson: string, name: string) =>
      ipcRenderer.invoke('game:export', projectJson, name)
  },
  project: {
    exportJson: (projectJson: string, name: string) =>
      ipcRenderer.invoke('project:export', projectJson, name),
    importJson: () => ipcRenderer.invoke('project:import')
  },
  prefs: {
    read: () => ipcRenderer.invoke('prefs:read'),
    write: (json: string) => ipcRenderer.invoke('prefs:write', json)
  },
  voice: {
    status: () => ipcRenderer.invoke('voice:status'),
    load: () => ipcRenderer.invoke('voice:load'),
    say: (request) => ipcRenderer.invoke('voice:say', request),
    quiet: () => ipcRenderer.invoke('voice:quiet'),
    unload: () => ipcRenderer.invoke('voice:unload'),
    remove: () => ipcRenderer.invoke('voice:remove'),
    listen(callback: (progress: VoiceProgress) => void): () => void {
      const handler = (_event: unknown, progress: VoiceProgress): void => callback(progress)
      ipcRenderer.on('voice:progress', handler)
      return () => {
        ipcRenderer.removeListener('voice:progress', handler)
      }
    }
  },
  bank: {
    status: () => ipcRenderer.invoke('bank:status'),
    download: () => ipcRenderer.invoke('bank:download'),
    read: (instrument) => ipcRenderer.invoke('bank:read', instrument),
    remove: () => ipcRenderer.invoke('bank:remove'),
    listen(callback: (progress: BankProgress) => void): () => void {
      const handler = (_event: unknown, progress: BankProgress): void => callback(progress)
      ipcRenderer.on('bank:progress', handler)
      return () => {
        ipcRenderer.removeListener('bank:progress', handler)
      }
    }
  },
  system: {
    language: () => ipcRenderer.invoke('system:language'),
    info: () => ipcRenderer.invoke('system:info'),
    showFile: (path: string) => ipcRenderer.invoke('system:showFile', path),
    openLink: (url: string) => ipcRenderer.invoke('system:openLink', url),
    platform: process.platform
  }
}

contextBridge.exposeInMainWorld('lazy', api)

// Menu commands (File > Export, Edit > Undo…) arrive here and are forwarded to
// the interface.
const menuApi: MenuApi = {
  listen(callback: (action: MenuAction) => void): () => void {
    const handler = (_event: unknown, action: MenuAction): void => callback(action)
    ipcRenderer.on('menu:action', handler)
    return () => {
      ipcRenderer.removeListener('menu:action', handler)
    }
  }
}

contextBridge.exposeInMainWorld('lazyMenu', menuApi)
