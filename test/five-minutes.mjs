// The five minutes, counted.
//
// One question, one number: how many things does a person who has read nothing
// have to do before a world has an errand and the game plays? Every action is
// counted, so a step that gets shorter shows up here as a smaller number.
//
//   node test/five-minutes.mjs
//
// It drives the built web editor, which is the same renderer the desktop app
// runs: build first (`node scripts/copia-runtime-web.mjs` does the copying).
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { join, extname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const ROOT = fileURLToPath(new URL('../out/renderer', import.meta.url))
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

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1320, height: 860 } })
const errors = []
page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`))
page.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(`console: ${msg.text()}`)
})

// ------------------------------- the counter ---------------------------------
// One counter for the whole walkthrough: a click, a typed word, a choice. What a
// person does with their hands.
let actions = 0
const log = []

const act = async (label, run) => {
  actions += 1
  log.push(`${String(actions).padStart(2)}. ${label}`)
  await run()
  await page.waitForTimeout(220)
}

const click = (selector, label = selector) =>
  act(`click ${label}`, () => page.click(selector))

/** Types into a field and lets the program hear it, the way a person's hands do. */
const typeInto = (selector, text, label = selector) =>
  act(`type into ${label}`, async () => {
    await page.fill(selector, text)
    await page.evaluate(
      ([sel]) => document.querySelector(sel)?.dispatchEvent(new Event('change', { bubbles: true })),
      [selector]
    )
  })

const boot = async () => {
  await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(1200)
  await click('#splash-overlay', 'the splash')
  await page.waitForTimeout(500)
}

const project = () =>
  page.evaluate(() => JSON.parse(window.localStorage.getItem('lazyrpg.autosave') || '{}'))

// ------------------------------- the walk -----------------------------------
// A world from nothing: an errand about mushrooms, paid in coins, and the game
// played. Nothing here reads a manual: it is all buttons, in the order a person
// meets them.
await boot()
await click('#start-new', 'New project')

// The errand, in one line: the mushrooms, the coins and Nonna are made from the
// sentence itself, where the words are, so the Bag tab is never opened.
await click('#quests', 'the Quests tab')
await typeInto('#quest-body .triple input', '3 mushrooms to Nonna -> 10 coins', 'the rest of the errand')
const lineProblems = await page.evaluate(() =>
  [...document.querySelectorAll('#quest-body .quest-preview .error')].map((one) => one.textContent)
)
const offers = await page.evaluate(() => ({
  buttons: document.querySelectorAll('#quest-body .quest-preview button').length,
  label: document.querySelector('#quest-body .quest-preview .quest-makes button')?.textContent ?? '',
  list: document.querySelector('#quest-body .quest-preview .quest-makes p')?.textContent ?? ''
}))
// Everything the line could not find, made in one click: the button says how
// many, and the line above it says which.
await click('#quest-body .quest-preview .quest-makes button', offers.label)
const afterMaking = await page.evaluate(() => ({
  problems: document.querySelectorAll('#quest-body .quest-preview .error').length,
  ready: !document.querySelector('#quest-body .triple button').disabled
}))
await act('press Enter in the errand line', async () => {
  await page.evaluate(`(() => {
    const input = document.querySelector('#quest-body .triple input')
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
  })()`)
})
await page.waitForTimeout(600)

// And play it.
await click('#play', 'Play')
await page.waitForTimeout(1200)
const playing = await page.evaluate(() => {
  const overlay = document.getElementById('game-overlay') || document.getElementById('play-overlay')
  return overlay ? !overlay.classList.contains('hidden') : null
})

// ------------------------------- the verdict --------------------------------
await page.waitForTimeout(600)
const draft = await project()
const quest = (draft.quests || [])[0] || null
const report = {
  actions,
  lineProblems,
  madeFromLine: afterMaking,
  offersToMake: offers,
  quest: quest && {
    kind: quest.kind,
    itemId: quest.itemId,
    count: quest.count,
    reward: quest.reward,
    offer: quest.offer.length,
    remind: quest.remind.length,
    done: quest.done.length
  },
  offers: draft.quests?.length ?? 0,
  playing,
  errors
}
console.log(log.join('\n'))
console.log('\nfive minutes:', JSON.stringify(report, null, 2))

await browser.close()
server.close()

const made =
  quest &&
  quest.kind === 'fetch' &&
  quest.itemId &&
  quest.count === 3 &&
  quest.reward &&
  quest.reward.currencyId &&
  quest.reward.count === 10 &&
  quest.offer.length > 0 &&
  quest.done.length > 0
process.exit(errors.length === 0 && made ? 0 : 1)
