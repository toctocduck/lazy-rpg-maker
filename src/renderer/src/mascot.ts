// The helper in the corner: a wisp with a small lamp.
//
// The idea is old (a paperclip that would not leave you alone) and it went
// wrong for one reason only: it guessed. This one does not guess. It knows a
// short list of fields, in the words of this application, and for everything
// else it says plainly what kind of control you are looking at. It never presses
// a button on your behalf, it never sends anything anywhere, and the one place a
// real answer can come from is the AI you choose yourself.
//
// It also searches the window: type a word, it finds the field, opens the window
// that holds it and puts the cursor in it. That is the "lazy user" part, and it
// is honest, because a search of a list of fields is a search, not an oracle.
//
// Voice: the speaking is done by the browser speaking the voices the operating
// system already has. Nothing is downloaded, nothing is phoned home; if the
// system has no Italian voice, the helper says so and stays quiet.

import { COMBAT_SYSTEMS, type CombatKind } from '../../shared/doc'
import { englishOf, t } from '../../shared/i18n'
import { speakLine } from '../../shared/voice'
import type { AppPrefs } from '../../shared/prefs'

/** What the search hands back: a control it found, or a field it knows by name. */
export interface MascotTarget {
  control?: HTMLElement
  name?: string
}

export interface MascotHandlers {
  /** Keeps where the helper was left and what it must remember. */
  remember(patch: Partial<AppPrefs>): void
  /** Opens the window that holds a field, and puts the cursor in it. */
  reveal(target: MascotTarget): void
  /** The one honest source of an answer: a web page the maker picks. */
  askAi(): void
}

/** What each field is for, keyed by the English label the field was built with. */
const FIELD_HELP: Record<string, () => string> = {
  'Game name': () =>
    t(
      'The title of the game: it is the first thing a player reads, the name of the screen and the name of the file you export.'
    ),
  'When the hero walks into water': () =>
    t(
      'Water is only a tile painted on the map; what it means is a rule of the whole project, chosen here. Pick what happens when the hero touches it, then paint water freely.'
    ),
  'After a drowning or a death': () =>
    t(
      'Where a hero who fell comes back to: the start of the map, a bed, a save point of yours. A game that kills twice is a game that lies, so choose one place and keep it.'
    ),
  'Fighting style': () =>
    t(
      'The mechanic of every fight in this world. It changes what you have to draw, what the player does with their fingers, and the panels of the game: choose it before the creatures, not after.'
    ),
  'Music in the game': () =>
    t(
      'Music is a rule of the project, like water: off here means silence everywhere, even in a world that has songs. The songs themselves are written in the music window.'
    ),
  'The song a new game starts with': () =>
    t(
      'The tune that plays when a new game begins, and the one a loaded save goes back to. A scene can change it with a step, and silence is always one of the options.'
    ),
  'Song name': () =>
    t(
      'What this song is called in the lists. Rename it once it is more than a test: the list a scene shows is made of these names and nothing else.'
    ),
  'Song speed': () =>
    t(
      'The tempo in beats a minute, a beat being a quarter note. One row of the grid is a sixteenth, so a bar of four-four is sixteen rows. Tap sets it for you: press it with the rhythm in your head, four times.'
    ),
  Loop: () =>
    t(
      'Round and round until something stops it, or one pass and silence. A game usually wants the loop: a song that stops in the middle of a dungeon is a song somebody forgot to finish.'
    ),
  'Colour of the mix': () =>
    t(
      'The finish of the whole song: warm like a tape, driven like a small amp, or crushed into a few steps. Off is the cleanest. Try it after the notes are written, never before.'
    ),
  'Medium of the mix': () =>
    t(
      'What the song was recorded on: a tape, a radio, a vinyl record. It adds wobble and hiss to everything. One medium is usually enough.'
    ),
  'This channel is': () =>
    t(
      'What this track plays. A melody reads notes from a scale; drums are eight hits on a grid; silent keeps the track out of the way without losing what is written on it.'
    ),
  Instrument: () =>
    t(
      'The voice of the melody. Pulse is the square wave a handheld had, triangle is rounder and fits a bass, saw is sharp, sine is soft, noise is breath.'
    ),
  'The shape of the wave': () =>
    t(
      'The duty of a pulse wave: thinner sounds nasal, fifty percent is hollow. Two melodies in different duties stay apart without any mixing.'
    ),
  'Key of the scale': () =>
    t(
      'The root of the scale: the note the melody is built around. Changing the key moves the whole grid, dimmed notes included.'
    ),
  Scale: () =>
    t(
      'Which notes belong in this melody. The grid dims the others, and a click outside lands on the nearest note of the scale, so a wrong note is hard to write by accident.'
    ),
  Signature: () =>
    t(
      "The metre of this track, and it may differ from the other tracks: three-four against four-four is a waltz against a march. A bar is as many rows as the metre says."
    ),
  Volume: () =>
    t(
      'How loud this track sits against the others, from nothing to fifteen. Two melodies at the same volume fight: give one ten and the other twelve.'
    ),
  Tone: () =>
    t(
      'A filter on this track alone: warm takes the edge off, bright takes the body, thin keeps only the middle. It is a colour, not a cure for a bad note.'
    ),
  Movement: () =>
    t(
      'A small life on this track: vibrato moves the pitch, tremolo the volume, chorus doubles it slightly late. Subtle is the whole point.'
    ),
  Echo: () =>
    t(
      'How much of this track goes to the echo. A little suits a lead, a lot suits a cave, off suits a bass: low notes in an echo turn to mud.'
    ),
  'Bars in this pattern': () =>
    t(
      "How long this pattern is, in bars of this track's own metre. A track plays its patterns in order and starts again, so a two bar pattern against a four bar one meets itself every four bars."
    ),
  'Music of the scene': () =>
    t(
      'The song this scene brings in. Empty means the music plays on, which is how one tune carries from a room to the next. The list plays each song before you choose it.'
    ),
  'The journal': () =>
    t(
      'A page of errands, opened with J. It is built from the quests you wrote, so nothing has to be kept twice.'
    ),
  'How the menu opens': () =>
    t(
      'The menu of the game: the bag, the journal, the save. A panel on the side is quieter; the whole screen is how a handheld did it in 1998.'
    ),
  'Dialogue box': () =>
    t(
      'The box around every line of dialogue. It is the surface a player looks at the most, so it is worth the one minute it takes.'
    ),
  Font: () =>
    t(
      'The typeface of the whole game. The three pixel faces are drawn by this maker, one pixel at a time: no file, no licence, nothing to credit, and they survive the export.'
    ),
  'Text size': () =>
    t(
      'A small set of sizes, so titles, dialogues and menus stay in proportion. The pixel faces are drawn at whole scales: the size is rounded to the nearest one that keeps squares square.'
    ),
  'Text colour': () =>
    t('Colour of the text inside the box.'),
  Voice: () =>
    t(
      'Which of the three letters reads this character aloud: M deeper, F lighter, N neutral. Empty means the body they wear decides, and a character without a doll follows their kind.'
    ),
  'Voices in the game': () =>
    t(
      'Whether the game reads the box aloud with the voices the system already has. Nothing is downloaded and nothing is exported with the game; the player can turn them off from the menu of the game.'
    ),
  'Its tone': () =>
    t(
      'The letter the helper speaks with: the same three the characters use. M deeper, F lighter, N in the middle, like a small machine.'
    ),
  Language: () =>
    t(
      'The language of the editor only. Each project has its own language for its texts, and a game can be in English while the workshop is in Italian.'
    ),
  Theme: () =>
    t(
      'The colours of the window you work in. It is your taste and nothing else: palettes are named after the schemes they come from, and none of them reaches the game.'
    ),
  'The helper in the corner': () =>
    t(
      'This wisp. Hide it and the corner is yours; the button can hide as well, and then the helper is gone until you come back here.'
    ),
  'Read it aloud': () =>
    t(
      'Reads this note with a voice of your operating system: nothing is downloaded. If the list has no voice for your language, the note stays quiet.'
    ),
  'Ask an AI instead': () =>
    t(
      'When the note is not enough: it opens the panel of the assistants. The helper itself never calls a server.'
    ),
  'Flag name': () =>
    t(
      'What this flag is called in the windows that read it. Name it after what happened, not after a number: "the mage owes you" will still mean something in a month.'
    ),
  Holds: () =>
    t(
      'What the flag keeps: yes or no, a number, a word. Changing it carries the old values into the new kind, so nothing is left asking a question that cannot be answered.'
    ),
  'Starts as': () =>
    t(
      'The value a new game begins with. A flag born true means something happened before the first screen, which is a promise the introduction has to keep.'
    ),
  'The flag': () =>
    t(
      'What the condition asks about: a flag the story remembers, or an errand in one of its states. Both lists are the ones the project has, made in the Rules window.'
    ),
  'The state': () =>
    t(
      'Where the errand has to be for the condition to hold. Not offered yet is the state before anybody hands it out, so a door that asks for it is shut at the start of a game.'
    ),
  'How it compares': () =>
    t(
      'Equal, different, at least, at most. The last two only make sense on a counted flag, and the checks say so when they do not.'
    ),
  'How it changes': () =>
    t(
      'Set writes over whatever was there, add counts up (a negative number counts down), clear wipes it. An answer that only adds is safer: it cannot undo another scene.'
    ),
  'The value': () =>
    t(
      'The value being compared, or written. It is typed as the flag is: yes or no, a number, a word. Two words that differ by a capital letter are two different words.'
    ),
  'All or any': () =>
    t(
      'With more than one test: every one has to hold, or one is enough. "Any" is how a door opens with either of two keys.'
    ),
  'The answer': () =>
    t(
      'What the player says. Keep it short: three answers share the width of the box, and a line that runs past the edge pushes the others out of sight.'
    ),
  'The answer goes to': () =>
    t(
      'The node this answer jumps to. Empty closes the conversation, which is the right end for most answers: a neighbour who keeps talking is a neighbour you stop visiting.'
    ),
  'Then it goes to': () =>
    t(
      'Where the conversation goes when there is nothing to answer. Empty ends it after these lines. A node that goes nowhere and asks nothing is a dead end the checks point out.'
    ),
  'Only once': () =>
    t(
      'The answer disappears after it has been taken: the player asked, got the potion, and cannot ask for a second one. Use it whenever an answer gives something.'
    ),
  'The step': () =>
    t(
      'Offer puts the quest in the journal, move on ticks the next step, close finishes it. The steps themselves are written in the quest window.'
    ),
  'What changes': () =>
    t(
      'The kind of change: a flag, an item given or taken, a quest, a scene, money. An answer with nothing here only moves the conversation along, which is often all a question needs.'
    ),
  'The item': () =>
    t(
      'Which item of this world. The list is the bag, and the bag is written in the window of the items: an item made there shows up here without any other step.'
    ),
  'How many': () =>
    t(
      'How many of it. One is the usual; a stack is fine for something a shop would sell. What the hero cannot carry is a limit you set in the bag, not here.'
    ),
  'The quest': () =>
    t(
      'The errand this answer touches. A quest offered here needs its giver and its steps written already, or the journal will show an empty page.'
    ),
  'The cutscene': () =>
    t(
      'The cutscene that plays. It takes the screen for a moment, so use it for something worth stopping the conversation for: a dream, a door that opens on its own.'
    ),
  'The coin': () =>
    t(
      'Which purse. With two currencies coins and tokens are two different things, and the game never mixes them: what the ticket machine wants is not what the shop wants.'
    ),
  'How much': () =>
    t(
      'How many coins appear or vanish. A negative number takes them away, and a purse never goes below zero, so a price the hero cannot pay simply does not go through.'
    ),
  'The chain': () =>
    t(
      'The plot line this card belongs to. A card is in one thread at a time, and a thread is only a name and a colour, so moving one never breaks anything.'
    ),
  'Only what changes something': () =>
    t(
      'Hides the cards where nothing happens: people who only talk, flags nobody writes. It is how you find the choices that matter in a story that has grown.'
    ),
  'What if': () =>
    t(
      'A pretend value for a flag. The map then fades every card a player could no longer reach, so a door that only opens one way shows itself.'
    ),
  'The name of the thread': () =>
    t(
      'What this plot line is called on the map and on the cards. Two threads want colours that stay apart: the palette is chosen for that, not for taste.'
    )
}

/**
 * What a choice means, for the few selects where the name is not enough. The
 * key is the English label of the field and the value of the option, so it does
 * not matter which language is on screen.
 */
const OPTION_HELP: Record<string, () => string> = {
  'When the hero walks into water|walk': () =>
    t(
      'The hero walks over the water as over grass: cheap, odd, and fine for a city of canals that is not about water.'
    ),
  'When the hero walks into water|swim': () =>
    t(
      'The hero swims, and the game asks for a second sprite of them in the water. Use it when the sea is a road you want the player to take.'
    ),
  'When the hero walks into water|block': () =>
    t('The hero stops at the shoreline. Nothing is said.'),
  'When the hero walks into water|warn': () =>
    t(
      'A wall that answers: pressing the action key at the shoreline says one line you write yourself. Good for a ferry that is not running yet.'
    ),
  'When the hero walks into water|drown': () =>
    t(
      'The water kills, and the game says where you come back. It is a rule with teeth: pair it with hearts and a place to respawn, or the player learns nothing.'
    ),
  'Health|none': () =>
    t(
      'Nothing can hurt the hero: there are fights, if you want them, but nobody dies. The safest way to ship a first game.'
    ),
  'Health|hearts': () =>
    t(
      'Hearts, damage and death. The world needs a place to come back to, and the player needs a reason to care about the hearts.'
    ),
  'After a drowning or a death|start': () =>
    t('A fall sends the hero back to the room where the game began.'),
  'After a drowning or a death|safe': () =>
    t('A fall sends the hero back to the last dry ground.')
}

const GENERIC: Record<string, () => string> = {
  select: () =>
    t('A list of choices. The note below explains the one under the cursor.'),
  number: () =>
    t('A number, between a minimum and a maximum.'),
  text: () =>
    t(
      'A line of text. Keep it short: a box of dialogue on a handheld has room for about forty characters before it has to wrap.'
    ),
  button: () =>
    t(
      'A button. The helper will not press it for you: it can only take you to the field and tell you what it is for.'
    )
}

let handlers: MascotHandlers | null = null
let prefs: AppPrefs | null = null
let started = false

function node<T extends HTMLElement>(id: string): T {
  const found = document.getElementById(id)
  if (!found) throw new Error(`Missing element: ${id}`)
  return found as T
}

/** Fields built somewhere without a label of their own, by id. */
const BY_ID: Record<string, string> = {
  'game-name': 'Game name'
}

/**
 * The English label a field was built with, whatever language is on screen: the
 * notes below are keyed by that, so a window in Italian finds them too.
 */
function keyOf(control: HTMLElement): string | null {
  const marked = control.dataset.field
  if (marked) return marked
  if (control.id && BY_ID[control.id]) return BY_ID[control.id]
  const label = control.closest('label.field')?.querySelector('span')?.textContent?.trim()
  if (label) return englishOf(label)
  const name = control.getAttribute('aria-label') ?? control.getAttribute('title') ?? ''
  return name.trim() ? englishOf(name.trim()) : null
}

function explain(control: HTMLElement): string {
  const key = keyOf(control)
  const fromLabel = key ? FIELD_HELP[key] : undefined
  const known = fromLabel ? fromLabel() : ''
  const value = control instanceof HTMLSelectElement ? control.value : ''
  const fromOption = key ? OPTION_HELP[`${key}|${value}`] : undefined

  const fromCombat =
    control instanceof HTMLSelectElement && key === 'Fighting style'
      ? t(COMBAT_SYSTEMS[control.value as CombatKind]?.pitch ?? '')
      : ''

  if (known && fromOption) return `${known}: ${fromOption()}`
  if (known && fromCombat) return `${known} — ${fromCombat}`
  if (known) return known
  if (fromOption) return fromOption()

  const kind =
    control instanceof HTMLSelectElement
      ? 'select'
      : control instanceof HTMLButtonElement
        ? 'button'
        : control instanceof HTMLInputElement && control.type === 'number'
          ? 'number'
          : control instanceof HTMLInputElement || control instanceof HTMLTextAreaElement
            ? 'text'
            : ''
  const name = key ? t(key) : t('This field')
  const generic = kind ? GENERIC[kind]?.() ?? '' : ''
  return generic
    ? t('{name}: {what}', { name, what: generic })
    : t('Nothing on this field yet. Search the window or use the AI panel below.')
}

/** Says something, and reads it aloud if the maker asked for that. */
function say(text: string, aloud = false): void {
  const line = node<HTMLParagraphElement>('mascot-text')
  line.textContent = text
  if (aloud || prefs?.speak) speak(text)
}

/** The voices of the operating system, and nothing else. */
export function mascotVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return []
  return window.speechSynthesis.getVoices()
}

function speak(text: string): void {
  // The same engine the game uses, with the letter the maker chose for it.
  speakLine(text, { body: prefs?.voiceBody ?? 'N', voiceName: prefs?.voice ?? null })
}

// --------------------------------- the search --------------------------------

interface Hit {
  label: string
  control?: HTMLElement
  name?: string
  rank: number
}

/** A label for a control, in the language of the window. */
function labelOf(control: HTMLElement): string {
  const key = keyOf(control)
  if (key) return t(key)
  const text = control.textContent?.trim()
  if (text) return text
  return control.id || control.tagName.toLowerCase()
}

/** How good a target is: a labelled field first, then anything else. */
function rankOf(control: HTMLElement): number {
  if (control.dataset.field) return 0
  if (control.closest('label.field')) return 1
  return 2
}

function searchable(): HTMLElement[] {
  const all = Array.from(
    document.querySelectorAll<HTMLElement>('input, select, textarea, button')
  )
  return all.filter((control) => {
    if (control.closest('.mascot')) return false
    // Tabs are navigation, not fields: the helper has no note on them.
    if (control.closest('.rules-tabs')) return false
    if (control instanceof HTMLInputElement && control.type === 'file') return false
    return control.getClientRects().length > 0 || control.closest('.overlay') !== null
  })
}

function search(query: string): Hit[] {
  const words = query
    .toLowerCase()
    .split(/\s+/)
    .filter((word) => word.length > 1)
  if (!words.length) return []
  const hits: Hit[] = []
  const seen = new Set<string>()
  // A field the helper already knows, even before its window was ever opened.
  for (const key of Object.keys(FIELD_HELP)) {
    const label = t(key)
    const haystack = `${key} ${label}`.toLowerCase()
    if (!words.every((word) => haystack.includes(word))) continue
    seen.add(label)
    hits.push({ label, name: key, rank: 0 })
  }
  for (const control of searchable()) {
    const key = keyOf(control) ?? ''
    const label = labelOf(control)
    // Both languages are searched: the note is keyed in English, the window may
    // be speaking Italian.
    const haystack = `${label} ${key} ${t(key)} ${control.id}`.toLowerCase()
    if (!words.every((word) => haystack.includes(word))) continue
    if (seen.has(label)) continue
    seen.add(label)
    hits.push({ label, control, rank: rankOf(control) })
  }
  // A field of the project first; a button later. Never press anything.
  hits.sort((a, b) => a.rank - b.rank)
  return hits.slice(0, 6)
}

function drawHits(hits: Hit[]): void {
  const list = node<HTMLUListElement>('mascot-hits')
  list.replaceChildren()
  for (const hit of hits) {
    const item = document.createElement('li')
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'mascot-hit'
    button.textContent = hit.label
    button.addEventListener('click', () => {
      handlers?.reveal({ control: hit.control, name: hit.name })
      if (hit.control) say(explain(hit.control))
    })
    item.append(button)
    list.append(item)
  }
}

// --------------------------------- the face ----------------------------------
// A wisp: a small flame over a rounded body, four colours, no image file. It is
// the mascot of this maker and it is ours, which is the point of drawing it here.

function drawFace(): void {
  const canvas = node<HTMLCanvasElement>('mascot-face')
  const ink = canvas.getContext('2d')
  if (!ink) return
  const pixel = 2
  ink.clearRect(0, 0, canvas.width, canvas.height)
  const paint = (x: number, y: number, w: number, h: number, colour: string): void => {
    ink.fillStyle = colour
    ink.fillRect(x * pixel, y * pixel, w * pixel, h * pixel)
  }
  const body = '#f4e7c3'
  const shade = '#d9c48c'
  const dark = '#2a2f3a'
  const flame = '#f2b46b'
  // The flame, two rows of pixels and a tip.
  paint(7, 0, 2, 2, flame)
  paint(6, 2, 4, 1, flame)
  paint(5, 3, 6, 1, flame)
  // The body: a rounded box, corners cut by hand.
  paint(4, 5, 8, 9, body)
  paint(3, 6, 10, 7, body)
  paint(2, 8, 12, 3, body)
  paint(2, 11, 12, 2, shade)
  // Eyes and a small line of a mouth.
  paint(5, 8, 2, 2, dark)
  paint(9, 8, 2, 2, dark)
  paint(7, 11, 2, 1, dark)
  // The wisp of a tail under it.
  paint(6, 14, 4, 1, shade)
  paint(7, 15, 2, 1, shade)
}

// ------------------------------- the position --------------------------------

function place(at: { x: number; y: number } | null): void {
  const panel = node<HTMLElement>('mascot')
  const home = at ?? { x: window.innerWidth - 320, y: window.innerHeight - 240 }
  const left = Math.max(4, Math.min(home.x, window.innerWidth - panel.offsetWidth - 4))
  const top = Math.max(4, Math.min(home.y, window.innerHeight - panel.offsetHeight - 4))
  panel.style.left = `${left}px`
  panel.style.top = `${top}px`
  panel.style.right = 'auto'
  panel.style.bottom = 'auto'
}

/** Drags the helper by its head, and remembers where it was left. */
function makeDraggable(): void {
  const panel = node<HTMLElement>('mascot')
  let grab: { dx: number; dy: number } | null = null

  const start = (event: PointerEvent): void => {
    const target = event.target as HTMLElement
    if (target.closest('button, input, a')) return
    const box = panel.getBoundingClientRect()
    grab = { dx: event.clientX - box.left, dy: event.clientY - box.top }
    panel.classList.add('dragging')
    panel.setPointerCapture(event.pointerId)
  }
  const move = (event: PointerEvent): void => {
    if (!grab) return
    const left = Math.max(4, Math.min(event.clientX - grab.dx, window.innerWidth - 80))
    const top = Math.max(4, Math.min(event.clientY - grab.dy, window.innerHeight - 60))
    panel.style.left = `${Math.round(left)}px`
    panel.style.top = `${Math.round(top)}px`
  }
  const end = (event: PointerEvent): void => {
    if (!grab) return
    grab = null
    panel.classList.remove('dragging')
    if (panel.hasPointerCapture(event.pointerId)) panel.releasePointerCapture(event.pointerId)
    handlers?.remember({
      mascotAt: {
        x: Math.round(panel.getBoundingClientRect().left),
        y: Math.round(panel.getBoundingClientRect().top)
      }
    })
  }

  panel.addEventListener('pointerdown', start)
  panel.addEventListener('pointermove', move)
  panel.addEventListener('pointerup', end)
  panel.addEventListener('pointercancel', end)
}

// --------------------------------- the wiring --------------------------------

/** Starts the helper once: from here on it only listens. */
export function mascotStart(next: MascotHandlers): void {
  if (started) return
  started = true
  handlers = next
  drawFace()
  makeDraggable()

  node('mascot-hide').addEventListener('click', () => {
    handlers?.remember({ mascot: false })
    mascotApply({ ...(prefs as AppPrefs), mascot: false })
  })
  node('mascot-say').addEventListener('click', () => speak(node('mascot-text').textContent ?? ''))
  node('mascot-ai').addEventListener('click', () => handlers?.askAi())

  const ask = node<HTMLInputElement>('mascot-ask')
  const run = (): void => {
    const hits = search(ask.value)
    drawHits(hits)
    if (ask.value.trim() && !hits.length) {
      say(t('Nothing with that name. Try a shorter word or ask an AI.'))
    }
  }
  ask.addEventListener('input', run)
  ask.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return
    event.preventDefault()
    const first = document.querySelector<HTMLButtonElement>('.mascot-hit')
    if (first) first.click()
  })

  // The point of the whole thing: read the field the maker just touched.
  document.addEventListener('focusin', (event) => {
    const target = event.target as HTMLElement | null
    if (!target) return
    if (target.closest('.mascot')) return
    if (!(target instanceof HTMLInputElement || target instanceof HTMLSelectElement)) return
    if (target.type === 'file') return
    say(explain(target))
  })

  window.addEventListener('resize', () => place(prefs?.mascotAt ?? null))
}

/** Puts the helper where the preferences say it should be. */
export function mascotApply(next: AppPrefs): void {
  prefs = next
  const panel = document.getElementById('mascot')
  const button = document.getElementById('mascot-button')
  if (!panel || !button) return
  panel.classList.toggle('hidden', !next.mascot)
  button.classList.toggle('hidden', !next.mascotButton)
  if (next.mascot) {
    place(next.mascotAt)
    const line = node<HTMLParagraphElement>('mascot-text')
    if (!line.textContent?.trim()) {
      say(
        t(
          'Touch a field and I will tell you what it does. Type in the box to find one, anywhere in the window.'
        )
      )
    }
  }
}

/** A note from another part of the application, if the helper is up. */
export function mascotNote(text: string): void {
  if (!prefs?.mascot) return
  say(text)
}
