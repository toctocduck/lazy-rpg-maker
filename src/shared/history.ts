// Undo and redo.
//
// Every change saves a snapshot of the project: going back means putting an old
// snapshot back. Snapshots are small, so there is no point compressing them:
// what matters is that undo always works.
//
// A step also carries a name — "painted 6 cells", "added a door" — so the
// program can say what it is taking back instead of asking the maker to guess.

import { cloneProject, projectsEqual, type Project } from './doc'

/** Past this many steps the oldest ones are dropped. */
const MAX_STEPS = 80

interface Step {
  project: Project
  /** What the change was, in the words of the program. Empty when unnamed. */
  label: string
}

export class History {
  private past: Step[] = []
  private future: Step[] = []
  private ongoing: Project | null = null
  private ongoingLabel = ''

  /**
   * Marks the start of a change. Call it before touching anything, for example
   * when the mouse goes down. The label is what the change will be called in the
   * list of steps; a change without one is simply "a change".
   */
  begin(state: Project, label = ''): void {
    if (this.ongoing) return
    this.ongoing = cloneProject(state)
    this.ongoingLabel = label
  }

  /**
   * Closes the change that was begun. The step is kept only if something really
   * changed. Returns true when the history grew.
   */
  commit(state: Project): boolean {
    const before = this.ongoing
    this.ongoing = null
    if (!before) return false
    if (projectsEqual(before, state)) {
      this.ongoingLabel = ''
      return false
    }
    this.past.push({ project: before, label: this.ongoingLabel })
    this.ongoingLabel = ''
    this.future.length = 0
    if (this.past.length > MAX_STEPS) this.past.shift()
    return true
  }

  /** Undoes the last change and returns the project to put back. */
  undo(current: Project): Project | null {
    const previous = this.past.pop()
    if (!previous) return null
    this.future.push({ project: cloneProject(current), label: previous.label })
    this.ongoing = null
    return previous.project
  }

  /** Redoes the undone change. */
  redo(current: Project): Project | null {
    const next = this.future.pop()
    if (!next) return null
    this.past.push({ project: cloneProject(current), label: next.label })
    this.ongoing = null
    return next.project
  }

  /**
   * Takes back several steps at once, for the list of the undo button: from the
   * newest back to the one at `index` (0 is the oldest kept step).
   */
  undoTo(current: Project, index: number): Project | null {
    const target = Math.max(0, Math.min(index, this.past.length - 1))
    let state = current
    let result: Project | null = null
    while (this.past.length > target) {
      const previous = this.undo(state)
      if (!previous) break
      state = previous
      result = previous
    }
    return result
  }

  /** The name of the step undo would take back, or null when there is none. */
  get undoLabel(): string | null {
    if (!this.past.length) return null
    return this.past[this.past.length - 1].label || null
  }

  /** The name of the step redo would put back. */
  get redoLabel(): string | null {
    if (!this.future.length) return null
    return this.future[this.future.length - 1].label || null
  }

  /** The steps that can be taken back, oldest first. */
  get list(): Array<{ label: string }> {
    return this.past.map((step) => ({ label: step.label }))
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
    this.ongoingLabel = ''
  }
}
