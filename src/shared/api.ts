// The contract between the interface and the main process.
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

export interface LazyApi {
  /** The automatic save: you do not see it, you do not choose it, it is there. */
  autosave: {
    read(): Promise<string | null>
    write(content: string): Promise<void>
  }
  game: {
    /** Writes the game as a single HTML file that opens with a double click. */
    exportHtml(projectJson: string, name: string): Promise<FileResult>
  }
  project: {
    /** A readable backup of the project, to keep somewhere safe. */
    exportJson(projectJson: string, name: string): Promise<FileResult>
    /** Opens a saved project. Returns its content, or null if you cancel. */
    importJson(): Promise<OpenResult>
  }
  /** The preferences of the software: language, theme, the helper. */
  prefs: {
    read(): Promise<string | null>
    write(json: string): Promise<void>
  }
  /**
   * The voice engine that runs on this computer. Absent, the window keeps the
   * voices of the system it already has.
   */
  voice: {
    status(): Promise<VoiceStatus>
    /** Downloads the model the first time, then loads it. Progress arrives on listen(). */
    load(): Promise<VoiceStatus>
    /** Reads one line: a WAV file in base64, or null when it cannot. */
    say(request: VoiceRequest): Promise<string | null>
    /** Forgets the line being made. */
    quiet(): Promise<void>
    /** Frees the memory, keeping the files. */
    unload(): Promise<void>
    /** Deletes the files, so the disk goes back to where it was. */
    remove(): Promise<VoiceStatus>
    listen(callback: (progress: VoiceProgress) => void): () => void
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
    language(): Promise<string>
    info(): Promise<SystemInfo>
    /** Shows a file in the system file manager. */
    showFile(path: string): Promise<void>
    openLink(url: string): Promise<void>
    platform: string
  }
}

/** How much of the voice model is on the disk, and whether it is loaded. */
export interface VoiceStatus {
  cached: boolean
  bytes: number
  busy: boolean
  ready: boolean
}

/** What the window hears while a model arrives. */
export interface VoiceProgress {
  status: 'download' | 'load' | 'ready' | 'error'
  file?: string
  loaded?: number
  total?: number
  message?: string
}

/** One line to read: the text, the voice, how fast and in which language. */
export interface VoiceRequest {
  text: string
  voice: string
  speed?: number
  language?: string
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
