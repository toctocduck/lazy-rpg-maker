// Undo and redo.
//
// Every change saves a snapshot of the project: going back means putting an old
// snapshot back. Snapshots are small, so there is no point compressing them:
// what matters is that undo always works.

import { cloneProject, projectsEqual, type Project } from './doc'

/** Past this many steps the oldest ones are dropped. */
const MAX_STEPS = 80

export class History {
  private past: Project[] = []
  private future: Project[] = []
  private ongoing: Project | null = null

  /**
   * Marks the start of a change. Call it before touching anything, for example
   * when the mouse goes down.
   */
  begin(state: Project): void {
    if (!this.ongoing) this.ongoing = cloneProject(state)
  }

  /**
   * Closes the change that was begun. The step is kept only if something really
   * changed. Returns true when the history grew.
   */
  commit(state: Project): boolean {
    const before = this.ongoing
    this.ongoing = null
    if (!before) return false
    if (projectsEqual(before, state)) return false
    this.past.push(before)
    this.future.length = 0
    if (this.past.length > MAX_STEPS) this.past.shift()
    return true
  }

  /** Undoes the last change and returns the project to put back. */
  undo(current: Project): Project | null {
    const previous = this.past.pop()
    if (!previous) return null
    this.future.push(cloneProject(current))
    this.ongoing = null
    return previous
  }

  /** Redoes the undone change. */
  redo(current: Project): Project | null {
    const next = this.future.pop()
    if (!next) return null
    this.past.push(cloneProject(current))
    this.ongoing = null
    return next
  }

  get canUndo(): boolean {
    return this.past.length > 0
  }

  get canRedo(): boolean {
    return this.future.length > 0
  }

  get steps(): number {
    return this.past.length
  }

  clear(): void {
    this.past.length = 0
    this.future.length = 0
    this.ongoing = null
  }
}
