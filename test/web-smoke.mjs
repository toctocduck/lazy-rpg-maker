// Smoke test: serve out/renderer, open the editor in headless Chromium, and
// check that it boots in web mode (web bridge installed, no page errors).
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { join, extname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const ROOT = fileURLToPath(new URL('../out/renderer', import.meta.url))
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff': 'font/woff', '.woff2': 'font/woff2', '.json': 'application/json' }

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

await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'networkidle' })
await page.waitForTimeout(1500)

// The splash comes first: it is up, it is not blank, and its line breathes.
const splash = await page.evaluate(() => {
  const overlay = document.getElementById('splash-overlay')
  const canvas = document.getElementById('splash')
  return {
    shown: !!overlay && !overlay.classList.contains('hidden'),
    bytes: canvas ? canvas.toDataURL().length : 0,
    startHidden: document.getElementById('start-overlay')?.classList.contains('hidden')
  }
})
const brightness = async () =>
  Number(
    await page.evaluate(() => {
      const canvas = document.getElementById('splash')
      const ctx = canvas.getContext('2d')
      // The whole frame: the title never moves, so any difference is the line
      // under it breathing.
      const frame = ctx.getImageData(0, 0, canvas.width, canvas.height)
      let sum = 0
      for (let index = 0; index < frame.data.length; index += 4) sum += frame.data[index]
      return sum
    })
  )
const firstFrame = await brightness()
await page.waitForTimeout(1100)
const secondFrame = await brightness()
console.log('splash:', JSON.stringify({ ...splash, firstFrame, secondFrame }, null, 2))
const splashOk = splash.shown && splash.startHidden && splash.bytes > 2000 && firstFrame !== secondFrame

// A click closes it, and the start window takes its place.
await page.click('#splash-overlay')
await page.waitForTimeout(700)
const afterSplash = await page.evaluate(() => ({
  splashHidden: document.getElementById('splash-overlay')?.classList.contains('hidden'),
  startShown: !document.getElementById('start-overlay')?.classList.contains('hidden')
}))
console.log('afterSplash:', JSON.stringify(afterSplash))

const report = await page.evaluate(() => ({
  hasLazy: typeof window.lazy !== 'undefined',
  hasMenu: typeof window.lazyMenu !== 'undefined',
  platform: window.lazy?.system.platform,
  webMenuVisible: !document.getElementById('web-menu')?.classList.contains('hidden'),
  canvasPresent: !!document.getElementById('map'),
  canvasSize: (() => { const c = document.getElementById('map'); return c ? `${c.width}x${c.height}` : 'none' })(),
  startShown: !document.getElementById('start-overlay')?.classList.contains('hidden'),
  startOffers: ['start-new', 'start-open', 'start-template'].filter((id) => !!document.getElementById(id)).length
}))
console.log('report:', JSON.stringify(report, null, 2))

// Exercise the web menu: open it, click "Open the lazy village".
await page.evaluate(() => document.getElementById("start-overlay").classList.add("hidden"))
await page.click("#web-menu")
await page.waitForTimeout(200)
const panelVisible = await page.evaluate(() => !document.getElementById('web-menu-panel').classList.contains('hidden'))
await page.click('#web-menu-panel button[data-action="example-village"]')
await page.waitForTimeout(1500)
const afterVillage = await page.evaluate(() => ({
  gameName: document.getElementById('game-name')?.value,
  autosave: window.localStorage.getItem('lazyrpg.autosave')?.slice(0, 60),
  toast: document.getElementById('toast-text')?.textContent
}))
console.log('panelVisible:', panelVisible)
console.log('afterVillage:', JSON.stringify(afterVillage, null, 2))

// The grip between the palette and the map: a drag widens the column, letting go
// writes the width into the preferences, and a double click gives the column back
// to the window.
const paletteBefore = await page.evaluate(() => {
  const palette = document.querySelector('.palette')
  const grip = document.getElementById('palette-grip')
  const box = grip ? grip.getBoundingClientRect() : null
  return {
    width: palette ? Math.round(palette.getBoundingClientRect().width) : 0,
    x: box ? box.left + box.width / 2 : 0,
    y: box ? box.top + box.height / 2 : 0
  }
})
await page.mouse.move(paletteBefore.x, paletteBefore.y)
await page.mouse.down()
await page.mouse.move(paletteBefore.x + 60, paletteBefore.y, { steps: 6 })
await page.mouse.up()
await page.waitForTimeout(300)
const paletteWider = await page.evaluate(() => ({
  width: Math.round(document.querySelector('.palette').getBoundingClientRect().width),
  pref: JSON.parse(window.localStorage.getItem('lazyrpg.prefs') || '{}').leftWidth ?? null,
  canvas: document.getElementById('map')?.clientWidth ?? 0
}))
await page.dblclick('#palette-grip')
await page.waitForTimeout(300)
const paletteReset = await page.evaluate(() => ({
  width: Math.round(document.querySelector('.palette').getBoundingClientRect().width),
  pref: JSON.parse(window.localStorage.getItem('lazyrpg.prefs') || '{}').leftWidth ?? null
}))
console.log('paletteBefore:', JSON.stringify(paletteBefore))
console.log('paletteWider:', JSON.stringify(paletteWider))
console.log('paletteReset:', JSON.stringify(paletteReset))
const paletteOk =
  paletteBefore.width > 100 &&
  paletteWider.width >= paletteBefore.width + 50 &&
  Math.abs(paletteWider.pref - paletteWider.width) <= 2 &&
  paletteWider.canvas > 100 &&
  paletteReset.pref === null &&
  Math.abs(paletteReset.width - paletteBefore.width) <= 2

// Make an errand the way a person does now: the Quests tab, the button, the
// archetype that is already chosen, the two answers that are already chosen, and
// one click. Everything the panel fills in is checked here.
await page.click('#quests')
await page.waitForTimeout(400)
// The view opens with the cursor in the line: the sentence is the whole errand,
// so the field is where a person starts typing.
const lineHasFocus = await page.evaluate(
  () => document.activeElement === document.querySelector('#quest-body .triple input')
)
console.log('lineHasFocus:', lineHasFocus)
// The workshop speaks English: the field and its hint show the English sentence,
// and no Italian verb leaks into what a person reads.
const shownField = await page.evaluate(() => ({
  placeholder: document.querySelector('#quest-body .triple input')?.placeholder ?? '',
  hint: document.querySelector('#quest-body .quest-preview')?.textContent ?? ''
}))
const italianVerb = /(porta|riporta|raccogli|consegna|uccidi|sconfiggi)/i
const speaksEnglish =
  !italianVerb.test(shownField.placeholder) && !italianVerb.test(shownField.hint)
console.log('shownField:', JSON.stringify(shownField))
const before = await page.evaluate(() => document.querySelectorAll('#quest-body .quest-card').length)
await page.evaluate(
  '[...document.querySelectorAll("#quest-body > button")].pop().click()'
)
await page.waitForTimeout(400)
const panel = JSON.parse(
  await page.evaluate(`JSON.stringify({
    open: !document.getElementById('quest-wizard-overlay').classList.contains('hidden'),
    kinds: document.querySelectorAll('#quest-wizard-body .quest-kinds button').length,
    fields: document.querySelectorAll('#quest-wizard-body .field').length,
    lines: [...document.querySelectorAll('#quest-wizard-body textarea')].every((one) => one.value.trim().length > 0),
    name: document.querySelector('#quest-wizard-body input[type=text]')?.value ?? ''
  })`)
)
await page.evaluate('document.querySelector("#quest-wizard-body .row.end button.primary").click()')
await page.waitForTimeout(600)
const afterQuest = await page.evaluate(`JSON.stringify({
  cards: document.querySelectorAll('#quest-body .quest-card').length,
  overlayHidden: document.getElementById('quest-wizard-overlay').classList.contains('hidden'),
  saved: JSON.parse(window.localStorage.getItem('lazyrpg.autosave') || '{}').quests?.length ?? 0
})`)
console.log('questPanel:', JSON.stringify(panel, null, 2))
console.log('afterQuest:', afterQuest)
const questOk =
  before === 1 &&
  panel.open &&
  panel.kinds === 5 &&
  panel.fields >= 4 &&
  panel.lines &&
  panel.name.length > 0 &&
  JSON.parse(afterQuest).cards === 2 &&
  JSON.parse(afterQuest).saved === 2

// The list of errands: five kinds, the delivery first, and the words after it
// make the sentence of that kind.
const kinds = await page.evaluate(() =>
  [...document.querySelectorAll('#quest-body .triple select option')].map((one) => one.textContent)
)
console.log('kinds:', JSON.stringify(kinds))
await page.selectOption('#quest-body .triple select', 'find')
await page.fill('#quest-body .triple input', '1 Potion -> 3 Gold')
await page.waitForTimeout(300)
const findState = await page.evaluate(() =>
  document.querySelector('#quest-body .quest-preview .small-text:not(.error):not(.muted)')
    ?.textContent ?? ''
)
console.log('findState:', findState)
const kindsOk =
  kinds.length === 5 &&
  kinds[0] === 'Bring' &&
  kinds.includes('Find') &&
  /^Find something/.test(findState) &&
  /3 G/.test(findState)
await page.selectOption('#quest-body .triple select', 'fetch')

// The shortest way: one line, read as it is typed, made with Enter.
const lineSel = '#quest-body .triple input'
await page.fill(lineSel, 'Bring 1 Potion to Mage -> 3 Gold')
await page.waitForTimeout(300)
const lineState = JSON.parse(
  await page.evaluate(`JSON.stringify({
    preview: document.querySelector('#quest-body .quest-preview')?.textContent ?? '',
    errors: document.querySelectorAll('#quest-body .quest-preview .error').length,
    ready: !document.querySelector('#quest-body .triple button').disabled
  })`)
)
await page.evaluate(`(() => {
  const input = document.querySelector('#quest-body .triple input')
  input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
})()`)
await page.waitForTimeout(800)
const afterLine = JSON.parse(
  await page.evaluate(`JSON.stringify({
    cards: document.querySelectorAll('#quest-body .quest-card').length,
    saved: JSON.parse(window.localStorage.getItem('lazyrpg.autosave') || '{}').quests?.length ?? 0
  })`)
)
// A line that names nothing this world has is refused, and says why.
await page.fill(lineSel, 'Compra il pane')
await page.waitForTimeout(300)
const refused = JSON.parse(
  await page.evaluate(`JSON.stringify({
    errors: [...document.querySelectorAll('#quest-body .quest-preview .error')].map((one) => one.textContent),
    ready: !document.querySelector('#quest-body .triple button').disabled
  })`)
)
console.log('lineState:', JSON.stringify(lineState, null, 2))
console.log('afterLine:', JSON.stringify(afterLine))
console.log('refused:', JSON.stringify(refused))
const lineOk =
  kindsOk &&
  lineHasFocus &&
  speaksEnglish &&
  lineState.ready &&
  lineState.errors === 0 &&
  /Given by/.test(lineState.preview) &&
  /3 G/.test(lineState.preview) &&
  afterLine.cards === 3 &&
  afterLine.saved === 3 &&
  refused.ready === false &&
  refused.errors.length === 1

// An errand made with nothing to say is a line of the checks, and a line the
// program can mend alone: the button writes the three lines it would have had.
await page.evaluate('[...document.querySelectorAll("#quest-body > button")].pop().click()')
await page.waitForTimeout(400)
await page.evaluate(`[...document.querySelectorAll('#quest-wizard-body textarea')].forEach((one) => {
  one.value = ''
  one.dispatchEvent(new Event('input', { bubbles: true }))
})`)
await page.evaluate('document.querySelector("#quest-wizard-body .row.end button.primary").click()')
await page.waitForTimeout(800)
await page.evaluate('document.querySelector(`.view[data-view=quests] .view-back`).click()')
await page.waitForTimeout(300)
// The Rules window is behind the "More" button now: the bar has the map and the
// errands, and everything else is one click away.
await page.click('#more-views')
await page.waitForTimeout(300)
await page.evaluate(
  `[...document.querySelectorAll('[data-menu="open"] .context-item')].find((one) => /Rules/i.test(one.textContent)).click()`
)
await page.waitForTimeout(500)
await page.evaluate(`document.querySelector('.rules-tabs .tab[data-tab="checks"]').click()`)
await page.waitForTimeout(300)
const beforeFix = JSON.parse(
  await page.evaluate(`JSON.stringify({
    lines: document.querySelectorAll('.rules-panel[data-tab="checks"] .issues li').length,
    fixes: document.querySelectorAll('.rules-panel[data-tab="checks"] .issues li button.fix').length
  })`)
)
await page.evaluate(
  `document.querySelector('.rules-panel[data-tab="checks"] .issues li button.fix').click()`
)
await page.waitForTimeout(800)
const afterFix = JSON.parse(
  await page.evaluate(`JSON.stringify({
    fixes: document.querySelectorAll('.rules-panel[data-tab="checks"] .issues li button.fix').length,
    quiet: [...JSON.parse(window.localStorage.getItem('lazyrpg.autosave') || '{}').quests]
      .filter((one) => one.offer.length === 0).length
  })`)
)
console.log('beforeFix:', JSON.stringify(beforeFix))
console.log('afterFix:', JSON.stringify(afterFix))
const fixOk = beforeFix.fixes >= 1 && afterFix.fixes === beforeFix.fixes - 1 && afterFix.quiet === 0

// The map of the story writes a chapter in one line: the name, the place after
// an "@", and what it asks after a ":". The pane under the line says what it
// means, in the words of this world.
await page.click('#more-views')
await page.waitForTimeout(300)
await page.evaluate(
  `[...document.querySelectorAll('[data-menu="open"] .context-item')].find((one) => /Story/i.test(one.textContent)).click()`
)
await page.waitForTimeout(600)
const chapterEmpty = await page.evaluate(
  () => document.getElementById('trame-chapter-preview')?.textContent ?? ''
)
await page.fill('#trame-chapter-line', 'The old key @ The village: bring 3 mushrooms to Nonna')
await page.waitForTimeout(300)
const chapterRead = JSON.parse(
  await page.evaluate(`JSON.stringify({
    view: !document.querySelector('[data-view="trame"]').classList.contains('hidden'),
    written: document.getElementById('trame-chapter-line')?.value ?? '',
    rows: [...document.querySelectorAll('#trame-chapter-preview .trame-row')].map((one) => one.textContent),
    problems: [...document.querySelectorAll('#trame-chapter-preview .trame-problems li')].map((one) => one.textContent)
  })`)
)
await page.fill('#trame-chapter-line', 'The old key @ The cellar: bring 3 mushrooms to Nonna')
await page.waitForTimeout(300)
const chapterWrongPlace = JSON.parse(
  await page.evaluate(`JSON.stringify({
    problems: [...document.querySelectorAll('#trame-chapter-preview .trame-problems li')].map((one) => one.textContent),
    rows: document.querySelectorAll('#trame-chapter-preview .trame-row').length
  })`)
)
console.log('chapterEmpty:', JSON.stringify(chapterEmpty))
console.log('chapterRead:', JSON.stringify(chapterRead, null, 2))
console.log('chapterWrongPlace:', JSON.stringify(chapterWrongPlace, null, 2))
const chapterOk =
  chapterEmpty.length > 0 &&
  chapterRead.view &&
  chapterRead.rows.length === 6 &&
  chapterRead.rows.some((row) => row.includes('This ischapter 1')) &&
  chapterRead.rows.some((row) => row.includes('The village')) &&
  chapterRead.rows.some((row) => row.includes('bring 3 mushrooms to Nonna')) &&
  chapterRead.rows.some((row) => row.includes('Who is in it')) &&
  // A chapter that is written again keeps its place in the story, so the gate it
  // opens with is the one of the chapter before it: the first one opens at once.
  chapterRead.rows.some((row) => row.includes('at once: it is the first chapter')) &&
  chapterRead.rows.some((row) => row.includes('Unlocks')) &&
  chapterWrongPlace.rows === 0 &&
  chapterWrongPlace.problems.length === 1 &&
  /cellar/i.test(chapterWrongPlace.problems[0]) &&
  chapterWrongPlace.problems[0].includes('The village')

// A line that reads well is a chapter: one click writes it, and it is in the file
// before the next draw. The name is the key, so the same name written again is
// the same chapter said differently, not a second one beside it.
await page.fill('#trame-chapter-line', 'The old key @ The village: bring 3 mushrooms to Nonna')
await page.waitForTimeout(300)
const chapterButtons = JSON.parse(
  await page.evaluate(`JSON.stringify({
    make: !document.getElementById('trame-chapter-make').disabled,
    errand: !document.getElementById('trame-chapter-make-both').hidden
  })`)
)
await page.evaluate(`document.getElementById('trame-chapter-make').click()`)
await page.waitForTimeout(600)
const chapterWritten = JSON.parse(
  await page.evaluate(`JSON.stringify({
    chains: JSON.parse(window.localStorage.getItem('lazyrpg.autosave') || '{}').chains ?? [],
    numbers: [...document.querySelectorAll('.trame-chapters .trame-number')].map((one) => one.textContent),
    names: [...document.querySelectorAll('.trame-chapter-head input')].map((one) => one.value),
    facts: [...document.querySelectorAll('.trame-facts')].map((one) => one.textContent),
    gates: [...document.querySelectorAll('.trame-gates')].map((one) => one.textContent),
    line: document.getElementById('trame-chapter-line')?.value ?? ''
  })`)
)
// A name the world already has is that chapter written again, not a second one
// beside it: the field edits a thread that was there before chapters existed.
await page.fill('#trame-chapter-line', 'The old key @ The village: count the stars')
await page.waitForTimeout(300)
await page.evaluate(`document.getElementById('trame-chapter-make').click()`)
await page.waitForTimeout(600)
const chapterAgain = JSON.parse(
  await page.evaluate(`JSON.stringify({
    chains: JSON.parse(window.localStorage.getItem('lazyrpg.autosave') || '{}').chains ?? [],
    facts: [...document.querySelectorAll('.trame-facts')].map((one) => one.textContent)
  })`)
)
// And a name the world does not have is a chapter it gains, at the end of the
// story, in the next colour of the palette. Its goal is an errand this world does
// not have yet, so the second button writes the chapter and the errand together.
await page.fill('#trame-chapter-line', 'The new gate @ The village: bring 1 Potion to the farmer')
await page.waitForTimeout(300)
const chapterErrand = JSON.parse(
  await page.evaluate(`JSON.stringify({
    errand: !document.getElementById('trame-chapter-make-both').hidden,
    text: document.getElementById('trame-chapter-preview')?.textContent ?? '',
    problems: [...document.querySelectorAll('#trame-chapter-preview .trame-problems li')].map((one) => one.textContent)
  })`)
)
await page.evaluate(`document.getElementById('trame-chapter-make-both').click()`)
await page.waitForTimeout(600)
const chapterNew = JSON.parse(
  await page.evaluate(`JSON.stringify({
    chains: JSON.parse(window.localStorage.getItem('lazyrpg.autosave') || '{}').chains ?? [],
    quests: JSON.parse(window.localStorage.getItem('lazyrpg.autosave') || '{}').quests ?? [],
    numbers: [...document.querySelectorAll('.trame-chapters .trame-number')].map((one) => one.textContent),
    gates: [...document.querySelectorAll('.trame-gates')].map((one) => one.textContent)
  })`)
)
console.log('chapterButtons:', chapterButtons)
console.log('chapterWritten:', JSON.stringify(chapterWritten, null, 2))
console.log('chapterAgain:', JSON.stringify(chapterAgain, null, 2))
console.log('chapterErrand:', JSON.stringify(chapterErrand, null, 2))
console.log('chapterNew:', JSON.stringify(chapterNew, null, 2))
const named = (chains, name) => chains.find((one) => one.name === name)
const made = chapterNew.chains[2]
const errand = chapterNew.quests.find((one) => one.id === made?.done?.tests?.[0]?.questId)
const chapterSavedOk =
  chapterButtons.make &&
  // The starter world has two chapters already, and both are still there.
  chapterWritten.chains.length === 2 &&
  named(chapterWritten.chains, 'The old key')?.goal === 'bring 3 mushrooms to Nonna' &&
  Boolean(named(chapterWritten.chains, 'The old key')?.placeId) &&
  chapterWritten.numbers.join() === '1,2' &&
  chapterWritten.facts.some((one) => one.includes('The village') && one.includes('mushrooms')) &&
  chapterWritten.gates.length === 2 &&
  chapterWritten.gates[0].includes('it is the first chapter') &&
  chapterWritten.gates[0].includes('unlocks chapter 2 opens at once') &&
  chapterWritten.line === '' &&
  // The same name again is the same chapter, written differently.
  chapterAgain.chains.length === 2 &&
  named(chapterAgain.chains, 'The old key')?.goal === 'count the stars' &&
  // A new name, and an errand the world did not have: both made in one click.
  chapterErrand.errand &&
  chapterErrand.problems.length === 0 &&
  chapterErrand.text.includes('It would make the errand') &&
  chapterNew.chains.length === 3 &&
  made.name === 'The new gate' &&
  made.goal === 'bring 1 Potion to the farmer' &&
  made.colour === '#009e73' &&
  made.done.tests.length === 1 &&
  made.done.tests[0].kind === 'quest' &&
  errand?.chainId === 'k3' &&
  chapterNew.quests.length === 5 &&
  chapterNew.numbers.join() === '1,2,3' &&
  chapterNew.gates[2].includes('unlocks nothing, yet')

// The three desks: the panels are windows over the map, and a window must not
// bury the dialog opened on top of it — the pointer over Close has to find the
// dialog, not a panel. The map also gets back the width the column had.
await page.click('#scene-view')
await page.waitForTimeout(500)
await page.evaluate(`document.getElementById('prefs').click()`)
await page.waitForTimeout(400)
const columnWidth = await page.evaluate(
  `Math.round(document.getElementById('map').getBoundingClientRect().width)`
)
await page.evaluate(
  `(() => { const s = document.getElementById('prefs-layout'); s.value = 'panels'; s.dispatchEvent(new Event('change', { bubbles: true })) })()`
)
await page.waitForTimeout(800)
const panels = JSON.parse(
  await page.evaluate(`JSON.stringify({
    width: Math.round(document.getElementById('map').getBoundingClientRect().width),
    floating: [...document.querySelectorAll('.group.floating')].map((one) => one.dataset.panel),
    closeReachable: (() => {
      const box = document.getElementById('prefs-close').getBoundingClientRect()
      const top = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)
      return !!top && !!top.closest('#prefs-overlay')
    })()
  })`)
)
await page.click('#prefs-close')
await page.waitForTimeout(400)
const prefsClosed = await page.evaluate(
  `document.getElementById('prefs-overlay').classList.contains('hidden')`
)
// Back to the column: the four windows are docked, the palette is at the left.
await page.evaluate(`document.getElementById('prefs').click()`)
await page.waitForTimeout(300)
await page.evaluate(
  `(() => { const s = document.getElementById('prefs-layout'); s.value = 'column'; s.dispatchEvent(new Event('change', { bubbles: true })) })()`
)
await page.waitForTimeout(700)
const column = JSON.parse(
  await page.evaluate(`JSON.stringify({
    floating: document.querySelectorAll('.group.floating').length,
    palette: Math.round(document.querySelector('aside.palette').getBoundingClientRect().width)
  })`)
)
await page.evaluate(`document.getElementById('prefs-close').click()`)
await page.waitForTimeout(300)
console.log('desks:', JSON.stringify({ columnWidth, panels, prefsClosed, column }))

// Switch to the music view (DOM-only) to prove the tabs work on the web build.
await page.click('#more-views')
await page.waitForTimeout(300)
await page.evaluate(
  `[...document.querySelectorAll('[data-menu="open"] .context-item')].find((one) => /Music/i.test(one.textContent)).click()`
)
await page.waitForTimeout(500)
const musicVisible = await page.evaluate(() => !document.querySelector('[data-view="music"]').classList.contains('hidden'))
console.log('musicVisible:', musicVisible)

await page.screenshot({ path: '/tmp/web-editor.png' })
console.log('errors:', errors.length ? errors : 'none')
await browser.close()
server.close()
process.exit(
  errors.length === 0 &&
    splashOk &&
    afterSplash.splashHidden &&
    afterSplash.startShown &&
    report.hasLazy &&
    report.webMenuVisible &&
    panelVisible &&
    questOk &&
    lineOk &&
    fixOk &&
    paletteOk &&
    chapterOk &&
    chapterSavedOk &&
    panels.floating.length === 4 &&
    panels.closeReachable &&
    panels.width > columnWidth &&
    prefsClosed &&
    column.floating === 0 &&
    musicVisible
    ? 0
    : 1
)
