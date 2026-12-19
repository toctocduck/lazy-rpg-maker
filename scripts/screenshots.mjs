// The pictures the README shows, drawn again from the editor itself.
//
//   node scripts/screenshots.mjs
//
// It serves the built web renderer — build first, `node scripts/copia-runtime-web.mjs`
// copies the runtime in — drives it at the size the pictures are read at, and
// writes screenshots/editor.png, screenshots/quests.png, screenshots/chapters.png,
// screenshots/play.png and the three desks of the manual: screenshots/desk-panels.png
// and screenshots/desk-minimal.png (the column is editor.png). It also writes
// screenshots/tiles.png, the board of the grounds (scripts/tiles-board.mjs).
// Nothing here is mocked: the village is the one the button opens, and the errand
// is read from the one line the picture shows.
import { createServer } from 'node:http'
import { mkdir, readFile } from 'node:fs/promises'
import { join, extname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

import { writeTileBoard } from './tiles-board.mjs'

const ROOT = fileURLToPath(new URL('../out/renderer', import.meta.url))
const OUT = fileURLToPath(new URL('../screenshots', import.meta.url))
const MIME = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.json': 'application/json'
}

const server = createServer(async (req, res) => {
  try {
    const path = req.url === '/' ? '/index.html' : req.url.split('?')[0]
    const body = await readFile(join(ROOT, path))
    res.writeHead(200, { 'content-type': MIME[extname(path)] ?? 'application/octet-stream' })
    res.end(body)
  } catch {
    res.writeHead(404)
    res.end('nope')
  }
})
await new Promise((resolve) => server.listen(0, resolve))
const port = server.address().port

await mkdir(OUT, { recursive: true })

const browser = await chromium.launch()
const page = await browser.newPage({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 1
})
const errors = []
page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`))
page.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(`console: ${msg.text()}`)
})

// The program, opened the way a person opens it: the splash, the start window,
// then the village that is already made.
await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'networkidle' })
await page.waitForTimeout(1400)
await page.click('#splash-overlay')
await page.waitForTimeout(800)
await page.evaluate(() => document.getElementById('start-overlay')?.classList.add('hidden'))
await page.click('#web-menu')
await page.waitForTimeout(300)
await page.click('#web-menu-panel button[data-action="example-village"]')
await page.waitForTimeout(1600)

const shot = async (name) => {
  // A toast says what has just happened; a picture says what the program is.
  // Every photograph is taken without one, whatever was said a moment before.
  await page.evaluate(() => document.getElementById('toast')?.classList.add('hidden'))
  await page.waitForTimeout(140)
  await page.screenshot({ path: join(OUT, name), scale: 'css' })
  const size = await page.evaluate(() => `${window.innerWidth}x${window.innerHeight}`)
  return { name, size }
}

// The editor: the map, the two buttons that matter, nothing selected.
const editor = await shot('editor.png')

// The three desks the Preferences offer (§21): the column the picture above
// already shows, the panels out as windows over the map, and the map alone with
// the palette a press away. The choice is made the way a person makes it, in the
// window, and put back to the column before the pictures that follow.
const desk = async (layout, picture) => {
  await page.click('#prefs')
  await page.waitForTimeout(300)
  await page.evaluate((wanted) => {
    const select = document.getElementById('prefs-layout')
    select.value = wanted
    select.dispatchEvent(new Event('change', { bubbles: true }))
  }, layout)
  await page.waitForTimeout(800)
  await page.click('#prefs-close')
  await page.waitForTimeout(500)
  await page.evaluate(() => document.getElementById('toast')?.classList.add('hidden'))
  await page.waitForTimeout(200)
  if (!picture) return null
  if (layout === 'minimal') {
    await page.click('#palette-toggle')
    await page.waitForTimeout(500)
  }
  return shot(`desk-${layout}.png`)
}
const desks = [await desk('panels', true), await desk('minimal', true)]
await desk('column', false)

// The errands: one line, and the errand it already says it will make. The line
// names things this village has — the key the chest gives, the mage, gold — so
// the picture shows a sentence the program agreed with, not a complaint.
const line = '1 Old key to Mage -> 20 Gold'
await page.click('#quests')
await page.waitForTimeout(500)
await page.selectOption('#quest-body .triple select', 'fetch')
await page.fill('#quest-body .triple input', line)
await page.evaluate(() =>
  document
    .querySelector('#quest-body .triple input')
    ?.dispatchEvent(new Event('input', { bubbles: true }))
)
await page.waitForTimeout(600)
// The toast said the village opened; the picture is about the line.
await page.evaluate(() => document.getElementById('toast')?.classList.add('hidden'))
await page.waitForTimeout(200)
const preview = await page.evaluate(() => ({
  text: document.querySelector('#quest-body .quest-preview')?.textContent ?? '',
  problems: document.querySelectorAll('#quest-body .quest-preview .error').length,
  notes: document.querySelectorAll('#quest-body .quest-preview .muted').length,
  ready: !document.querySelector('#quest-body .triple button')?.disabled
}))
const quests = await shot('quests.png')

// The chapters: the same world, written as the story it tells. The line names a
// place this village has and an errand it can make, so the pane under it is a
// promise and not a complaint.
await page.click('#more-views')
await page.waitForTimeout(300)
await page.evaluate(
  () =>
    [...document.querySelectorAll('[data-menu="open"] .context-item')]
      .find((one) => /Story/i.test(one.textContent))
      .click()
)
await page.waitForTimeout(700)
const chapterLine = 'The key in the chest @ The village: bring 1 Old key to Mage'
await page.fill('#trame-chapter-line', chapterLine)
await page.waitForTimeout(500)
// The toast said the village opened; the picture is about the line.
await page.evaluate(() => document.getElementById('toast')?.classList.add('hidden'))
await page.waitForTimeout(200)
const chapterRead = await page.evaluate(() => ({
  rows: [...document.querySelectorAll('#trame-chapter-preview .trame-row')].map((one) => one.textContent),
  problems: [...document.querySelectorAll('#trame-chapter-preview .trame-problems li')].map(
    (one) => one.textContent
  ),
  cards: document.querySelectorAll('.trame-chapters .trame-chain').length,
  make: !document.getElementById('trame-chapter-make').disabled
}))
const chapters = await shot('chapters.png')

// The game, played: the same village, the errand waiting in the journal. The
// title asks for a new game, and the press after it is the map's.
await page.click('#play')
await page.waitForTimeout(2000)
await page.evaluate(() => document.getElementById('play-overlay')?.click())
await page.keyboard.press('Enter')
await page.waitForTimeout(1400)
// The map is grass: if the screen is still the dark title card, a second press
// takes the same path a player's would.
const green = async () =>
  page.evaluate(() => {
    const canvas = document.getElementById('play-canvas')
    const ctx = canvas.getContext('2d')
    const frame = ctx.getImageData(0, 0, canvas.width, canvas.height)
    let grass = 0
    for (let index = 0; index < frame.data.length; index += 4 * 97) {
      const [red, one, blue] = [frame.data[index], frame.data[index + 1], frame.data[index + 2]]
      if (one > red + 20 && one > blue + 40) grass += 1
    }
    return grass
  })
if ((await green()) < 40) {
  await page.keyboard.press('Enter')
  await page.waitForTimeout(1400)
}
const playing = await page.evaluate(() => {
  const overlay = document.getElementById('play-overlay')
  return { open: !!overlay && !overlay.classList.contains('hidden') }
})
const play = await shot('play.png')

console.log('line:', line)
console.log('preview:', JSON.stringify(preview, null, 2))
console.log('chapterLine:', chapterLine)
console.log('chapterRead:', JSON.stringify(chapterRead, null, 2))
console.log('playing:', JSON.stringify(playing))
console.log('written:', JSON.stringify([editor, ...desks, quests, chapters, play], null, 2))
console.log('errors:', errors.length ? errors : 'none')

// The board of the grounds: every ground the palette holds at eight times its size,
// a field of four by four cells of each floor, and a room painted with the new ones.
// It is the picture to judge a sixteen pixel drawing by, and it is drawn by the
// program itself — see scripts/tiles-board.mjs.
const board = await writeTileBoard(browser)
console.log('board:', JSON.stringify(board))

await browser.close()
server.close()

const ok =
  errors.length === 0 &&
  board.errors.length === 0 &&
  preview.problems === 0 &&
  preview.notes === 0 &&
  preview.ready &&
  /20 Gold/.test(preview.text) &&
  chapterRead.problems.length === 0 &&
  chapterRead.make &&
  chapterRead.cards === 2 &&
  chapterRead.rows.some((row) => row.includes('The village')) &&
  // The row wears the label as the pane writes it: "Opens when" with a capital.
  chapterRead.rows.some((row) => /opens when/i.test(row)) &&
  chapterRead.rows.some((row) => /unlocks/i.test(row)) &&
  playing.open &&
  [editor, ...desks, quests, chapters, play].every((one) => one.size === '1440x900')
process.exit(ok ? 0 : 1)
