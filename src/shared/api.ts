// The contract between the interface and the main process.

import type { RecentProject } from './recent'

// The interface cannot see Node, files or the disk: it only sees these functions.

export interface FileResult {
  /** Path of the file that was written, or null if you cancelled. */
  path: string | null
  /** Something to tell the user, when there is something to say. */
  message: string | null
}

export interface OpenResult {
  /** Path of the file that was read, or null if you cancelled. */
  path: string | null
  /** What the file contained, or null when nothing was opened. */
  content: string | null
  message: string | null
}

export interface SystemInfo {
  version: string
  electron: string
  chrome: string
  node: string
  platform: string
  arch: string
}

/**
 * What a game can be exported as.
 *
 * `html` is one page for a computer, `mobile` the same page made for a finger,
 * `cartridge` the folder a libretro frontend loads (RetroArch, ES-DE).
 */
export type GameTarget = 'html' | 'mobile' | 'cartridge'

export interface LazyApi {
  /** The automatic save: you do not see it, you do not choose it, it is there. */
  autosave: {
    read(): Promise<string | null>
    write(content: string): Promise<void>
  }
  game: {
    /**
     * Writes the game as the player asked: one HTML page for a computer, one
     * page made for a phone, or a cartridge for a handheld library.
     */
    exportGame(target: GameTarget, projectJson: string, name: string): Promise<FileResult>
  }
  project: {
    /** A readable backup of the project, to keep somewhere safe. */
    exportJson(projectJson: string, name: string): Promise<FileResult>
    /** Opens a saved project. Returns its content, or null if you cancel. */
    importJson(): Promise<OpenResult>
    /** The projects opened lately, newest first: what a start window offers. */
    recent(): Promise<RecentProject[]>
    /** Opens one of those, by path. An empty answer when it has gone. */
    openRecent(path: string): Promise<OpenResult>
  }
  /**
   * The languages a person made, as opposed to the ones that travel with the
   * program: a page writes them and the window reads them back.
   */
  i18n: {
    /** Opens the page where the texts of one language are written. */
    open(code: string): Promise<void>
    /** The file of a language a person made, or null when there is none. */
    read(code: string): Promise<string | null>
    /** Saves a language. Where it goes is the program's business, not the page's. */
    write(code: string, xml: string): Promise<FileResult>
    /** The languages a person made: what the Preferences list beside English. */
    list(): Promise<Array<{ code: string; name: string }>>
  }
  /** The preferences of the software: language and theme. */
  prefs: {
    read(): Promise<string | null>
    write(json: string): Promise<void>
  }
  /** The sampled bank: eight instruments, downloaded once. */
  bank: {
    status(): Promise<BankStatus>
    download(): Promise<BankStatus>
    /** The notes of one instrument, as the soundfont writes them. */
    read(instrument: string): Promise<string | null>
    remove(): Promise<BankStatus>
    listen(callback: (progress: BankProgress) => void): () => void
  }
  system: {
    info(): Promise<SystemInfo>
    /** Shows a file in the system file manager. */
    showFile(path: string): Promise<void>
    openLink(url: string): Promise<void>
    platform: string
  }
}

/** How much of the sampled bank is on the disk. */
export interface BankStatus {
  files: number
  bytes: number
  cached: boolean
  busy: boolean
}

/** What the window hears while the instruments arrive. */
export interface BankProgress {
  status: 'file' | 'done' | 'error'
  name?: string
  loaded?: number
  total?: number
  message?: string
}

/** Commands coming from the application menu. */
export type MenuAction =
  | 'new-project'
  | 'example-village'
  | 'play'
  | 'undo'
  | 'redo'
  | 'export-game'
  | 'export-project'
  | 'import-project'
  | 'about'

export interface MenuApi {
  listen(callback: (action: MenuAction) => void): () => void
}

declare global {
  interface Window {
    lazy: LazyApi
    lazyMenu: MenuApi
  }
}
