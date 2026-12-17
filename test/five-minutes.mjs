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

const clickText = (scope, pattern, label = pattern) =>
  act(`click ${label}`, async () => {
    const ok = await page.evaluate(
      ([where, text]) => {
        const found = [...document.querySelectorAll(where)].find((one) =>
          new RegExp(text, 'i').test(one.textContent || '')
        )
        if (!found) return false
        found.click()
        return true
      },
      [scope, pattern]
    )
    if (!ok) throw new Error(`nothing matching ${pattern} in ${scope}`)
  })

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
await click('#welcome-create', 'Start (the name and the size as they come)')

// The mushrooms and the money have to exist before an errand can name them.
// This is the Bag tab: two thousand clicks away from the map, and today the
// first place the promise of one line of Italian breaks.
await click('#bag', 'the Bag tab')
await clickText('#bag-body button', '^Add an item$', 'Add an item')
await typeInto('.item-card input[type="text"]', 'Funghi', 'the item name')
await act('tick the money box', async () => {
  await page.evaluate(() => {
    const box = document.querySelector('#bag-body input[type="checkbox"]')
    box.click()
  })
})
await clickText('#bag-body button', 'Add a kind of coin', 'Add a kind of coin')
await typeInto('.currency-card input[type="text"]', 'Monete', 'the coin name')
// Back to the map: the palette lives in the Scene view, and the Bag is a room of
// its own, so leaving it is a step of its own.
await click('.view[data-view=bag] .view-back', 'Back to the scene')

// Somebody to ask for them.
await click('#character-new', 'New character')
await click('.steps-kinds .character[data-kind="farmer"]', 'a farmer')
await clickText('#steps-body .steps-foot button', '^Next$', 'Next (the look)')
await clickText('#steps-body .steps-foot button', '^Next$', 'Next (what they say)')
await clickText('#steps-body .steps-foot button', '^Done$', 'Done (where they stand)')

// The errand. The line is what the tab offers first, so it is tried first.
await click('#quests', 'the Quests tab')
await typeInto('#quest-body .triple input', 'Porta 3 funghi a Nonna -> 10 monete', 'the errand line')
const lineProblems = await page.evaluate(() =>
  [...document.querySelectorAll('#quest-body .quest-preview .error')].map((one) => one.textContent)
)
// It cannot be made from the line today — an item that was just made is found,
// but "Nonna" is not a name this world has. The panel is the way that works.
await clickText('#quest-body button', 'New quest', 'New quest (the panel)')
const panel = await page.evaluate(() => ({
  open: !document.getElementById('quest-wizard-overlay').classList.contains('hidden'),
  fields: [...document.querySelectorAll('#quest-wizard-body [data-field]')].map(
    (one) => one.dataset.field
  )
}))
await typeInto('#quest-wizard-body [data-field="How many"]', '3', 'how many mushrooms')
await act('choose the reward', async () => {
  await page.selectOption('#quest-wizard-body [data-field="What they give"]', { label: 'Coins: Monete' })
})
// Two fields are called "How many": the first counts the mushrooms, the last
// one counts the coins.
await act('type into how many coins', async () => {
  await page.evaluate(() => {
    const all = [...document.querySelectorAll('#quest-wizard-body [data-field="How many"]')]
    const box = all[all.length - 1]
    box.value = '10'
    box.dispatchEvent(new Event('change', { bubbles: true }))
  })
})
await click('#quest-wizard-body .row.end button.primary', 'Make the quest')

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
  panelFields: panel.fields,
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
