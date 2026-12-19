// Reads the phrases out of the source and writes the English catalogue.
//
//   node scripts/i18n-extract.mjs           (writes locales/en.xml and the module)
//   node scripts/i18n-extract.mjs --check   (writes nothing, exits 1 if out of date)
//
// The English sentence is the key of every entry, so gathering them is a matter
// of finding the calls: nothing is invented here, and a phrase that leaves the
// code leaves the catalogue the next time this runs.
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const SRC = join(ROOT, 'src')
const LOCALES = join(ROOT, 'locales')
const MODULE = join(SRC, 'shared', 'locales-data.ts')

const checkOnly = process.argv.includes('--check')

/**
 * The files whose phrases a player reads, in the game and not in the window.
 * render.ts draws every screen of the game — the battle, the bag, the menu,
 * the title and the maker of heroes — so its phrases are the game's too.
 */
const GAME_FILES = ['game.ts', 'export-html.ts', 'fight.ts', 'menu.ts', 'render.ts']

async function walk(dir) {
  const found = []
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) found.push(...(await walk(path)))
    else if (entry.name.endsWith('.ts') && !entry.name.endsWith('.d.ts')) found.push(path)
  }
  return found
}

/**
 * The phrases of one file: every `t('...')` and `t("...")` written by hand.
 *
 * A phrase built at run time — `t(someName)` — cannot be found this way, and it is
 * not lost: the names it may hold are the tables of characters, portals, grounds
 * and control keys, which are gathered below from their own lists.
 */
function phrasesOf(text) {
  const found = []
  const call = /\bt\(\s*(['"])((?:\\[\s\S]|(?!\1)[^\\])*?)\1/g
  for (const match of text.matchAll(call)) {
    const phrase = match[2]
      .replace(/\\n/g, '\n')
      .replace(/\\'/g, "'")
      .replace(/\\"/g, '"')
      .replace(/\\\\/g, '\\')
    if (phrase.trim()) found.push(phrase)
  }
  return found
}

/** The names the tables hold, read out of the lines that declare them. */
function tableNamesOf(text) {
  const found = []
  for (const match of text.matchAll(/^\s*name:\s*'((?:[^'\\]|\\.)*)'/gm)) {
    if (match[1].trim()) found.push(match[1].replace(/\\'/g, "'"))
  }
  return found
}

/**
 * The phrases of the page itself.
 *
 * The window is written once, in HTML, and swept at boot by `translatePage`: the
 * text of a marked element, its title, its placeholder. Those are the last phrases
 * of the window that are not in a `.ts` file, and they have to be here too, because
 * a title nobody extracted is a title nobody can translate.
 */
function pagePhrasesOf(html) {
  const found = []
  // A lookahead, not a consumed `<`: the text of one element must not eat the tag
  // that follows it, or the phrase of the next element is never seen.
  const tag = /<([a-zA-Z0-9]+)([^>]*)>([^<]*)(?=<)/g
  for (const match of html.matchAll(tag)) {
    if (!/\bdata-i18n\b/.test(match[2])) continue
    const text = match[3].replace(/\s+/g, ' ').trim()
    if (text) found.push(text)
  }
  for (const match of html.matchAll(/data-i18n-title[^>]*?\stitle="([^"]*)"/g)) {
    if (match[1].trim()) found.push(match[1])
  }
  for (const match of html.matchAll(/data-i18n-placeholder[^>]*?\splaceholder="([^"]*)"/g)) {
    if (match[1].trim()) found.push(match[1])
  }
  return found
}

function xmlEscape(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

const files = await walk(SRC)
const editorKeys = new Map()
const gameKeys = new Map()
for (const path of files) {
  const relativePath = relative(SRC, path).split(sep).join('/')
  // The reader and the catalogue itself talk about phrases; they do not show any.
  if (relativePath === 'shared/locales.ts' || relativePath === 'shared/locales-data.ts') continue
  const text = await readFile(path, 'utf8')
  const isGame = !relativePath.startsWith('renderer/') && GAME_FILES.includes(path.split(sep).pop())
  const target = isGame ? gameKeys : editorKeys
  const where = relativePath.startsWith('renderer/') ? 'the window of the workshop' : relativePath
  for (const phrase of phrasesOf(text)) if (!target.has(phrase)) target.set(phrase, where)
  // The tables of names are what `t(variable)` reaches: they belong to the window,
  // which is where a maker picks one.
  for (const name of tableNamesOf(text)) if (!editorKeys.has(name)) editorKeys.set(name, where)
}

// The page of the window, swept at boot like the panels are: its phrases are the
// chrome of the program and the words of the first screen.
const pageHtml = await readFile(join(SRC, 'renderer', 'index.html'), 'utf8')
for (const phrase of pagePhrasesOf(pageHtml)) {
  if (!editorKeys.has(phrase)) editorKeys.set(phrase, 'the page of the window')
}

const GLOSSARY = [
  ['scene', 'the map the maker paints, and the place the hero walks in'],
  ['cutscene', 'a scene of kind Story, Battle or Title: what happens while the player watches'],
  ['errand', 'a quest: the thing somebody asks of the player'],
  ['chapter', 'a stretch of the story, with a place and a goal'],
  ['ground', 'one cell of terrain: grass, water, roof'],
  ['character', 'a person, an animal or an object standing on the map'],
  ['card', 'the panel that describes the thing picked, on the right'],
  ['maker', 'the person using this program'],
  ['workshop', 'this program, as opposed to the game it makes']
]

function entryLines(keys) {
  return [...keys.entries()]
    .sort((a, b) => (a[0] < b[0] ? -1 : 1))
    .map(([key, where]) => `    <entry key="${xmlEscape(key)}" where="${xmlEscape(where)}"></entry>`)
}

const english = [
  '<?xml version="1.0" encoding="utf-8"?>',
  '<locale code="en" name="English">',
  '  <!-- The dictionary of the workshop: written by scripts/i18n-extract.mjs from',
  '       the calls in the code, so nothing here is typed twice. The key is the',
  '       English text: a phrase found by its own words needs no id. -->',
  '  <glossary>',
  ...GLOSSARY.map(([key, text]) => `    <term key="${key}">${xmlEscape(text)}</term>`),
  '  </glossary>',
  '  <section name="editor">',
  ...entryLines(editorKeys),
  '  </section>',
  '  <section name="game">',
  ...entryLines(gameKeys),
  '  </section>',
  '</locale>',
  ''
].join('\n')

/**
 * The module the program reads at run time: every language in `locales/`, text and
 * all. It is written here rather than imported from the folder because a page
 * served in a browser cannot open one, and because one list for the desktop window
 * and for the browser is one list to trust.
 */
async function shippedModule() {
  const names = (await readdir(LOCALES)).filter((name) => name.endsWith('.xml')).sort()
  const rows = []
  for (const name of names) {
    const xml = await readFile(join(LOCALES, name), 'utf8')
    const head = xml.match(/<locale\b[^>]*>/)
    const code = head?.[0].match(/\scode\s*=\s*"([^"]*)"/)?.[1] ?? name.replace('.xml', '')
    const title = head?.[0].match(/\sname\s*=\s*"([^"]*)"/)?.[1] ?? code
    rows.push({ code, name: title, xml })
  }
  return [
    '// The languages the program brings with it: written by scripts/i18n-extract.mjs',
    '// from the files in locales/, which are the ones a person translates. Do not',
    '// edit by hand: it is a copy, and the copy is what runs.',
    '',
    'export interface ShippedLocale {',
    '  code: string',
    '  /** The name of the language in itself. */',
    '  name: string',
    '  /** Its file, character for character. */',
    '  xml: string',
    '}',
    '',
    'export const SHIPPED_LOCALES: ShippedLocale[] = [',
    ...rows.map(
      (row) =>
        `  { code: ${JSON.stringify(row.code)}, name: ${JSON.stringify(row.name)}, xml: ${JSON.stringify(row.xml)} },`
    ),
    ']',
    ''
  ].join('\n')
}

// The line endings are the ones Git hands the working copy, and they are not part
// of the question: a file of translations is the same file with CRLF on Windows.
// A carriage return is not part of the question: Git hands the working copy
// either ending, and the file of translations is the same file both ways.
const same = (text) => (text || '').split(String.fromCharCode(13)).join('')
const previous = same(await readFile(join(LOCALES, 'en.xml'), 'utf8').catch(() => ''))
const moduleBefore = same(await readFile(MODULE, 'utf8').catch(() => ''))

// The English file is written first: the module is a copy of what is on the disk,
// and a copy taken before the writing is a copy of the file of yesterday.
if (!checkOnly) await writeFile(join(LOCALES, 'en.xml'), english)
const moduleText = await shippedModule()

if (checkOnly) {
  if (previous !== english) {
    console.error('locales/en.xml is out of date: run npm run i18n:extract')
    process.exit(1)
  }
  if (moduleBefore !== same(moduleText)) {
    console.error('src/shared/locales-data.ts is out of date: run npm run i18n:extract')
    process.exit(1)
  }
  console.log(`locales/en.xml is up to date: ${editorKeys.size} editor, ${gameKeys.size} game`)
  process.exit(0)
}

await writeFile(MODULE, moduleText)
console.log(`locales/en.xml: ${editorKeys.size} editor, ${gameKeys.size} game`)
