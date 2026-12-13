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
  /** Opens a scene of the project by its id. */
  goPlace(id: string): void
  /** The scenes of the project, as a search can offer them. */
  places(): Array<{ id: string; name: string }>
  /** What the checks of the project find, in the words of that window. */
  issues(): Array<{ text: string; error: boolean }>
  /** Opens the checks of the project. */
  openChecks(): void
}

/** What each field is for, keyed by the English label the field was built with. */
const FIELD_HELP: Record<string, () => string> = {

  'Game name': () => t('The title of the game. It appears on the window, in the introduction and in the name of the exported file.'),
  'When the hero walks into water': () => t('What water does to the hero. It is one rule for the whole game: paint water anywhere and this is what happens.'),
  'After a drowning or a death': () => t('Where the hero comes back after drowning or dying. One place for the whole game.'),
  'Fighting style': () => t('The mechanic of every fight. It decides what the player does and which sprites the battle scenes need.'),
  'Music in the game': () => t('Turns music on or off for the whole game. Off, no song plays, not even in a scene that names one.'),
  'The song a new game starts with': () => t('The song a new game plays, and the one a loaded save returns to. A scene can change it with a step.'),
  'Song name': () => t('The name of this song in the lists, and the one a scene shows when it picks its music.'),
  'Song speed': () => t('The tempo in beats a minute, a beat being a quarter note. One row of the grid is a sixteenth, so 4/4 is sixteen rows. Tap counts it from four taps.'),
  'Loop': () => t('On: the song starts again from the first bar. Off: it plays once and stops.'),
  'Colour of the mix': () => t('A finish for the whole song: warm, driven or crushed. Off leaves it clean.'),
  'Medium of the mix': () => t('What the song sounds recorded on: tape, radio or vinyl. It adds wobble and hiss.'),
  'This channel is': () => t('What this track plays: a melody from a scale, drums on eight lines, or nothing. A silent track keeps the notes written on it.'),
  'Instrument': () => t('The voice of a melody: pulse, triangle, saw, sine or noise. A triangle is rounder and suits a bass; a saw is sharp.'),
  'The shape of the wave': () => t('The duty of a pulse wave: thinner is more nasal, fifty percent is hollow. Two melodies with different duties stay apart in the mix.'),
  'Key of the scale': () => t('The note the melody is built on. Changing it moves the whole grid, the dimmed notes included.'),
  'Scale': () => t('The notes this melody may use. The others are dimmed, and a click outside lands on the nearest note inside.'),
  'Signature': () => t('The metre of this track. Tracks may differ: a waltz in three four over drums in four four is polymeter, not an error.'),
  'Volume': () => t('How loud this track is against the others, from 0 to 15. Two melodies at the same volume fight: give one 10 and the other 12.'),
  'Tone': () => t('A filter on this track: warm, bright or thin. Off leaves it untouched.'),
  'Movement': () => t('A small movement on this track: vibrato on the pitch, tremolo on the volume, chorus doubling it slightly late.'),
  'Echo': () => t('How much of this track goes to the echo. A little for a lead, more for a cave, none for a bass.'),
  'Bars in this pattern': () => t('The length of this pattern, in bars of the metre of this track. A track plays its patterns in order and starts again.'),
  'Music of the scene': () => t('The song this scene brings in. Empty leaves the song already playing. Every song can be heard before it is chosen.'),
  'The journal': () => t('A page of quests, opened with J in the game. It is built from the quests of the project.'),
  'How the menu opens': () => t('The menu of the game: bag, journal, save. A panel at the side, or the whole screen.'),
  'Where it can walk': () => t('Where this one may walk. Land: water is a wall for it. Water: dry ground is a wall. Wherever the world allows: the water rule decides, as it always did. It never moves: it is furniture, not a character.'),
  'The name on screen': () => t('A small panel at the top of the screen with the name of the zone the hero has just walked into. Off, the world is never announced. The zones themselves are drawn with the Zone tool.'),
  'Name of the zone': () => t('The name of this zone, written on the map in its colour. It comes up on screen when the hero walks in, if the rule for that is on.'),
  'Seconds on screen': () => t('How long the name of a zone stays up. One second is a glance; five is a caption, and long enough to read from across the room.'),
  'Dialogue box': () => t('The frame around every line of dialogue in the game. The maker draws it, so a change here reaches every scene.'),
  'Font': () => t('The typeface of the game. The pixel faces are drawn by the maker: no font file, no licence to respect.'),
  'Text size': () => t('Three sizes, so titles, dialogues and menus stay in proportion. The pixel faces stay on whole pixels.'),
  'Text colour': () => t('The colour of the letters inside the box. A dark box wants a light ink: the pixel faces have no outline to lean on.'),
  'Voice': () => t('The letter that reads this character aloud: M deeper, F lighter, N neutral. Empty follows the body it wears.'),
  'What they say': () => t('One sentence per line. A few lines are enough for most people; the conversation is for whoever asks something and remembers the answer.'),
  'Where': () => t('The cell this character stands on in the scene. Drag it on the map to move it: there is nothing to type.'),
  'Steps of a character': () => t('The four steps, in the order they are needed: who is already here, how the new one looks, what they say, and the cell they stand on.'),
  'Voices in the game': () => t('Whether the game reads the dialogue aloud with the voices of the system. Nothing is downloaded and nothing is exported.'),
  'Its tone': () => t('The letter the helper speaks with: M deeper, F lighter, N in the middle.'),
  'Its button': () => t('Shows or hides the small button that opens the helper.'),
  'Its voice': () => t('The voice of the system the helper speaks with. The list is what this computer has.'),
  'Speaking': () => t('Whether the helper reads its notes aloud when it is opened.'),
  'Language': () => t('The language of the editor. The game has its own language for its texts.'),
  'Theme': () => t('The colours of the window you work in. Palettes never reach the game.'),
  'The helper in the corner': () => t('The helper itself. Hide it and the corner is free; hide its button too and it comes back only from here.'),
  'Read it aloud': () => t('Reads this note with a voice of the system. Nothing is downloaded.'),
  'Ask an AI instead': () => t('Opens the panel of the assistants, when the note is not enough. The helper never calls a server.'),
  'Flag name': () => t('The name of the flag in the windows that read it. Name it after what happened: the mage owes you a favour will still mean something in a month.'),
  'Holds': () => t('What the flag keeps: yes or no, a number, a word. Changing the kind keeps the values already written.'),
  'Starts as': () => t('The value a new game begins with. A flag born true says that something happened before the first screen.'),
  'The flag': () => t('What the condition asks about: a flag, or a quest in one of its states.'),
  'The state': () => t('The state the quest must be in. Not offered yet is the state before anybody hands it out.'),
  'How it compares': () => t('Equal, different, at least, at most. The last two want a number.'),
  'How it changes': () => t('Set writes over the value, add counts up and down, clear wipes it.'),
  'The value': () => t('The value compared or written, typed the way the flag holds it. Two words that differ by a capital letter are two words.'),
  'All or any': () => t('With more than one test: all of them must hold, or one is enough.'),
  'The answer': () => t('What the player says. Keep it short: three answers share the width of the box.'),
  'The answer goes to': () => t('The node this answer jumps to. Empty closes the conversation.'),
  'Then it goes to': () => t('Where the conversation goes when there is nothing to answer. Empty closes it. A node that goes nowhere and asks nothing is a dead end.'),
  'Only once': () => t('The answer disappears once it has been taken. Use it when an answer gives something.'),
  'The step': () => t('What happens to the quest: offer it, tick its next step, close it.'),
  'What changes': () => t('The kind of change: a flag, an item, a quest, a cutscene, money. With nothing here the answer only moves the conversation on.'),
  'The item': () => t('Which item of the world. The list is the bag, and the bag is written in the window of the items.'),
  'How many': () => t('How many of it. One is usual; more is a stack, for what a shop would sell.'),
  'The quest': () => t('The quest this answer touches. It must already have its giver and its steps.'),
  'The cutscene': () => t('The cutscene that plays here. It takes the screen for a moment: use it for something worth stopping the conversation for.'),
  'The coin': () => t('Which purse. With two currencies the game never mixes them.'),
  'How much': () => t('How many coins appear or vanish. A purse never goes below zero, so a price that cannot be paid does not go through.'),
  'The chain': () => t('The thread of the story this card belongs to. A thread is a name and a colour.'),
  'Only what changes something': () => t('Hides the cards where nothing happens, to leave the choices that matter.'),
  'Show what a player could still reach': () => t('A value to pretend a flag has. The map then fades every card a player could no longer reach.'),
  'The name of the thread': () => t('The name of this thread on the map and on the cards. Two threads want colours that stay apart.'),
  'Columns': () => t('How wide the map is, in cells. A cell is sixteen pixels.'),
  'Rows': () => t('How tall the map is, in cells, from the top edge down. A cell is sixteen pixels, the size of one tile.'),
  'Default transition': () => t('The transition a scene uses when it does not choose one. A portal can choose its own.'),
  'Which scene': () => t('The scene a portal opens into. The scene it stands in makes a stair or a corridor.'),
  'The game starts with a menu': () => t('Whether a new game opens on a menu with new game and continue. Off, Play drops the player straight into the world.'),
  'The size of the first scene': () => t('How big the first scene is: one screen, a scene to walk about in, or a wide one. It can be resized later.'),
  'Doll': () => t('The recipe of a body: sex, skin, hair, clothes and colours. The maker draws it, so it weighs nothing in the project.'),
  'Hero builder': () => t('Whether the player builds the hero before the game begins. Off, the hero of the world is used.'),
  'Picture': () => t('A PNG from the folder of the project, fitted into the box. A big picture is reduced, not stretched.'),
  'Title logo': () => t('A picture to wear instead of the written name. Empty uses the name of the game.'),
  'Finish of the screen': () => t('The palette and the dithering of the whole picture. It changes what a player sees, not what the game does.'),
  'Fit': () => t('Frames the notes this track already holds, so nothing stays outside the window.'),
  'Ride': () => t('Whether the hero can get on this one with the action key. A mount is a character of its own.'),
  'Ride speed': () => t('How fast the hero moves on it, in walking paces: two is twice as fast.'),
  'Ride floats': () => t('Whether it goes on water and nowhere else: a boat yes, a horse no.'),
  'Appearance': () =>
    t('Where the look of this person comes from: the drawing that ships with the maker, or a body built here from parts.'),
  'Body': () =>
    t('The frame of the body: shoulders, hips, or neither. The letter travels with the project; the drawing is what it means.'),
  'Skin': () =>
    t('The colour of the skin, from the palette of the project. At this size a face is one flat colour.'),
  'Hair': () =>
    t('The shape of the hair, drawn on the head pixel by pixel, so it turns with the person.'),
  'Hair colour': () =>
    t('The colour of the hair. Two people with the same head are told apart by this and by what they wear.'),
  'What covers the body': () =>
    t('The top: a shirt, a robe, a jacket, nothing. It is drawn on the body, so the arms move under it.'),
  'What covers the legs': () =>
    t('The legs: trousers, a skirt, a robe. The walk is drawn frame by frame, so the cloth moves with the steps.'),
  'The colour of the garment': () =>
    t('The colour of the top, from the palette of the project.'),
  'The colour of the trousers': () =>
    t('The colour of the legs, from the palette of the project.'),
  'The scene the game opens on': () =>
    t('The scene a new game opens on: the title with its logo and its menu. Empty drops the player straight into the world.'),
  'After a new game': () =>
    t('The scene that plays after New game and before the world: the logos, the story, the setup. Empty goes straight in.'),
  'The title of the menu': () =>
    t('What the title screen wears: the name typed in the font of the game, or a PNG from the pictures of the project.'),
  'The first scene': () =>
    t('How big the first scene of a new project is. One screen is a room; the wide ones are for a village. Any scene can be resized later.'),
  'How the day goes by': () =>
    t('What the hour follows: nothing (always day), the clock of the machine, or a clock of the game that turns a whole day in the seconds you choose.'),
  'The hour a new game starts at': () =>
    t('The hour of the first morning. With a clock on, the light and the phase of the day start from here.'),
  'Seconds for a whole day': () =>
    t('How long a whole day lasts on the clock of the game. Ninety seconds is a short day; ten minutes is a slow one.'),
  'Change the light with the hour': () =>
    t('Whether the screen takes the colour of the hour: a cold blue at night, a warm one at dusk.'),
  'Health': () =>
    t('Whether the hero can be hurt. Without hearts nothing kills, and a fight is something to win, not to survive.'),
  'How many hearts': () =>
    t('How much the hero takes before falling. Three is the classic; nine is a long game.'),
  'What happens': () =>
    t('The kind of step: words, a card, a picture, a fade, a shake, a person moving or appearing, a song, a pause. The fields under it change with it.'),
  'Name on the box': () =>
    t('The name on the dialogue box while these lines are up. Empty shows the lines with no name on them.'),
  'What is said': () =>
    t('The lines of this step, one per line. The box wraps a long line, but a short one reads better in a game.'),
  'The words on the card': () =>
    t('The words of this card, drawn in the title font. A few words: it is a title, not a paragraph.'),
  'Seconds': () =>
    t('How long this step lasts. A tenth of a second is the smallest the window writes.'),
  'How it fills the frame': () =>
    t('Contain keeps the whole picture inside the frame; cover fills the frame and cuts the edges. A logo wants contain.'),
  'Colour': () =>
    t('The colour the screen goes to: black for a cut, white for a flash.'),
  'How dark': () =>
    t('From 0 to 10. Ten is a solid screen; five is a wash you can still see through.'),
  'Strength': () =>
    t('How hard the screen shakes, one to eight. Past four the picture stops being readable.'),
  'Effect': () =>
    t('How the person arrives or leaves: a fade, a slide from one side, a grow, a shrink. It is a step of the cutscene, not a sprite.'),
  'Towards': () =>
    t('The direction the person faces when the step ends.'),
  'Column': () =>
    t('The column of the cell, counted from the left of the scene: 0 is the first.'),
  'Row': () =>
    t('The row of the cell, counted from the top of the scene: 0 is the first.'),
  'Who': () =>
    t('The person this step is about. Only the people of the open scene are offered: a step cannot reach into another scene.'),
  'Which song': () =>
    t('The song this step starts. Silence stops whatever is playing.'),
  'Looking': () =>
    t('The direction the arrival faces. A door that puts you facing a wall reads wrong.'),
  'What kind of scene': () =>
    t('What the scene is for: a place to walk in, a title, a cutscene, a battle. The fields under it change with it.'),
  'Transition of the scene': () =>
    t('How this scene comes in from the one before. Empty uses the default of the project; a portal can choose its own.'),
  'Transition': () =>
    t('How the change looks: a fade, a wipe, a curtain, nothing. Empty uses the default of the project.'),
  'Scene on arrival': () =>
    t('The cutscene that plays when the player arrives, before they can move. Empty arrives straight into the walk.'),
  'Kind of way out': () =>
    t('What this door is: a door, a stair, a cave, a tunnel, a lift, a teleport, a train, a ship. Each kind has its own sprite and its own way of working.'),
  'Continues into': () =>
    t('The room this path continues into. The path comes out of the opposite border, at the same height, so it reads as one road.'),
  'What kind of errand': () =>
    t('The shape of the errand: fetch, find, talk, fight, deliver. The fields below follow it and the checks know what it needs.'),
  'Who gives it': () =>
    t('The person who hands out the quest. The offer is written in their conversation.'),
  'Who it is about': () =>
    t('Who the errand is about: who to find, to talk to, or to beat. It cannot be the giver.'),
  'Which thing': () =>
    t('The item the errand asks for. It must already exist in the bag window.'),
  'What they give': () =>
    t('What the giver hands over at the end: an item, some coins, or nothing. Nothing is an errand that only opens a door.'),
  'Looks like': () =>
    t('The drawing of this item in the bag: a potion, a key, a letter, a gem, a leaf, a ring. The maker draws them; nothing to import.'),
  'Where it lives': () =>
    t('The pocket of the bag that holds it. Quest items take no space and cannot be dropped.'),
  'When used': () =>
    t('What the action key does with it from the bag: heal, say something, or nothing. Nothing here is honest for a key used at a door.'),
  'How many at the start': () =>
    t('How many are in the bag when a new game begins. Zero means the world has to give it.'),
  'What it says': () =>
    t('What the hero says when the item is used. One line, and a second one for what happens next.'),
  'Symbol': () =>
    t('The sign beside the amount, one or two characters: a coin, a gem, a ticket.'),
  'How it looks': () =>
    t('The shape of the bag: a plain list, a shelf of boxes, or pockets with a count on each.'),
  'How many kinds fit': () =>
    t('How many kinds of thing the bag holds, not how many of each. Quest items have a pocket of their own.'),
  'The name of the scene': () =>
    t('The name in the bar above the map, in the lists of portals and in the checks.'),
  'The name of the coin': () =>
    t('The name of this currency in the bag, in the checks and in what an answer gives.'),
  'The name of the quest': () =>
    t('The name in the journal and in the quest list: what the giver calls it.'),
  'How many coins at the start': () =>
    t('How many of these the purse holds when a new game begins.'),
}

const OPTION_HELP: Record<string, () => string> = {

  'When the hero walks into water|walk': () => t('The hero walks over water as over grass. Right for a map that is not about water.'),
  'When the hero walks into water|swim': () => t('The hero swims. It needs a second sprite of the hero in the water.'),
  'When the hero walks into water|block': () => t('The hero stops at the shoreline. Nothing is said.'),
  'When the hero walks into water|warn': () => t('The hero stops at the shoreline, and the action key says one line you write.'),
  'When the hero walks into water|drown': () => t('The hero drowns and comes back where the rule says. Pair it with hearts and a place to respawn.'),
  'Health|none': () => t('Nothing can hurt the hero. There can still be fights, but nobody dies.'),
  'Health|hearts': () => t('Hearts, damage and death. The world needs a place to come back to.'),
  'After a drowning or a death|start': () => t('A fall sends the hero back to the room where the game began.'),
  'After a drowning or a death|safe': () => t('A fall sends the hero back to the last dry ground.'),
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

  // Both halves are sentences, so they meet on a space and not on a colon.
  if (known && fromOption) return `${known} ${fromOption()}`
  if (known && fromCombat) return `${known} ${fromCombat}`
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
    : t('No note on this one. The checks or an AI may know more.')
}

/** What it said last, and when: the same line twice in a breath is one line. */
let lastLine = ''
let lastWhen = 0

/**
 * Says something, and reads it aloud if the maker asked for that. A click on a
 * result focuses the field, and the focus says the same note: the guard here is
 * what keeps the helper from repeating itself and the voice from reading it
 * twice.
 */
function say(text: string, aloud = false): void {
  const line = node<HTMLParagraphElement>('mascot-text')
  line.textContent = text
  const now = Date.now()
  const repeated = text === lastLine && now - lastWhen < 1200
  lastLine = text
  lastWhen = now
  if (repeated) return
  if (aloud || prefs?.speak) speak(text)
}

/**
 * The maker has touched something: until then the helper greets and waits. The
 * window opens with a field already focused, and a note nobody asked for reads
 * like an interruption.
 */
let touched = false

function markTouched(): void {
  touched = true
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
  /** Where it lives: the window, the bar, the scene. Two readings, told apart. */
  where?: string
  control?: HTMLElement
  name?: string
  placeId?: string
  /** A tab of the bar of views: clicking it opens that view. */
  tab?: HTMLElement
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

/** The window a control lives in, named the way the bar of views names it. */
function whereOf(control: HTMLElement): string {
  const view = control.closest<HTMLElement>('.view[data-view]')?.dataset.view
  if (view) {
    const tab = document.querySelector<HTMLElement>(`.view-tab[data-view="${view}"]`)
    const label = (tab?.textContent ?? '').trim()
    if (label) return label
  }
  const overlay = control.closest<HTMLElement>('.overlay')
  const title = overlay?.querySelector('h2, h3')?.textContent?.trim()
  return title ?? ''
}

/**
 * What a search may find: fields you type in or choose from, and nothing else.
 * A button is an action — "Delete the scene" is a button — and a helper that puts
 * one in a list called results is a helper that deletes a scene when somebody
 * means to read about it. The windows of the bar are offered apart, by name.
 */
function searchable(): HTMLElement[] {
  const all = Array.from(document.querySelectorAll<HTMLElement>('input, select, textarea'))
  return all.filter((control) => {
    if (control.closest('.mascot')) return false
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
    hits.push({ label, where: whereOf(control), control, rank: rankOf(control) })
  }
  // A scene, and a window of the application: this is what makes the helper a
  // way of moving about and not only a glossary. The names come from the project
  // and from the bar, so they are the names on screen.
  const sites = new Set<string>()
  for (const place of handlers?.places() ?? []) {
    if (!words.every((word) => place.name.toLowerCase().includes(word))) continue
    const key = `${t('Scene')}|${place.name}`
    if (sites.has(key)) continue
    sites.add(key)
    hits.push({ label: place.name, where: t('Scene'), placeId: place.id, rank: 3 })
  }
  for (const tab of document.querySelectorAll<HTMLElement>('.view-tab[data-view]')) {
    const label = (tab.textContent ?? '').trim()
    if (!label) continue
    const haystack = `${label} ${tab.dataset.view ?? ''}`.toLowerCase()
    if (!words.every((word) => haystack.includes(word))) continue
    const key = `${t('View')}|${label}`
    if (sites.has(key)) continue
    sites.add(key)
    hits.push({ label, where: t('View'), tab, rank: 4 })
  }
  // A field of the project first, then where to go; a button last. Never press
  // anything that changes the world.
  hits.sort((a, b) => a.rank - b.rank || a.label.localeCompare(b.label))
  return hits.slice(0, 7)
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
    if (hit.where) {
      const hint = document.createElement('span')
      hint.className = 'mascot-where'
      hint.textContent = hit.where
      button.append(hint)
    }
    button.addEventListener('click', () => {
      if (hit.placeId) {
        handlers?.goPlace(hit.placeId)
        say(t('Opened: {name}.', { name: hit.label }))
        return
      }
      if (hit.tab) {
        hit.tab.click()
        say(t('Opened: {name}.', { name: hit.label }))
        return
      }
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

  // What is wrong with the project: the same list the checks window shows, the
  // errors first, the first three here and a way to the rest. The helper does not
  // fix anything — it points, which is what a helper is for.
  node('mascot-check').addEventListener('click', () => {
    const list = node<HTMLUListElement>('mascot-hits')
    list.replaceChildren()
    // The box of the search is emptied: what is under it now is not a result of
    // the word that is still written there.
    node<HTMLInputElement>('mascot-ask').value = ''
    const issues = (handlers?.issues() ?? [])
      .slice()
      .sort((a, b) => Number(b.error) - Number(a.error))
    if (!issues.length) {
      say(t('Nothing is wrong with this project.'))
      return
    }
    say(
      issues.length === 1
        ? t('One thing to look at.')
        : t('{count} things to look at.', { count: issues.length })
    )
    const line = (text: string, error: boolean): void => {
      const item = document.createElement('li')
      const button = document.createElement('button')
      button.type = 'button'
      button.className = `mascot-hit${error ? ' error' : ''}`
      button.textContent = text
      button.addEventListener('click', () => handlers?.openChecks())
      item.append(button)
      list.append(item)
    }
    for (const issue of issues.slice(0, 3)) line(issue.text, issue.error)
    if (issues.length > 3) {
      line(t('And {count} more: open the checks.', { count: issues.length - 3 }), false)
    }
  })

  const ask = node<HTMLInputElement>('mascot-ask')
  const run = (): void => {
    const hits = search(ask.value)
    drawHits(hits)
    if (ask.value.trim() && !hits.length) {
      say(t('Nothing goes by that name. A shorter word finds more.'))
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
    if (!touched || !target) return
    if (target.closest('.mascot')) return
    if (!(target instanceof HTMLInputElement || target instanceof HTMLSelectElement)) return
    if (target.type === 'file') return
    say(explain(target))
  })

  // A click or a key is the moment the maker starts working: from here on the
  // helper follows whatever is focused.
  document.addEventListener('pointerdown', markTouched, { capture: true })
  document.addEventListener('keydown', markTouched, { capture: true })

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
          'A field, a scene, a window: say the name and I take you there. Touch a field and I tell you what it is for.'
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
