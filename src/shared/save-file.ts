// The two things only a page can do: hand a save to the disk, and read one back.
//
// Everything here is browser work, so it lives beside the engine and not inside
// it: the shared game code only writes down the wish ("write a file", "read a
// file") and the two hosts — the exported game and Play mode — do it here.

import type { Project } from './doc'
import { readSaveFile, saveFileName, saveFileText, type SaveData } from './save'

/** Hands the browser a save file named after the game and the moment. */
export function downloadSave(project: Project, data: SaveData): void {
  const blob = new Blob([saveFileText(data)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = saveFileName(project, data.at)
  link.rel = 'noopener'
  link.click()
  // Give the click a moment before the address is thrown away.
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}

/**
 * Opens the picker of the system and reads the file the player chose. A file
 * that is not a save comes back as null: rubbish is refused, not thrown.
 */
export function askForSaveFile(): Promise<SaveData | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'application/json,.json'
    input.addEventListener('change', () => {
      const file = input.files?.[0]
      if (!file) {
        resolve(null)
        return
      }
      const reader = new FileReader()
      reader.addEventListener('load', () => resolve(readSaveFile(String(reader.result ?? ''))))
      reader.addEventListener('error', () => resolve(null))
      reader.readAsText(file)
    })
    // A picker that is closed writes nothing: the promise stays open for the
    // life of the page, which is what a cancelled dialog is.
    input.click()
  })
}
