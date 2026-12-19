// End to end check: launches the real app, drives it like a person would
// (clicks, keys, a drag), and checks the results. Screenshots land in
// /tmp/lazy-rpg-maker-shots.
//
// It also builds a game file from the autosave and opens it in a second window:
// if the exported page does not run, this fails.
//
//   node test/e2e.mjs
//
// Your own drafts are not touched: everything happens in a temporary folder.

import { spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { setTimeout as sleep } from 'node:timers/promises'
import { deflateSync } from 'node:zlib'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const SHOTS = join(tmpdir(), 'lazy-rpg-maker-shots')
const ELECTRON = join(ROOT, 'node_modules/electron/dist', process.platform === 'win32' ? 'electron.exe' : 'electron')

// How many grounds the palette holds, read out of the list that declares them.
// Written as a number it would go stale the first time a ground is added — it had
// already gone stale once, still saying seventeen when there were twenty-six.
const GROUNDS = (() => {
  const source = readFileSync(join(ROOT, 'src/shared/doc.ts'), 'utf8')
  const list = source.slice(source.indexOf('export const TILES'), source.indexOf('export const GRASS'))
  return [...list.matchAll(/^\s*name: '((?:[^'\\]|\\.)*)'/gm)].length
})()

mkdirSync(SHOTS, { recursive: true })

// One pass per process. Two windows in a row inside one process left the second
// one waiting for a renderer that had died on the way, and the failure said
// nothing about the app: so this file is the driver of one child run, with its
// own app and its own memory. The workshop speaks English only.
if (!process.env.LAZY_E2E_LANG) {
  const codes = []
  for (const language of ['en-US']) {
    codes.push(
      await new Promise((resolve) => {
        const child = spawn(process.execPath, [fileURLToPath(import.meta.url)], {
          stdio: 'inherit',
          env: { ...process.env, LAZY_E2E_LANG: language }
        })
        child.on('exit', (code) => resolve(code ?? 1))
      })
    )
  }
  process.exit(codes.some((code) => code !== 0) ? 1 : 0)
}

// ------------------------------ a real PNG to import -------------------------
// A black and white logo, 64 by 32, drawn here so the test carries no fixture
// and the importer meets a file made from nothing but bytes.

const CRC_TABLE = (() => {
  const table = new Int32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    table[n] = c
  }
  return table
})()

function crc32(bytes) {
  let c = -1
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8)
  return (c ^ -1) >>> 0
}

function pngChunk(type, data) {
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length, 0)
  const body = Buffer.concat([Buffer.from(type, 'latin1'), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body), 0)
  return Buffer.concat([length, body, crc])
}

function makeLogoPng() {
  const width = 64
  const height = 32
  const raw = Buffer.alloc((width * 4 + 1) * height)
  for (let y = 0; y < height; y++) {
    const row = y * (width * 4 + 1)
    raw[row] = 0
    for (let x = 0; x < width; x++) {
      const border = y < 3 || y > height - 4 || x < 3 || x > width - 4
      const word = y >= 12 && y <= 19 && x >= 14 && x <= 49
      const at = row + 1 + x * 4
      const ink = border || word
      // A white logo on a transparent field: it stands on the black card and on
      // the black menu, which is where the test looks for it.
      raw[at] = 240
      raw[at + 1] = 240
      raw[at + 2] = 244
      raw[at + 3] = ink ? 255 : 0
    }
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8
  ihdr[9] = 6
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', deflateSync(raw)),
    pngChunk('IEND', Buffer.alloc(0))
  ])
}

/** A 48x96 PNG: the walker shape, a filled blob in each of the twelve cells. */
function makeWalkerPng() {
  const width = 48
  const height = 96
  const raw = Buffer.alloc((width * 4 + 1) * height)
  for (let y = 0; y < height; y++) {
    const row = y * (width * 4 + 1)
    raw[row] = 0
    for (let x = 0; x < width; x++) {
      const at = row + 1 + x * 4
      // A blob in the middle of every 16x24 cell.
      const cx = (x % 16) - 8
      const cy = y % 24 - 14
      const ink = cx * cx + cy * cy <= 36
      raw[at] = 120
      raw[at + 1] = 128
      raw[at + 2] = 144
      raw[at + 3] = ink ? 255 : 0
    }
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8
  ihdr[9] = 6
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', deflateSync(raw)),
    pngChunk('IEND', Buffer.alloc(0))
  ])
}

// -------------------------------- CDP plumbing --------------------------------

class Cdp {
  static async connect(url) {
    const socket = new WebSocket(url)
    await new Promise((resolve, reject) => {
      socket.addEventListener('open', resolve, { once: true })
      socket.addEventListener('error', reject, { once: true })
    })
    const client = new Cdp(socket)
    socket.addEventListener('message', (event) => client.receive(JSON.parse(event.data)))
    return client
  }

  constructor(socket) {
    this.socket = socket
    this.counter = 0
    this.pending = new Map()
    this.problems = []
  }

  receive(message) {
    if (message.id && this.pending.has(message.id)) {
      const { resolve, reject } = this.pending.get(message.id)
      this.pending.delete(message.id)
      if (message.error) reject(new Error(JSON.stringify(message.error)))
      else resolve(message.result)
      return
    }
    if (message.method === 'Runtime.exceptionThrown') {
      const details = message.params?.exceptionDetails
      this.problems.push(details?.exception?.description ?? details?.text ?? 'exception')
    }
    if (message.method === 'Log.entryAdded' && message.params?.entry?.level === 'error') {
      this.problems.push(message.params.entry.text)
    }
    if (message.method === 'Runtime.consoleAPICalled' && message.params?.type === 'error') {
      this.problems.push(message.params.args.map((arg) => arg.value ?? arg.description).join(' '))
    }
  }

  send(method, params = {}) {
    const id = ++this.counter
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject })
      this.socket.send(JSON.stringify({ id, method, params }))
    })
  }

  async evaluate(expression) {
    const result = await this.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true
    })
    if (result.exceptionDetails) {
      const detail = result.exceptionDetails.exception?.description ?? result.exceptionDetails.text ?? 'evaluation failed'
      throw new Error(detail)
    }
    return result.result?.value
  }

  async screenshot(name) {
    // A window the desktop has covered can take minutes to hand over a frame,
    // and the picture is a byproduct of the run, not one of its checks: after
    // eight seconds the picture is dropped and the run goes on.
    const shot = await Promise.race([
      this.send('Page.captureScreenshot', { format: 'png' }),
      sleep(8000).then(() => null)
    ])
    if (!shot?.data) return null
    const file = join(SHOTS, name)
    writeFileSync(file, Buffer.from(shot.data, 'base64'))
    return file
  }

  /**
   * Raises the window. A window that sits behind another one is a hidden page
   * for Chromium: its animation frames stop, and the game stays black.
   */
  async front() {
    try {
      await this.send('Page.bringToFront')
    } catch {
      // a window that will not come forward is not a failure of the app
    }
  }

  close() {
    this.socket.close()
  }
}

// ----------------------------------- checks -----------------------------------

let failures = 0
function check(label, condition, extra = '') {
  if (condition) {
    console.log(`  ok   ${label}`)
  } else {
    failures += 1
    console.log(`  FAIL ${label}${extra ? ` — ${extra}` : ''}`)
  }
}

async function waitForPage(port, matches) {
  for (let attempt = 0; attempt < 80; attempt++) {
    await sleep(250)
    try {
      const response = await fetch(`http://127.0.0.1:${port}/json/list`)
      const pages = await response.json()
      const page = pages.find((entry) => entry.type === 'page' && matches(entry.url))
      if (page) return page
    } catch {
      // still starting
    }
  }
  throw new Error('The window never appeared')
}

async function launch(port, language) {
  const userData = mkdtempSync(join(tmpdir(), 'lazy-rpg-'))
  // The window is driven by a script and stays in the background while the run
  // goes on: it can be behind another one or on a locked screen, and Chromium
  // would throttle its timers and stop its animation frames, so the app would
  // look broken while it is only asleep. These flags keep it awake.
  const process = spawn(
    ELECTRON,
    [
      ROOT,
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${userData}`,
      `--lang=${language}`,
      '--disable-background-timer-throttling',
      '--disable-backgrounding-occluded-windows',
      '--disable-renderer-backgrounding',
      '--disable-features=CalculateNativeWinOcclusion'
    ],
    { stdio: ['ignore', 'pipe', 'pipe'] }
  )
  const log = []
  process.stdout.on('data', (chunk) => log.push(String(chunk)))
  process.stderr.on('data', (chunk) => log.push(String(chunk)))
  return { process, userData, log }
}

/** Builds the same single file the app exports, using the autosave as source. */
function writeGameFile(userData) {
  const project = JSON.parse(readFileSync(join(userData, 'draft.json'), 'utf8'))
  const runtime = readFileSync(join(ROOT, 'out/runtime/engine.js'), 'utf8')
  const data = JSON.stringify(project)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>${project.name}</title>
<style>html,body{margin:0;height:100%;background:#0f1116;}body{display:flex;align-items:center;justify-content:center;overflow:hidden}canvas{image-rendering:pixelated}</style>
</head><body><canvas id="game"></canvas>
<script type="application/json" id="project">${data}</script>
<script>${runtime}</script></body></html>`
  const file = join(SHOTS, 'game.html')
  writeFileSync(file, html)
  return file
}

/**
 * The views behind *More* are opened the way a hand opens them: the button, then
 * the row of the menu. Nothing reaches into the program to set a view.
 */
function openView(action) {
  return `(() => {
    document.getElementById('more-views').click()
    const item = document.querySelector('.context-menu [data-action="${action}"]')
    if (!item) throw new Error('no view called ${action}')
    item.click()
  })()`
}

async function run(language, port, expected) {
  console.log(`\n== ${language} ==`)
  const app = await launch(port, language)
  let page = null
  try {
    const target = await waitForPage(port, (url) => !url.startsWith('file:///tmp'))
    page = await Cdp.connect(target.webSocketDebuggerUrl)
    await page.send('Runtime.enable')
    await page.send('Log.enable')
    await page.send('Page.enable')
    // The window is deliberately never brought to front: it stays in the
    // background while the run drives it, and the launch flags below keep a
    // covered window rendering and receiving input, so the game never freezes
    // just because another window is on top.
    await sleep(1400)

    // --- What you see when the app opens: a way to begin, and not somebody
    // else's game. The village of the examples is one click away.
    check(
      `${expected.lang}: the app opens with a window to start from`,
      (await page.evaluate(
        'document.getElementById("start-overlay").classList.contains("hidden")'
      )) === false &&
        (await page.evaluate('!!document.getElementById("welcome-overlay")')) === false &&
        (await page.evaluate('!!document.getElementById("start-new")')) === true
    )
    check(
      `${expected.lang}: it offers a new project, a project file and the templates`,
      (await page.evaluate('!!document.getElementById("start-new")')) === true &&
        (await page.evaluate('!!document.getElementById("start-open")')) === true &&
        (await page.evaluate('document.getElementById("start-template").textContent.trim()')) ===
          'Create from template…A finished world to start from and change.'
    )
    // Nothing was open before this run: no work to go back to, no recent list.
    check(
      `${expected.lang}: a first run has nothing to continue`,
      (await page.evaluate('!!document.getElementById("start-continue")')) === false &&
        (await page.evaluate('!!document.querySelector("#start-body .start-recent")')) === false
    )
    // A new project asks nothing: it is made at once, at the size a world usually
    // is, and the two things it used to ask are fields of the world itself.
    await page.evaluate('document.getElementById("start-new").click()')
    await sleep(900)
    const counts = await page.evaluate('document.getElementById("counts").textContent')
    check(
      `${expected.lang}: a new project is made at once, with the numbers it comes with`,
      (await page.evaluate('document.getElementById("start-overlay").classList.contains("hidden")')) === true &&
        (await page.evaluate('document.getElementById("game-name").value')) === 'My game' &&
        counts.startsWith('32×22 tiles · 0 painted') &&
        (await page.evaluate('!!document.getElementById("welcome-overlay")')) === false,
      `counts ${counts}`
    )
    // The run goes on with the example village: the start window again, and its
    // row of templates.
    await page.send('Page.navigate', { url: await page.evaluate('location.href') })
    await sleep(2000)
    await page.evaluate('document.getElementById("start-template").click()')
    await sleep(400)
    check(
      `${expected.lang}: the picker lists four ready templates`,
      (await page.evaluate('document.querySelectorAll("#template-body .template-row").length')) === 4 &&
        (await page.evaluate('document.querySelectorAll("#template-body .template-row.soon").length')) === 0
    )
    await page.evaluate('document.querySelector(\'[data-template="lazy-village"]\').click()')
    await sleep(200)
    await page.evaluate('document.getElementById("template-use").click()')
    await sleep(700)
    check(
      `${expected.lang}: the example village loads on request`,
      (await page.evaluate(
        'document.getElementById("start-overlay").classList.contains("hidden")'
      )) === true &&
        (await page.evaluate('document.getElementById("game-name").value')) === 'The lazy village'
    )

    // --- What you see when the app opens
    check(
      `${expected.lang}: the app says hello`,
      (await page.evaluate('document.querySelector(".brand .name").textContent')).trim() ===
        expected.appName
    )
    check(
      `${expected.lang}: the interface is in ${expected.lang}`,
      (await page.evaluate('document.querySelector(".palette .group h2").textContent')).trim() ===
        expected.paint
    )
    check(
      `${expected.lang}: ${GROUNDS} grounds in the palette`,
      (await page.evaluate('document.querySelectorAll("#tiles .tile").length')) === GROUNDS
    )
    // The panels of the column can be taken out, dragged and put back: the desk
    // belongs to the person, and a panel out of the column is never lost.
    check(
      `${expected.lang}: every panel of the column has a pin`,
      (await page.evaluate('document.querySelectorAll(".palette > .group[data-panel] > .group-head > .pin").length')) === 4
    )
    await page.evaluate(`document.querySelector('.pin[data-pin="paint"]').click()`)
    await sleep(300)
    check(
      `${expected.lang}: a panel taken out sits in front of the map`,
      (await page.evaluate(`(() => {
        const group = document.querySelector('.group[data-panel="paint"]')
        const box = group.getBoundingClientRect()
        return (
          group.parentElement.id === 'floats' &&
          getComputedStyle(group).position === 'fixed' &&
          box.width > 100 &&
          !!group.querySelector('.float-grip') &&
          !!group.querySelector('#tiles .tile')
        )
      })()`)) === true
    )
    await page.evaluate(
      'document.querySelector(".group[data-panel=\\"paint\\"] .group-head h2").dispatchEvent(new MouseEvent("dblclick", { bubbles: true }))'
    )
    await sleep(300)
    check(
      `${expected.lang}: and a double click on its title gives it back to the column`,
      (await page.evaluate(`(() => {
        const groups = [...document.querySelectorAll('.palette .group')]
        return (
          !document.querySelector('.group[data-panel="paint"]').classList.contains('floating') &&
          groups[0].dataset.panel === 'paint'
        )
      })()`)) === true
    )
    check(
      `${expected.lang}: 53 assets to place, in four shelves`,
      (await page.evaluate('document.querySelectorAll("#characters .character[data-kind]").length')) ===
        53
    )
    check(
      `${expected.lang}: characters, props, vehicles, decorations, then the building presets`,
      (await page.evaluate('document.querySelectorAll("#characters .building").length')) === 5 &&
        (await page.evaluate(
          '[...document.querySelectorAll("#characters .shelf .shelf-title")].map((node) => node.textContent).filter(Boolean).join(",")'
        )) ===
          ['Characters', 'Props', 'Vehicles', 'Decorations', 'Buildings'].join(',') ||
        (await page.evaluate(
          '[...document.querySelectorAll("#characters .shelf .shelf-title")].map((node) => node.textContent).filter(Boolean).join(",")'
        )) === ['Personaggi', 'Oggetti di scena', 'Veicoli', 'Decorazioni', 'Edifici'].join(',')
    )
    check(
      `${expected.lang}: a horse and a boat are among them`,
      (await page.evaluate(
        `[...document.querySelectorAll('#characters .character')].filter((node) => ['Horse', 'Cavallo', 'Boat', 'Barca'].includes(node.getAttribute('aria-label'))).length`
      )) === 2
    )
    check(
      `${expected.lang}: and a scooter and an e-bike with the bag of a rider`,
      (await page.evaluate(
        `[...document.querySelectorAll('#characters .character')].filter((node) => ['Scooter', 'Monopattino', 'E-bike'].includes(node.getAttribute('aria-label'))).length`
      )) === 2
    )
    check(
      `${expected.lang}: the starter world is already there, named in ${expected.lang}`,
      (await page.evaluate('document.getElementById("game-name").value')) === expected.starterName,
      `name is ${await page.evaluate('document.getElementById("game-name").value')}`
    )
    check(
      `${expected.lang}: the bar of the scene says which place is in hand`,
      String(await page.evaluate('document.getElementById("places").value')) !== '' &&
        // Two scenes from the first day: the village and the storeroom behind the door.
        (await page.evaluate('document.querySelectorAll("#places option").length')) === 2 &&
        String(await page.evaluate('document.getElementById("place-name").value')) ===
          expected.starterPlace
    )
    // A second scene is a second place: empty, selected, and back we go.
    await page.evaluate('document.getElementById("place-add").click()')
    await sleep(600)
    check(
      `${expected.lang}: a new scene is a new, empty place`,
      (await page.evaluate('document.querySelectorAll("#places option").length')) === 3 &&
        String(await page.evaluate('document.getElementById("counts").textContent')).includes(
          '20×15'
        )
    )
    await page.evaluate(`(() => {
      const select = document.getElementById('places')
      select.value = select.options[0].value
      select.dispatchEvent(new Event('change', { bubbles: true }))
    })()`)
    await sleep(500)
    check(
      `${expected.lang}: and switching back brings the village with it`,
      String(await page.evaluate('document.getElementById("counts").textContent')).includes('40×25')
    )
    check(
      `${expected.lang}: it says how big the world is`,
      String(await page.evaluate('document.getElementById("counts").textContent')).includes('40×25')
    )
    check(
      `${expected.lang}: the API is exposed`,
      (await page.evaluate('Object.keys(window.lazy).sort().join(",")')) ===
        'autosave,bank,game,i18n,prefs,project,system'
    )

    // --- The rules window: tabs, the fonts, the text size, the live preview
    await page.evaluate(openView('rules'))
    await sleep(250)
    check(
      `${expected.lang}: the rules window has eleven tabs`,
      (await page.evaluate('document.querySelectorAll(".rules-tabs .tab").length')) === 11
    )
    check(
      `${expected.lang}: one tab is open and the rest are out of the way`,
      (await page.evaluate('document.querySelectorAll(".rules-panel:not([hidden])").length')) === 1
    )
    // Modules: the four things a world can do without, each one a switch that
    // says where it stands.
    const moduleButtons = await page.evaluate(
      `document.querySelectorAll('#rules-body [data-act="module"]').length`
    )
    const flipModule = async () =>
      page.evaluate(
        `[...document.querySelectorAll('#rules-body [data-act="module"]')]
          .find((one) => /Music/i.test(one.textContent)).click()`
      )
    await flipModule()
    await sleep(500)
    const musicSaid = await page.evaluate(
      `[...document.querySelectorAll('#rules-body [data-act="module"]')]
        .find((one) => /Music/i.test(one.textContent)).textContent`
    )
    check(
      `${expected.lang}: a module is switched on where it says what it is`,
      moduleButtons === 4 && /Music:\s*on/i.test(musicSaid),
      `${moduleButtons} modules, music says "${musicSaid}"`
    )
    await flipModule()
    await sleep(400)
    // The switches of the quiet games are held off while the farm is off, and
    // the line under each one says which rule is holding it.
    check(
      `${expected.lang}: an animal and a friendship wait for the farm`,
      (await page.evaluate(`(() => {
        const pick = (field) => [...document.querySelectorAll('.rules-panel select')]
          .find((one) => one.dataset.field === field)
        const animals = pick('Animals')
        const friends = pick('Friends')
        if (!animals || !friends) return 'missing'
        return [animals.disabled, animals.value, friends.disabled, friends.value].join(':')
      })()`)) === 'true:off:true:off'
    )
    check(
      `${expected.lang}: and the window says why`,
      (await page.evaluate(
        'document.querySelector(".rules-panel[data-tab=farm]").innerText'
      )).includes('An animal eats and gives by the farm day, and Farming is off')
    )
    // The base tab: six starting points, and a set that leaves the clock alone.
    check(
      `${expected.lang}: the first tab is the six starting points`,
      (await page.evaluate('document.querySelectorAll(".rules-panel[data-tab=base] .preset-row").length')) ===
        6 &&
        (await page.evaluate(
          'document.querySelector(".rules-tabs .tab.active").classList.contains("tab-base")'
        )) === true
    )
    const dayWas = await page.evaluate(`(() => {
      const node = [...document.querySelectorAll('.rules-panel select')]
        .find((one) => one.dataset.field === 'How the day goes by')
      return node ? node.value : 'missing'
    })()`)
    await page.evaluate('document.querySelector(\'.preset-row[data-preset="explore"]\').click()')
    await sleep(600)
    const afterSet = await page.evaluate(`(() => {
      const pick = (field) => [...document.querySelectorAll('.rules-panel select')]
        .find((one) => one.dataset.field === field)
      return {
        fight: pick('Fighting style')?.value ?? 'missing',
        day: pick('How the day goes by')?.value ?? 'missing',
        toast: document.getElementById('toast-text').textContent
      }
    })()`)
    check(
      `${expected.lang}: a set writes its answers and leaves the clock where it was`,
      afterSet.fight === 'none' && afterSet.day === dayWas && afterSet.toast.includes('A world to explore')
    )

    // The story tab: a flag is a thing the game remembers, and it is written
    // here for the whole project.
    await page.evaluate('document.querySelector(".rules-tabs .tab-story").click()')
    await sleep(200)
    check(
      `${expected.lang}: the story tab lists the flag of the starter world`,
      (await page.evaluate('document.querySelectorAll(".rules-panel[data-tab=story] .flag-row").length')) ===
        1
    )
    await page.evaluate('document.querySelector(".rules-panel[data-tab=story] [data-act=add-flag]").click()')
    await sleep(300)
    check(
      `${expected.lang}: a flag can be added`,
      (await page.evaluate('document.querySelectorAll(".rules-panel[data-tab=story] .flag-row").length')) ===
        2
    )
    await page.evaluate(
      'document.querySelectorAll(".rules-panel[data-tab=story] .flag-row")[1].querySelector("button").click()'
    )
    await sleep(300)
    check(
      `${expected.lang}: and taken away again`,
      (await page.evaluate('document.querySelectorAll(".rules-panel[data-tab=story] .flag-row").length')) ===
        1
    )

    await page.evaluate('document.querySelector(".rules-tabs .tab-words").click()')
    await sleep(200)
    check(
      `${expected.lang}: the words tab holds eight fonts`,
      (await page.evaluate(
        '[...document.querySelectorAll("select")].find((node) => node.dataset.field === "Font").options.length'
      )) === 8
    )
    check(
      `${expected.lang}: and three sizes for them`,
      (await page.evaluate(
        '[...document.querySelectorAll("select")].find((node) => node.dataset.field === "Text size").options.length'
      )) === 3
    )
    check(
      `${expected.lang}: the preview draws something, not an empty box`,
      (await page.evaluate(
        '(() => { const node = document.querySelector(".text-preview"); if (!node) return false; const ink = node.getContext("2d").getImageData(0, 0, node.width, node.height).data; let dark = 0; for (let i = 0; i < ink.length; i += 4) { if (ink[i] + ink[i + 1] + ink[i + 2] < 300) dark += 1 } return dark > 40 })()'
      )) === true
    )
    // The finish of the picture: the Color screen, chosen in the same tab.
    check(
      `${expected.lang}: the screen can be finished five ways`,
      (await page.evaluate(
        '[...document.querySelectorAll("select")].find((node) => node.dataset.field === "Finish of the screen").options.length'
      )) === 5
    )
    await page.evaluate(
      '(() => { const node = [...document.querySelectorAll("select")].find((entry) => entry.dataset.field === "Finish of the screen"); node.value = "gbc"; node.dispatchEvent(new Event("change")) })()'
    )
    await sleep(400)
    // Choose the chunky pixel face at the large size, the way a maker would.
    await page.evaluate(
      '(() => { const pick = (name, value) => { const node = [...document.querySelectorAll("select")].find((entry) => entry.dataset.field === name); node.value = value; node.dispatchEvent(new Event("change")) }; pick("Font", "pocket-round"); pick("Text size", "large") })()'
    )
    await sleep(500)
    check(
      `${expected.lang}: the pixel face and the size stick`,
      (await page.evaluate(
        '[...document.querySelectorAll("select")].find((node) => node.dataset.field === "Font").value'
      )) === 'pocket-round' &&
        (await page.evaluate(
          '[...document.querySelectorAll("select")].find((node) => node.dataset.field === "Text size").value'
        )) === 'large'
    )
    check(
      `${expected.lang}: changing a setting does not throw you back to the first tab`,
      (await page.evaluate(
        'document.querySelector(".rules-tabs .tab.active").classList.contains("tab-words")'
      )) === true
    )
    check(
      `${expected.lang}: the round face is not the bold one`,
      (await page.evaluate(
        '(() => { const node = document.querySelector(".text-preview"); return node.width > 100 })()'
      )) === true
    )
    // Not empty, and not the same picture whatever the face: the strip is read
    // from the pixels, because that is what a person sees.
    const strip = () =>
      page.evaluate(`(() => {
        const canvas = document.querySelector('.text-preview')
        const ctx = canvas.getContext('2d')
        const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height)
        const seen = new Map()
        for (let i = 0; i < data.length; i += 4) {
          const key = (data[i] << 16) | (data[i + 1] << 8) | data[i + 2]
          seen.set(key, (seen.get(key) ?? 0) + 1)
        }
        const counts = [...seen.values()].sort((a, b) => b - a)
        return { colours: seen.size, ink: data.length / 4 - counts[0] }
      })()`)
    const roundStrip = await strip()
    check(
      `${expected.lang}: the preview is painted, not an empty box`,
      roundStrip.ink > 200 && roundStrip.colours >= 3,
      `ink ${roundStrip.ink}, colours ${roundStrip.colours}`
    )
    await page.evaluate(
      '(() => { const node = [...document.querySelectorAll("select")].find((entry) => entry.dataset.field === "Font"); node.value = "pocket-bold"; node.dispatchEvent(new Event("change")) })()'
    )
    await sleep(400)
    const boldStrip = await strip()
    check(
      `${expected.lang}: and another face paints another picture`,
      Math.abs(boldStrip.ink - roundStrip.ink) > 40,
      `round ${roundStrip.ink}, bold ${boldStrip.ink}`
    )
    await page.evaluate(
      '(() => { const node = [...document.querySelectorAll("select")].find((entry) => entry.dataset.field === "Font"); node.value = "pocket-round"; node.dispatchEvent(new Event("change")) })()'
    )
    await sleep(400)
    await page.evaluate('document.querySelector(`.view[data-view=rules] .view-back`).click()')
    await sleep(600)
    const styled = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    check(
      `${expected.lang}: the game is saved with the pixel face`,
      styled.style.font === 'pocket-round' && styled.style.size === 'large',
      `saved ${styled.style.font} / ${styled.style.size}`
    )
    check(
      `${expected.lang}: and with the inks it was finished in`,
      styled.rules.finish === 'gbc',
      `saved ${styled.rules.finish}`
    )
    // --- The preferences: they belong to the editor, and they are written down
    await page.evaluate('document.getElementById("prefs").click()')
    await sleep(250)
    check(
      `${expected.lang}: the preferences open`,
      (await page.evaluate(
        '!document.getElementById("prefs-overlay").classList.contains("hidden")'
      )) === true
    )
    check(
      `${expected.lang}: seven palettes to choose from`,
      (await page.evaluate(
        '[...document.querySelectorAll("#prefs-body select")].find((node) => node.dataset.field === "Theme").options.length'
      )) === 7
    )
    await page.evaluate(
      '(() => { const node = [...document.querySelectorAll("#prefs-body select")].find((entry) => entry.dataset.field === "Theme"); node.value = "gruvbox"; node.dispatchEvent(new Event("change")) })()'
    )
    await sleep(500)
    check(
      `${expected.lang}: the window changes palette at once`,
      (await page.evaluate(
        'document.documentElement.style.getPropertyValue("--bg")'
      )) === '#282828'
    )
    check(
      `${expected.lang}: the dots of the palettes sit under the list, not on it`,
      (await page.evaluate(`(() => {
        const select = [...document.querySelectorAll('#prefs-body select')].find(
          (node) => node.dataset.field === 'Theme'
        )
        const dots = document.querySelector('#prefs-body .theme-swatch')
        if (!select || !dots) return false
        const box = select.getBoundingClientRect()
        const strip = dots.getBoundingClientRect()
        // Under the bottom of the list, and never over the field itself.
        return strip.top >= box.bottom - 1
      })()`)) === true
    )
    const written = JSON.parse(readFileSync(join(app.userData, 'prefs.json'), 'utf8'))
    check(
      `${expected.lang}: the preference is written beside the draft`,
      written.theme === 'gruvbox',
      `written ${written.theme}`
    )
    // The pencil beside the list of languages opens the page where the texts of
    // one are written. English is where the phrases are written: no pencil there.
    check(
      `${expected.lang}: the language has a page of its own, and English has none`,
      (await page.evaluate(`(() => {
        const pencil = document.getElementById('prefs-language-edit')
        const list = document.getElementById('prefs-language')
        if (!pencil || !list) return false
        const box = list.getBoundingClientRect()
        const button = pencil.getBoundingClientRect()
        return pencil.disabled === true && button.left >= box.right - 1
      })()`)) === true
    )
    check(
      `${expected.lang}: a language that is not there yet can be added from the list`,
      (await page.evaluate(`(() => {
        const list = document.getElementById('prefs-language')
        const last = list.options[list.options.length - 1]
        return last.value === '' && list.options.length > 1
      })()`)) === true
    )
    await page.evaluate('document.getElementById("prefs-close").click()')
    await sleep(200)

    // The bug this field used to have: typing wasd in it walked the camera away
    // and wrote nothing. A field owns the keyboard until it is left.
    await page.evaluate(
      '(() => { const node = document.getElementById("game-name"); node.focus(); node.setSelectionRange(node.value.length, node.value.length) })()'
    )
    for (const [code, key, vk] of [
      ['KeyW', 'w', 87],
      ['KeyA', 'a', 65],
      ['KeyS', 's', 83],
      ['KeyD', 'd', 68]
    ]) {
      await page.send('Input.dispatchKeyEvent', {
        type: 'keyDown',
        code,
        key,
        text: key,
        unmodifiedText: key,
        windowsVirtualKeyCode: vk
      })
      await page.send('Input.dispatchKeyEvent', { type: 'keyUp', code, key, windowsVirtualKeyCode: vk })
    }
    await sleep(350)
    const typedName = String(await page.evaluate('document.getElementById("game-name").value'))
    check(
      `${expected.lang}: wasd typed in a field writes letters`,
      typedName === expected.starterName + 'wasd',
      `typed "${typedName}"`
    )
    // The name goes back, so a test does not rename the thing it measures.
    await page.evaluate(
      `(() => {
        const node = document.getElementById('game-name')
        node.value = ${JSON.stringify(expected.starterName)}
        node.dispatchEvent(new Event('input'))
        node.blur()
      })()`
    )
    await sleep(500)
    check(
      `${expected.lang}: and the project takes the name back`,
      (await page.evaluate('document.getElementById("game-name").value')) === expected.starterName,
      `now "${await page.evaluate('document.getElementById("game-name").value')}"`
    )

    // --- What is wrong: a rule that makes the world impossible is reported.
    await page.evaluate(openView('rules'))
    await sleep(700)
    const waterWas = await page.evaluate(
      '[...document.querySelectorAll("#rules-body select")].find((one) => one.dataset.field === "When the hero walks into water").value'
    )
    await page.evaluate(`(() => {
      const node = [...document.querySelectorAll('#rules-body select')].find(
        (one) => one.dataset.field === 'When the hero walks into water'
      )
      node.value = 'drown'
      node.dispatchEvent(new Event('change'))
    })()`)
    await sleep(700)
    const issueCount = await page.evaluate(
      'document.querySelectorAll("#rules-body .issues li").length'
    )
    await page.evaluate('document.querySelector(".rules-tabs .tab-checks").click()')
    await sleep(400)
    const listed = await page.evaluate(
      'document.querySelectorAll(".rules-panel[data-tab=checks] .issues li").length'
    )
    check(
      `${expected.lang}: the checks tab lists what is wrong with the project`,
      issueCount > 0 && listed === issueCount,
      `${issueCount} issues, ${listed} lines`
    )
    check(
      `${expected.lang}: and it is the tab the maker is looking at`,
      (await page.evaluate(
        'document.querySelector(".rules-tabs .tab.active").textContent.trim()'
      )) === expected.checksWord
    )
    // The rule goes back, so the checks after this one find the world they know.
    await page.evaluate(
      `(() => {
        const node = [...document.querySelectorAll('#rules-body select')].find(
          (one) => one.dataset.field === 'When the hero walks into water'
        )
        node.value = ${JSON.stringify(waterWas)}
        node.dispatchEvent(new Event('change'))
      })()`
    )
    await sleep(500)
    await page.evaluate('document.querySelector(`.view[data-view=rules] .view-back`).click()')
    await sleep(300)

    // --- Painting: pick water, drag on the map
    const paintedCount = async () => {
      const text = String(await page.evaluate('document.getElementById("counts").textContent'))
      const match = text.match(new RegExp(`(\\d+) ${expected.painted}`))
      return match ? Number(match[1]) : -1
    }
    const before = await paintedCount()
    // The empty ground on the middle of the window: whatever is under the
    // pointer, the counter moves. The check is about the change and not about a
    // particular cell, so it holds for any scene.
    await page.evaluate('document.querySelector(\'[data-index="0"]\').click()')
    const box = await page.evaluate(`(() => {
      const r = document.getElementById('map').getBoundingClientRect()
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
    })()`)
    const mouse = (type, x, y) =>
      page.send('Input.dispatchMouseEvent', {
        type,
        x,
        y,
        button: 'left',
        buttons: type === 'mouseReleased' ? 0 : 1,
        clickCount: 1
      })
    // The right button: the menu of the thing under the pointer.
    const rightClick = async (x, y) => {
      for (const type of ['mousePressed', 'mouseReleased']) {
        await page.send('Input.dispatchMouseEvent', {
          type,
          x,
          y,
          button: 'right',
          buttons: type === 'mouseReleased' ? 0 : 2,
          clickCount: 1
        })
      }
    }
    const characterCount = async () => {
      const text = String(await page.evaluate('document.getElementById("counts").textContent'))
      const match = text.match(new RegExp(`(\\d+) ${expected.charactersWord}`))
      return match ? Number(match[1]) : -1
    }
    const press = async (code, key, vk) => {
      await page.send('Input.dispatchKeyEvent', {
        type: 'keyDown',
        code,
        key,
        windowsVirtualKeyCode: vk
      })
      await page.send('Input.dispatchKeyEvent', {
        type: 'keyUp',
        code,
        key,
        windowsVirtualKeyCode: vk
      })
    }
    await mouse('mousePressed', box.x, box.y)
    await mouse('mouseMoved', box.x + 40, box.y)
    await mouse('mouseReleased', box.x + 40, box.y)
    await sleep(200)
    const afterBrush = await paintedCount()
    const brushRemoved = before - afterBrush
    check(
      `${expected.lang}: painting changes the world`,
      brushRemoved > 0,
      `${before} → ${afterBrush}`
    )
    check(
      `${expected.lang}: the brush only touches the cells it crosses`,
      brushRemoved <= 12,
      `${before} -> ${afterBrush}, removed ${brushRemoved}`
    )

    // --- Undo puts it back
    check(
      `${expected.lang}: undo becomes available after a stroke`,
      (await page.evaluate('document.getElementById("undo").disabled')) === false
    )
    await page.evaluate('document.getElementById("undo").click()')
    await sleep(200)
    check(
      `${expected.lang}: undo works`,
      (await paintedCount()) === before,
      `expected ${before}`
    )

    // --- Filling a whole area at once: one key, the whole road.
    // The keyboard cursor starts on the hero, who stands on the road: filling
    // there takes in every connected road tile, which is a lot of them.
    await page.evaluate('document.querySelector(\'[data-index="0"]\').click()')
    await page.evaluate('document.getElementById("tool-fill").click()')
    await press('ArrowRight', 'ArrowRight', 39)
    await sleep(150)
    await press('Space', ' ', 32)
    await sleep(400)
    const afterFill = await paintedCount()
    const fillRemoved = before - afterFill
    check(
      `${expected.lang}: fill paints a whole area in one click`,
      fillRemoved > 40,
      `removed ${fillRemoved} in one stroke of the bucket`
    )
    await page.evaluate('document.getElementById("undo").click()')
    await sleep(300)
    check(
      `${expected.lang}: undo takes the fill back`,
      (await paintedCount()) === before,
      `expected ${before}`
    )
    await page.evaluate('document.getElementById("tool-brush").click()')

    // --- Painting from the keyboard
    const beforeKeyboard = await paintedCount()
    await press('ArrowRight', 'ArrowRight', 39)
    await sleep(150)
    await press('Space', ' ', 32)
    await sleep(250)
    const afterKeyboard = await paintedCount()
    check(
      `${expected.lang}: space paints where the keyboard cursor is`,
      afterKeyboard === beforeKeyboard - 1,
      `${beforeKeyboard} -> ${afterKeyboard}`
    )

    await press('Tab', 'Tab', 9)
    await sleep(150)
    check(
      `${expected.lang}: Tab picks the next ground`,
      (await page.evaluate('document.querySelector(".tile.active").dataset.index')) === '1'
    )

    await page.evaluate('document.getElementById("undo").click()')
    await sleep(200)
    check(
      `${expected.lang}: a keyboard stroke can be undone`,
      (await paintedCount()) === beforeKeyboard
    )

    // --- The eraser, which on a tablet is the only way back to grass: there is
    // no right button to hold.
    await page.evaluate('document.getElementById("tool-erase").click()')
    await sleep(200)
    check(
      `${expected.lang}: the eraser is a tool of its own`,
      (await page.evaluate('document.getElementById("tool-erase").classList.contains("active")')) ===
        true
    )
    const beforeErase = await paintedCount()
    await press('Space', ' ', 32)
    await sleep(250)
    check(
      `${expected.lang}: the eraser takes the ground back to grass`,
      (await paintedCount()) === beforeErase - 1,
      `${beforeErase} -> ${await paintedCount()}`
    )
    await page.evaluate('document.getElementById("undo").click()')
    await sleep(200)
    check(
      `${expected.lang}: an erased cell comes back`,
      (await paintedCount()) === beforeErase
    )
    await page.evaluate('document.getElementById("tool-brush").click()')
    await sleep(150)

    // --- The zones of the map: a drag marks one, a click picks it, a name
    await page.evaluate('document.getElementById("tool-zone").click()')
    await sleep(300)
    const zoneCount = async () =>
      Number(await page.evaluate('document.querySelectorAll("#card .zone-list button").length'))
    const zonesMarked = await zoneCount()
    check(
      `${expected.lang}: the zone tool lists the areas of the scene`,
      zonesMarked === 2,
      `counted ${zonesMarked}`
    )
    check(
      `${expected.lang}: the list names each area of the example village`,
      String(
        await page.evaluate(
          '[...document.querySelectorAll("#card .zone-list button")].map((b) => b.textContent).join("|")'
        )
      ).includes(expected.villageGreen),
      expected.villageGreen
    )
    // A drag marks a new one, and the card turns into it with a name to change.
    await mouse('mousePressed', box.x - 70, box.y - 50)
    await mouse('mouseMoved', box.x - 30, box.y - 20)
    await mouse('mouseReleased', box.x - 30, box.y - 20)
    await sleep(350)
    const freshZone = String(await page.evaluate('document.querySelector("#card input").value'))
    check(
      `${expected.lang}: dragging on the map marks a new area`,
      freshZone === `${expected.zoneWord} 3`,
      `card says "${freshZone}"`
    )
    await page.screenshot(`${expected.lang}-zones.png`)
    await page.evaluate(`(() => {
      const input = document.querySelector('#card input')
      input.value = 'Harbour'
      input.dispatchEvent(new Event('change'))
      input.blur()
    })()`)
    await sleep(350)
    check(
      `${expected.lang}: the area takes the name that is typed in it`,
      String(await page.evaluate('document.querySelector("#card input").value')) === 'Harbour'
    )
    // Back to the list: five of them, and the newest is there.
    await page.evaluate('document.querySelector("#card .row button").click()')
    await sleep(300)
    const five = await zoneCount()
    check(
      `${expected.lang}: the new area is in the list, with its name`,
      five === 3 &&
        String(
          await page.evaluate(
            '[...document.querySelectorAll("#card .zone-list button")].map((b) => b.textContent).join("|")'
          )
        ).includes('Harbour'),
      `counted ${five}`
    )
    // And a click on the map picks the area it lands on instead of making one.
    await page.evaluate('document.querySelectorAll("#card .zone-list button")[0].click()')
    await sleep(250)
    const picked = String(await page.evaluate('document.querySelector("#card h3 span").textContent'))
    check(
      `${expected.lang}: clicking an area of the list opens it`,
      picked === expected.zoneWord,
      `heading says ${picked}`
    )
    await press('Delete', 'Delete', 46)
    await sleep(300)
    const left = await zoneCount()
    check(
      `${expected.lang}: Delete takes the area away and leaves the ground`,
      left === 2,
      `counted ${left}`
    )

    // --- Placing a character and giving it words
    await page.evaluate("document.querySelectorAll('#characters .character')[1].click()")
    await mouse('mousePressed', box.x, box.y)
    await mouse('mouseReleased', box.x, box.y)
    await sleep(250)
    const cardName = String(
      await page.evaluate('document.querySelector("#card h3 span").textContent')
    ).trim()
    check(
      `${expected.lang}: a click places the picked character`,
      cardName === expected.farmer,
      `card says ${cardName}`
    )

    // --- Where a thing may walk: the rule of the body, not of the world
    check(
      `${expected.lang}: the card says where this one may walk`,
      (await page.evaluate(
        '[...document.querySelectorAll("#card select")].some((one) => one.dataset.field === "Where it can walk")'
      )) === true
    )
    await page.evaluate(`(() => {
      const select = [...document.querySelectorAll('#card select')].find(
        (one) => one.dataset.field === 'Where it can walk'
      )
      select.value = 'water'
      select.dispatchEvent(new Event('change', { bubbles: true }))
    })()`)
    await sleep(700)
    const withMoves = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    // Nobody else in the example village walks only in water, so one is one.
    const inWater = withMoves.places[0].characters.filter((one) => one.moves === 'water')
    check(
      `${expected.lang}: the choice is saved with the character`,
      inWater.length === 1,
      `${inWater.length} characters walk only in water`
    )
    check(
      `${expected.lang}: the card reads the choice back`,
      String(
        await page.evaluate(`(() => {
          const select = [...document.querySelectorAll('#card select')].find(
            (one) => one.dataset.field === 'Where it can walk'
          )
          return select ? select.value : 'no field'
        })()`)
      ) === 'water'
    )
    // Back to where it was, so the rest of the run measures what it meant to.
    await page.evaluate(`(() => {
      const select = [...document.querySelectorAll('#card select')].find(
        (one) => one.dataset.field === 'Where it can walk'
      )
      select.value = 'both'
      select.dispatchEvent(new Event('change', { bubbles: true }))
    })()`)
    await sleep(400)

    // --- Where it walks about: an area of the map is the pen of a neighbour
    const walkSelect = `[...document.querySelectorAll('#card select')].find((one) => one.dataset.field === 'Walks about in')`
    check(
      `${expected.lang}: the card says where this one walks about`,
      (await page.evaluate(`!!${walkSelect}`)) === true
    )
    const area = String(
      await page.evaluate(
        `(() => { const select = ${walkSelect}; return select ? select.options[1].value : '' })()`
      )
    )
    await page.evaluate(`(() => {
      const select = ${walkSelect}
      select.value = '${area}'
      select.dispatchEvent(new Event('change', { bubbles: true }))
    })()`)
    await sleep(700)
    const walking = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    const walkers = walking.places[0].characters.filter((one) => one.walkZoneId === area)
    check(
      `${expected.lang}: the area it walks in is saved with the character`,
      walkers.length === 1,
      `${walkers.length} walk in ${area}`
    )
    check(
      `${expected.lang}: the card reads the area back`,
      String(
        await page.evaluate(
          `(() => { const select = ${walkSelect}; return select ? select.value : 'no field' })()`
        )
      ) === area
    )
    // Back to standing where it was put, so the rest of the run measures what it
    // meant to measure.
    await page.evaluate(`(() => {
      const select = ${walkSelect}
      select.value = ''
      select.dispatchEvent(new Event('change', { bubbles: true }))
    })()`)
    await sleep(400)

    // --- A thing that waits for the story: the gate of its appearance
    check(
      `${expected.lang}: the card asks when this one appears`,
      (await page.evaluate('document.querySelectorAll("#card .appears .gate").length')) === 1
    )
    check(
      `${expected.lang}: and it begins with nothing to wait for`,
      (await page.evaluate('document.querySelectorAll("#card .appears .talk-test").length')) === 0
    )
    await page.evaluate('document.querySelector("#card .appears [data-act=add-test]").click()')
    await sleep(300)
    check(
      `${expected.lang}: a condition puts a question in the gate`,
      (await page.evaluate('document.querySelectorAll("#card .appears .talk-test").length')) === 1
    )
    check(
      `${expected.lang}: the question can name a flag or an errand`,
      (await page.evaluate(
        '[...document.querySelectorAll("#card .appears .talk-test select")][0].options.length'
      )) >= 1
    )
    await page.evaluate('document.querySelector("#card .appears .talk-test button").click()')
    await sleep(300)
    check(
      `${expected.lang}: taking the condition away leaves it always there`,
      (await page.evaluate('document.querySelectorAll("#card .appears .talk-test").length')) === 0
    )

    await page.evaluate(`(() => {
      const area = document.getElementById('lines')
      area.value = 'A line I wrote\\nAnd a second one'
      area.dispatchEvent(new Event('input', { bubbles: true }))
    })()`)
    await sleep(700)
    const withWords = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    const placed = withWords.places[0].characters.find(
      (character) => character.lines && character.lines[1] === 'And a second one'
    )
    check(
      `${expected.lang}: what you type is saved`,
      placed !== undefined && placed.lines[0] === 'A line I wrote'
    )

    // --- The conversation of that same person: a window, a node, an answer
    const talkButton = String(
      await page.evaluate('document.querySelector("#card [data-act=open-talk]").textContent')
    ).trim()
    check(
      `${expected.lang}: the card offers to write a conversation`,
      talkButton === expected.writeTalk,
      `button says ${talkButton}`
    )
    await page.evaluate('document.querySelector("#card [data-act=open-talk]").click()')
    await sleep(350)
    check(
      `${expected.lang}: the conversation window opens`,
      (await page.evaluate(
        'document.getElementById("talk-overlay").classList.contains("hidden")'
      )) === false
    )
    check(
      `${expected.lang}: a plain neighbour has no conversation yet`,
      (await page.evaluate('document.querySelectorAll("#talk-body .talk-empty").length')) === 1
    )
    await page.evaluate('document.querySelector("#talk-body [data-act=new-talk]").click()')
    await sleep(350)
    check(
      `${expected.lang}: writing one starts from the lines already there`,
      (await page.evaluate(
        '[...document.querySelectorAll("#talk-body .talk-line input")].map((node) => node.value).join("|")'
      )) === 'A line I wrote|And a second one'
    )
    await page.evaluate('document.querySelector("#talk-body [data-act=add-choice]").click()')
    await sleep(300)
    check(
      `${expected.lang}: an answer is a card of its own`,
      (await page.evaluate('document.querySelectorAll("#talk-body .talk-choice").length')) === 1 &&
        (await page.evaluate(
          '[...document.querySelectorAll("#talk-body .talk-choice [data-field]")].map((node) => node.dataset.field).join(",")'
        )) === 'The answer,The answer goes to,Only once'
    )
    await page.evaluate(`(() => {
      const input = document.querySelector('#talk-body .talk-choice-head input')
      input.value = 'A favour, then.'
      input.dispatchEvent(new Event('change', { bubbles: true }))
    })()`)
    await sleep(900)
    const withTalk = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    const writtenTalk = withTalk.conversations.find((one) => one.nodes[0].choices.length === 1)
    check(
      `${expected.lang}: the answer is written in the project`,
      writtenTalk !== undefined && writtenTalk.nodes[0].choices[0].text === 'A favour, then.',
      JSON.stringify(writtenTalk ? writtenTalk.nodes[0].choices : null)
    )
    check(
      `${expected.lang}: the conversation belongs to the character on the card`,
      writtenTalk !== undefined &&
        withTalk.places[0].characters.some(
          (one) => one.id === writtenTalk.ownerId && one.conversationId === writtenTalk.id
        )
    )
    await page.evaluate(`window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))`)
    await sleep(250)
    check(
      `${expected.lang}: Escape closes the conversation`,
      (await page.evaluate(
        'document.getElementById("talk-overlay").classList.contains("hidden")'
      )) === true
    )
    const talkAgain = String(
      await page.evaluate('document.querySelector("#card [data-act=open-talk]").textContent')
    ).trim()
    check(
      `${expected.lang}: the card says the conversation exists now`,
      talkAgain === expected.talk,
      `button says ${talkAgain}`
    )

    // --- The map of the story: the whole village at a glance
    await page.evaluate(openView('story'))
    await sleep(600)
    check(
      `${expected.lang}: the story map opens`,
      (await page.evaluate(
        'document.querySelector(`.view[data-view=trame]`).classList.contains("hidden")'
      )) === false
    )
    const cards = await page.evaluate('document.querySelectorAll(".trame-card").length')
    check(
      `${expected.lang}: the map draws the cards of the story`,
      cards >= 5,
      `cards: ${cards}`
    )
    check(
      `${expected.lang}: with the arrows between them`,
      (await page.evaluate('document.querySelectorAll(".trame-edge").length')) > 3
    )
    check(
      `${expected.lang}: and a chip for each thread of the village`,
      (await page.evaluate('document.querySelectorAll(".trame-chip").length')) === 2
    )
    // A card says what it changes, and opens where that is written.
    await page.evaluate(`(() => {
      const cards = [...document.querySelectorAll('.trame-card')]
      const one = cards.find((card) => card.dataset.id.startsWith('n:')) || cards[0]
      one.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    })()`)
    await sleep(400)
    check(
      `${expected.lang}: a card in hand says what it changes`,
      String(await page.evaluate('document.getElementById("trame-side").textContent')).includes(
        expected.changes
      )
    )
    await page.evaluate('document.querySelector("[data-act=open-place]").click()')
    await sleep(500)
    check(
      `${expected.lang}: the map opens the window where the card is written`,
      (await page.evaluate(
        'document.getElementById("talk-overlay").classList.contains("hidden")'
      )) === false
    )
    await page.evaluate(`window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))`)
    await sleep(300)
    await page.evaluate(openView('story'))
    await sleep(500)
    // A prop has no window of its own: opening it brings the map to the thing
    // and shows the card where it is written.
    await page.evaluate(openView('story'))
    await sleep(500)
    check(
      `${expected.lang}: the map draws the props of the world`,
      (await page.evaluate('document.querySelectorAll(".trame-card.prop").length')) >= 1
    )
    await page.evaluate(`(() => {
      const one = document.querySelectorAll('.trame-card.prop')[0]
      one.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    })()`)
    await sleep(350)
    await page.evaluate('document.querySelector("[data-act=open-place]").click()')
    await sleep(450)
    const propCard = String(
      await page.evaluate('document.querySelector("#card h3 span").textContent')
    ).trim()
    check(
      `${expected.lang}: opening a prop brings the map to its card`,
      propCard.length > 0,
      `card says ${propCard}`
    )
    await page.evaluate(openView('story'))
    await sleep(500)

    // Only what changes something, and the flags that could have been.
    const beforeFilter = await page.evaluate('document.querySelectorAll(".trame-card").length')
    await page.evaluate(`(() => {
      const box = [...document.querySelectorAll('.trame-bar input[type=checkbox]')][0]
      box.checked = true
      box.dispatchEvent(new Event('change', { bubbles: true }))
    })()`)
    await sleep(350)
    check(
      `${expected.lang}: the filter keeps only the cards that change something`,
      (await page.evaluate('document.querySelectorAll(".trame-card").length')) < beforeFilter
    )
    await page.evaluate(`(() => {
      const boxes = [...document.querySelectorAll('.trame-bar input[type=checkbox]')]
      boxes[0].checked = false
      boxes[0].dispatchEvent(new Event('change', { bubbles: true }))
      boxes[1].checked = true
      boxes[1].dispatchEvent(new Event('change', { bubbles: true }))
    })()`)
    await sleep(400)
    check(
      `${expected.lang}: the what-if mode offers the flags of the world`,
      (await page.evaluate('document.querySelectorAll(".trame-whatif-row").length')) >= 1
    )
    await page.evaluate(`window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))`)
    await sleep(300)
    check(
      `${expected.lang}: Escape closes the map`,
      (await page.evaluate(
        'document.querySelector(`.view[data-view=trame]`).classList.contains("hidden")'
      )) === true
    )

    // --- Asking somebody else
    // The picker hangs on a card with a conversation: the one in hand before this
    // point may be a prop, so a talk card is opened first.
    await page.evaluate(`(() => {
      const card = [...document.querySelectorAll('.trame-card.talk')][0]
      if (card) card.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    })()`)
    await sleep(400)
    await page.evaluate('document.querySelector("[data-act=open-place]").click()')
    await sleep(450)
    await page.evaluate('document.querySelector("#card button.link").click()')
    await sleep(300)
    check(
      `${expected.lang}: the AI picker opens from the dialogue card`,
      (await page.evaluate(
        'document.getElementById("ai-overlay").classList.contains("hidden")'
      )) === false
    )
    check(
      `${expected.lang}: five helpers, the free one chosen`,
      (await page.evaluate('document.querySelectorAll("#ai-body .ai-row").length')) === 5 &&
        (await page.evaluate(
          'document.querySelector("#ai-body .ai-row.chosen .ai-name").textContent'
        )) === 'Duck.ai'
    )
    await page.evaluate(`window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))`)
    await sleep(200)
    check(
      `${expected.lang}: Escape closes the AI picker`,
      (await page.evaluate(
        'document.getElementById("ai-overlay").classList.contains("hidden")'
      )) === true
    )

    await page.evaluate('document.querySelector("#card button.danger").click()')
    await sleep(250)
    check(
      `${expected.lang}: removing a character brings the tips back`,
      String(await page.evaluate('document.querySelector("#card .big").textContent')).trim() ===
        expected.nothing
    )

    // --- A portal is a wizard: the keyboard picks the cell, the wizard asks
    // where it comes out.
    const portalKinds = await page.evaluate('document.querySelectorAll("#portals .portal").length')
    check(
      `${expected.lang}: thirteen kinds of portal in the palette, transport and ship included`,
      portalKinds === 13,
      `kinds: ${portalKinds}`
    )
    await page.evaluate('document.querySelector("#portals .portal").click()')
    await sleep(150)
    check(
      `${expected.lang}: picking a portal arms the portal tool`,
      (await page.evaluate('document.querySelector("#portals .portal.active") !== null')) === true
    )
    await press('ArrowRight', 'ArrowRight', 39)
    await sleep(120)
    await press('Enter', 'Enter', 13)
    await sleep(350)
    check(
      `${expected.lang}: placing a portal opens the wizard`,
      (await page.evaluate(
        'document.getElementById("portal-overlay").classList.contains("hidden")'
      )) === false
    )
    // The other end: typed in, which is what the map preview is for when you
    // have a mouse.
    for (const [index, value] of [
      [0, '12'],
      [1, '9']
    ]) {
      await page.evaluate(`(() => {
        const input = document.querySelectorAll('#portal-body .triple input[type="number"]')[${index}]
        input.value = '${value}'
        input.dispatchEvent(new Event('change', { bubbles: true }))
      })()`)
      await sleep(250)
    }
    await page.evaluate('document.querySelector("#portal-body .row.end button.primary").click()')
    await sleep(600)
    const withPortal = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    check(
      `${expected.lang}: the wizard made a portal`,
      withPortal.places[0].portals.length === 2,
      `there are ${withPortal.places[0].portals.length}`
    )
    const cardPortal = String(
      await page.evaluate('document.querySelector("#card h3 span").textContent')
    ).trim()
    check(
      `${expected.lang}: the new portal opens its card`,
      cardPortal === expected.door,
      `card says ${cardPortal}`
    )
    const spelled = withPortal.places[0].portals[withPortal.places[0].portals.length - 1]
    check(
      `${expected.lang}: it comes out where the wizard said`,
      spelled.toCol === 12 && spelled.toRow === 9,
      `it points at ${spelled.toCol},${spelled.toRow}`
    )
    check(
      `${expected.lang}: the card of a door says which scene it opens into`,
      (await page.evaluate(
        `[...document.querySelectorAll('#card select')].some((node) => [...node.options].some((option) => option.textContent.trim() === '${expected.secondScene}'))`
      )) === true,
      'no select names the other scene'
    )
    await page.evaluate('document.querySelector("#card button.danger").click()')
    await sleep(900)
    const withoutPortal = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    check(
      `${expected.lang}: the portal can be removed again`,
      withoutPortal.places[0].portals.length === 1
    )

    // --- A ship is a place as well as a way in: the wizard builds its inside
    await page.evaluate(`document.querySelector('#portals .portal[data-portal="ship"]').click()`)
    await sleep(150)
    await press('ArrowRight', 'ArrowRight', 39)
    await sleep(120)
    await press('Enter', 'Enter', 13)
    await sleep(400)
    check(
      `${expected.lang}: a ship asks for an inside of its own`,
      await page.evaluate(`(() => /inside of its own|interno suo/i.test(document.getElementById('portal-body').textContent || ''))()`)
    )
    check(
      `${expected.lang}: and the wizard can build the deck for you`,
      await page.evaluate(`(() => {
        const button = [...document.querySelectorAll('#portal-body button')]
          .find((one) => /inside of the ship|interno della nave/i.test(one.textContent || ''))
        if (!button) return false
        button.click()
        return true
      })()`)
    )
    await sleep(900)
    const withDeck = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    // The deck is the last scene made: the starter village brought two with it.
    const deck = withDeck.places[withDeck.places.length - 1]
    check(
      `${expected.lang}: the deck is a scene of its own, with a door back out`,
      withDeck.places.length === 4 &&
        deck.portals.length === 1 &&
        deck.portals[0].placeId === withDeck.places[0].id,
      `places ${withDeck.places.length}, doors in the deck ${deck?.portals.length}`
    )
    check(
      `${expected.lang}: the ship now opens into it`,
      await page.evaluate(`(() => /opens into the scene|si apre nello scenario/i.test(document.getElementById('portal-body').textContent || ''))()`)
    )
    await page.evaluate('document.querySelector("#portal-body .row.end button.primary").click()')
    await sleep(700)
    const withShip = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    const shipPortal = withShip.places[0].portals.find((one) => one.kind === 'ship')
    check(
      `${expected.lang}: the ship lands in the deck scene, not in a meadow`,
      Boolean(shipPortal) &&
        shipPortal.placeId === withShip.places[withShip.places.length - 1].id,
      `ship opens into ${shipPortal?.placeId}`
    )
    await page.screenshot(`${language}-ship.png`)
    await page.evaluate('document.querySelector("#card button.danger").click()')
    await sleep(700)

    // --- A path leaves the picture and comes back in through the far side of
    // another scene, at the same distance along the border.
    await page.evaluate(`document.querySelector('#portals .portal[data-portal="edge"]').click()`)
    await sleep(150)
    await press('ArrowRight', 'ArrowRight', 39)
    await sleep(120)
    await press('Enter', 'Enter', 13)
    await sleep(400)
    const edgeSaid = await page.evaluate(
      'document.getElementById("portal-body").textContent || ""'
    )
    check(
      `${expected.lang}: a path says it comes out of the opposite border`,
      /opposite border|bordo opposto/i.test(edgeSaid),
      edgeSaid.slice(0, 80)
    )
    check(
      `${expected.lang}: and it offers the scenes to continue into`,
      (await page.evaluate(
        '[...document.querySelectorAll("#portal-body select")].some((one) => [...one.options].some((option) => option.textContent.trim() === ' +
          JSON.stringify(expected.secondScene) +
          '))'
      )) === true
    )
    await page.evaluate('document.querySelector("#portal-body .row.end button.primary").click()')
    await sleep(700)
    const withPath = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    const path = withPath.places[0].portals.find((one) => one.kind === 'edge')
    const far = withPath.places.find((one) => one.id === path?.placeId)
    // A scene with a wall round it has solid cells on the border itself, so the
    // path lands on the first cell the hero can stand on: one cell in.
    const onBorder =
      Boolean(path && far) &&
      (path.toCol <= 1 ||
        path.toRow <= 1 ||
        path.toCol >= far.map.cols - 2 ||
        path.toRow >= far.map.rows - 2)
    check(
      `${expected.lang}: the path lands on the border of the other scene`,
      Boolean(path) && path.placeId !== withPath.places[0].id && onBorder,
      `path to ${path?.placeId} at ${path?.toCol},${path?.toRow}`
    )
    await page.evaluate('document.querySelector("#card button.danger").click()')
    await sleep(700)

    // --- The scenes window: a cutscene is a list of steps
    await page.evaluate(openView('scenes'))
    await sleep(400)
    check(
      `${expected.lang}: the scenes window opens`,
      (await page.evaluate('document.querySelector(`.view[data-view=scenes]`).classList.contains("hidden")')) ===
        false
    )
    check(
      `${expected.lang}: the starter scene is listed`,
      (await page.evaluate('document.querySelectorAll("#scene-list .scene").length')) === 1
    )
    check(
      `${expected.lang}: its steps are listed`,
      (await page.evaluate('document.querySelectorAll("#scene-steps .step").length')) === 5
    )
    await page.evaluate('document.querySelector(\'.add-step\').click()')
    await sleep(400)
    check(
      `${expected.lang}: a step can be added`,
      (await page.evaluate('document.querySelectorAll("#scene-steps .step").length')) === 6
    )
    // --- Groups: a folder of steps that folds, plus copy and paste of steps
    await page.evaluate('document.querySelector(\'.add-group\').click()')
    await sleep(400)
    check(
      `${expected.lang}: a group can be added`,
      (await page.evaluate('document.querySelectorAll("#scene-steps .step").length')) === 7
    )
    const groupRow = '(() => [...document.querySelectorAll("#scene-steps .step")].find((r) => r.querySelector(".step-title").textContent.includes("New group")))()'
    await page.evaluate(`(${groupRow}).querySelector(".add-inside").click()`)
    await sleep(400)
    check(
      `${expected.lang}: a step can be added inside the group`,
      (await page.evaluate('document.querySelectorAll("#scene-steps .step[data-depth=\'1\']").length')) === 1
    )
    await page.evaluate(`(${groupRow}).querySelector(".fold").click()`)
    await sleep(300)
    check(
      `${expected.lang}: the group folds shut and hides its steps`,
      (await page.evaluate('document.querySelectorAll("#scene-steps .step").length')) === 7 &&
        (await page.evaluate('document.querySelectorAll("#scene-steps .step[data-depth=\'1\']").length')) === 0
    )
    await page.evaluate(`(${groupRow}).querySelector(".fold").click()`)
    await sleep(300)
    // Copy the first step, select it, and paste: the copy lands right after it.
    await page.evaluate(
      '(() => { const row = document.querySelector("#scene-steps .step[data-depth=\'0\']"); row.querySelector(".step-title").click() })()'
    )
    await sleep(300)
    await page.evaluate(
      '(() => { const row = document.querySelector("#scene-steps .step[data-depth=\'0\']"); row.querySelector(".copy").click() })()'
    )
    await sleep(300)
    check(
      `${expected.lang}: a copied step offers a paste button`,
      (await page.evaluate('document.querySelectorAll(".paste-steps").length')) === 1
    )
    await page.evaluate('document.querySelector(".paste-steps").click()')
    await sleep(600)
    check(
      `${expected.lang}: the paste lands after the selected step`,
      (await page.evaluate('document.querySelectorAll("#scene-steps .step").length')) === 9
    )
    const withGroup = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    const topSteps = withGroup.scenes[0].steps
    check(
      `${expected.lang}: the pasted step is a copy of the one before it, and the group is saved`,
      topSteps.length === 8 &&
        JSON.stringify(topSteps[1]) === JSON.stringify(topSteps[0]) &&
        topSteps.some((step) => step.kind === 'group'),
      `steps ${topSteps.map((step) => step.kind).join(',')}`
    )
    // Clean up, so the picture flow below finds the last plain step again.
    await page.evaluate(
      '(() => { const rows = [...document.querySelectorAll("#scene-steps .step[data-depth=\'0\']")]; rows[1].querySelector("button.tiny.danger").click() })()'
    )
    await sleep(400)
    await page.evaluate(`(${groupRow}).querySelector("button.tiny.danger").click()`)
    await sleep(400)
    check(
      `${expected.lang}: the group and the pasted step can be removed again`,
      (await page.evaluate('document.querySelectorAll("#scene-steps .step").length')) === 6
    )
    // --- A picture: a real PNG, measured, and put on the stage
    const logoPath = join(tmpdir(), 'lazy-e2e-logo.png')
    writeFileSync(logoPath, makeLogoPng())
    // The step just added is the one to edit: pick it, then make it a picture.
    await page.evaluate(
      '(() => { const rows = [...document.querySelectorAll("#scene-steps .step .step-title")]; rows[rows.length - 1].click() })()'
    )
    await sleep(350)
    await page.evaluate(
      '(() => { const pick = document.querySelector(".step-editor select[data-field=\'What happens\']"); pick.value = "picture"; pick.dispatchEvent(new Event("change")) })()'
    )
    await sleep(400)
    check(
      `${expected.lang}: a picture card browses the pictures of the world`,
      (await page.evaluate(
        'document.querySelectorAll(".step-editor select[data-field=\'Picture\']").length'
      )) === 1
    )
    // A native file dialog would stop the test, so the click is swallowed and
    // the file is handed to the same input the button would have opened.
    await page.evaluate(`(() => {
      const real = HTMLInputElement.prototype.click
      HTMLInputElement.prototype.click = function () {
        if (this.type === 'file') return
        return real.call(this)
      }
    })()`)
    await page.evaluate('document.querySelector(".step-editor button.import-picture").click()')
    await sleep(300)
    const tree = await page.send('DOM.getDocument', { depth: -1, pierce: true })
    const input = await page.send('DOM.querySelector', {
      nodeId: tree.root.nodeId,
      selector: '#picture-file'
    })
    await page.send('DOM.setFileInputFiles', { files: [logoPath], nodeId: input.nodeId })
    await sleep(1000)
    const withPicture = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    check(
      `${expected.lang}: the PNG is measured from its own bytes`,
      withPicture.pictures.length === 1 &&
        withPicture.pictures[0].width === 64 &&
        withPicture.pictures[0].height === 32,
      `pictures ${JSON.stringify(withPicture.pictures.map((one) => [one.width, one.height]))}`
    )
    const pictureStep = withPicture.scenes
      .flatMap((scene) => scene.steps)
      .find((step) => step.kind === 'picture')
    check(
      `${expected.lang}: and it lands in the step that asked for it`,
      Boolean(pictureStep) && pictureStep.pictureId === withPicture.pictures[0]?.id,
      `step ${JSON.stringify(pictureStep)}`
    )
    // The same picture becomes the logo of the menu, instead of the typed name.
    await page.evaluate('document.querySelector(`.view[data-view=scenes] .view-back`).click()')
    await sleep(200)
    await page.evaluate(openView('rules'))
    await sleep(250)
    await page.evaluate('document.querySelector(".rules-tabs .tab-opening").click()')
    await sleep(250)
    await page.evaluate(
      '(() => { const node = [...document.querySelectorAll("#rules-body select")].find((entry) => entry.dataset.field === "Title logo"); node.value = node.options[1].value; node.dispatchEvent(new Event("change")) })()'
    )
    // The same tab decides who makes the hero.
    await page.evaluate(
      '(() => { const node = [...document.querySelectorAll("#rules-body select")].find((entry) => entry.dataset.field === "Hero builder"); node.value = "on"; node.dispatchEvent(new Event("change")) })()'
    )
    await sleep(700)
    const withLogo = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    check(
      `${expected.lang}: the title can wear a logo instead of the name`,
      Boolean(withLogo.title.logoPictureId) &&
        withLogo.pictures.some((one) => one.id === withLogo.title.logoPictureId),
      `logo ${withLogo.title.logoPictureId}`
    )
    check(
      `${expected.lang}: the player can be given the hero to choose`,
      withLogo.rules.playerDoll === 'on',
      `rule ${withLogo.rules.playerDoll}`
    )
    await page.evaluate('document.querySelector(`.view[data-view=rules] .view-back`).click()')
    await sleep(300)
    await page.evaluate(openView('scenes'))
    await sleep(350)
    await page.screenshot(`${language}-scenes.png`)
    await page.evaluate('document.querySelector(`.view[data-view=scenes] .view-back`).click()')
    await sleep(200)
    check(
      `${expected.lang}: the scenes window closes`,
      (await page.evaluate('document.querySelector(`.view[data-view=scenes]`).classList.contains("hidden")')) ===
        true
    )

    // --- A sprite sheet: imported, then renamed, duplicated and removed from its card
    const walkerPath = join(tmpdir(), 'lazy-e2e-walker.png')
    writeFileSync(walkerPath, makeWalkerPng())
    await page.evaluate('document.getElementById("import-sprite").click()')
    await sleep(300)
    const spriteTree = await page.send('DOM.getDocument', { depth: -1, pierce: true })
    const spriteInput = await page.send('DOM.querySelector', {
      nodeId: spriteTree.root.nodeId,
      selector: '#sprite-file'
    })
    await page.send('DOM.setFileInputFiles', { files: [walkerPath], nodeId: spriteInput.nodeId })
    await sleep(1000)
    let withSheet = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    check(
      `${expected.lang}: a walker PNG is imported as a sprite sheet`,
      withSheet.assets.length === 1 && withSheet.assets[0].kind === 'walker',
      `assets ${JSON.stringify(withSheet.assets.map((a) => [a.name, a.kind]))}`
    )
    // Picking the sheet in the palette opens its card.
    await page.evaluate('document.querySelector("#sheets .sheet").click()')
    await sleep(400)
    check(
      `${expected.lang}: picking a sprite sheet opens its card`,
      (await page.evaluate('document.querySelector("#card [data-action=duplicate-sheet]") !== null')) === true &&
        (await page.evaluate('document.querySelector("#card [data-action=remove-sheet]") !== null')) === true
    )
    // Duplicate: two sheets, same pixels, different names.
    await page.evaluate('document.querySelector("#card [data-action=duplicate-sheet]").click()')
    await sleep(500)
    withSheet = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    check(
      `${expected.lang}: a sprite sheet can be duplicated`,
      withSheet.assets.length === 2 &&
        withSheet.assets[0].png === withSheet.assets[1].png &&
        withSheet.assets[0].id !== withSheet.assets[1].id &&
        withSheet.assets[1].name === `${withSheet.assets[0].name} (copy)`,
      `names ${JSON.stringify(withSheet.assets.map((a) => a.name))}`
    )
    // Rename the copy from the card.
    await page.evaluate(`(() => {
      const name = document.querySelector("#card input[data-field='Sheet name']")
      name.value = 'Blob copy'
      name.dispatchEvent(new Event('change'))
    })()`)
    await sleep(400)
    withSheet = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    check(
      `${expected.lang}: and renamed`,
      withSheet.assets.some((a) => a.name === 'Blob copy'),
      `names ${JSON.stringify(withSheet.assets.map((a) => a.name))}`
    )
    // Remove it: back to one sheet.
    await page.evaluate('document.querySelector("#card [data-action=remove-sheet]").click()')
    await sleep(500)
    withSheet = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    check(
      `${expected.lang}: and removed, with the card back to the remaining sheet`,
      withSheet.assets.length === 1 && withSheet.assets[0].name !== 'Blob copy',
      `names ${JSON.stringify(withSheet.assets.map((a) => a.name))}`
    )

    // --- The world window: size and transitions, and no rooms at all
    await page.evaluate(openView('world'))
    await sleep(400)
    check(
      `${expected.lang}: the world window opens`,
      (await page.evaluate('document.querySelector(`.view[data-view=world]`).classList.contains("hidden")')) ===
        false
    )
    check(
      `${expected.lang}: it lists no rooms, because a room is a scene`,
      (await page.evaluate('document.querySelectorAll("#world-body .room-card").length')) === 0,
      `rooms: ${await page.evaluate('document.querySelectorAll("#world-body .room-card").length')}`
    )
    check(
      `${expected.lang}: it still has the map size and the transitions`,
      (await page.evaluate(
        '[...document.querySelectorAll("#world-body input")].some((one) => one.dataset.field === "Columns") && [...document.querySelectorAll("#world-body input")].some((one) => one.dataset.field === "Rows") && [...document.querySelectorAll("#world-body select")].some((one) => one.dataset.field === "Default transition")'
      )) === true
    )
    check(
      `${expected.lang}: it offers the twelve transitions`,
      (await page.evaluate(
        '[...document.querySelectorAll("#world-body select")].find((one) => one.dataset.field === "Default transition").options.length'
      )) === 13
    )
    // The music of the scene: a place can carry its own song, or silence.
    check(
      `${expected.lang}: the world window offers the music of the scene`,
      (await page.evaluate(
        '[...document.querySelectorAll("#world-body select")].some((one) => one.dataset.field === "Music of this scene")'
      )) === true
    )
    await page.evaluate(`(() => {
      const song = [...document.querySelectorAll("#world-body select")].find((one) => one.dataset.field === "Music of this scene")
      song.value = "silence"
      song.dispatchEvent(new Event("change"))
    })()`)
    await sleep(500)
    const withPlaceSong = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    check(
      `${expected.lang}: a scene can be set to silence, and it is saved with the place`,
      withPlaceSong.places.some((p) => p.song === ''),
      `songs ${JSON.stringify(withPlaceSong.places.map((p) => p.song))}`
    )
    await page.evaluate(`(() => {
      const song = [...document.querySelectorAll("#world-body select")].find((one) => one.dataset.field === "Music of this scene")
      song.value = "keep"
      song.dispatchEvent(new Event("change"))
    })()`)
    await sleep(400)
    const backToKeep = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    check(
      `${expected.lang}: and back to "the music plays on"`,
      backToKeep.places.every((p) => p.song === null),
      `songs ${JSON.stringify(backToKeep.places.map((p) => p.song))}`
    )
    const placeCount = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8')).places.length
    check(
      `${expected.lang}: all the scenes open on one plane, one node each`,
      (await page.evaluate('document.querySelectorAll("#world-body .place-node").length')) ===
        placeCount &&
        (await page.evaluate('document.querySelectorAll("#world-body .place-node canvas").length')) ===
          placeCount
    )
    const linkCount = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8')).places.reduce(
      (sum, place) => sum + place.portals.filter((portal) => portal.placeId).length,
      0
    )
    check(
      `${expected.lang}: the links between scenes are dashed lines, one per portal between scenes`,
      (await page.evaluate('document.querySelectorAll("#world-body .plane-links line").length')) ===
        linkCount &&
        (await page.evaluate(
          'getComputedStyle(document.querySelector("#world-body .plane-links line")).strokeDasharray'
        )) !== 'none'
    )
    check(
      `${expected.lang}: the scene index lists every scene with its hex code, sub-scenes nested`,
      (await page.evaluate('document.querySelectorAll("#world-body .scene-row").length')) ===
        placeCount &&
        (await page.evaluate(
          '[...document.querySelectorAll("#world-body .scene-row .code")].map((n) => n.textContent)[0]'
        )) === '0001' &&
        (await page.evaluate(
          '[...document.querySelectorAll("#world-body .scene-row.child .code")].some((n) => n.textContent.startsWith("0001") && n.textContent.length > 4)'
        )) === true
    )
    await page.evaluate(
      '(() => { const s = document.querySelector("#world-body input[type=search]"); s.value = "zzz-no-match"; s.dispatchEvent(new Event("input")) })()'
    )
    await sleep(200)
    check(
      `${expected.lang}: the search filters the index down to nothing on a nonsense query`,
      (await page.evaluate('document.querySelectorAll("#world-body .scene-row").length')) === 0
    )
    await page.evaluate(
      '(() => { const s = document.querySelector("#world-body input[type=search]"); s.value = ""; s.dispatchEvent(new Event("input")) })()'
    )
    await page.evaluate('document.querySelector("#world-body .scene-row").dispatchEvent(new MouseEvent("dblclick", { bubbles: true }))')
    await sleep(400)
    check(
      `${expected.lang}: double-clicking a scene in the index opens it alone in its own window`,
      (await page.evaluate('document.getElementById("scene-overlay").classList.contains("hidden")')) ===
        false &&
        (await page.evaluate('document.querySelectorAll("#scene-window-body canvas").length')) === 1 &&
        (await page.evaluate('document.getElementById("scene-window-title").textContent')) === '0001 · The village'
    )
    await page.evaluate('document.getElementById("scene-window-close").click()')
    await sleep(200)
    await page.screenshot(`${language}-world.png`)
    await page.evaluate('document.querySelector(`.view[data-view=world] .view-back`).click()')
    await sleep(200)

    // --- The about box
    await page.evaluate('document.getElementById("about").click()')
    await sleep(400)
    check(
      `${expected.lang}: the about box opens`,
      (await page.evaluate('document.getElementById("about-overlay").classList.contains("hidden")')) ===
        false &&
        (await page.evaluate('document.querySelectorAll("#about-info dt").length')) >= 5
    )
    await page.screenshot(`${language}-about.png`)
    await page.evaluate('document.getElementById("about-close").click()')



    // --- The autosave exists and has the project in it
    await sleep(700)
    const draft = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    check(`${expected.lang}: the work saved itself`, draft.format === 'lazy-rpg-maker')
    check(`${expected.lang}: the draft has the characters`, draft.places[0].characters.length === 6)

    // --- Picking a character arms the placement tool
    await page.evaluate("document.querySelectorAll('#characters .character')[1].click()")
    check(
      `${expected.lang}: picking a character arms the placement tool`,
      (await page.evaluate(
        'document.querySelector("#characters .character.active") !== null'
      )) === true
    )

    await page.screenshot(`${language}-editor.png`)

    // --- A door one cell from the hero, pointing into the storeroom.
    // Walking to the village door would be a matter of milliseconds; a portal
    // next to the hero is the same code, and it cannot be missed.
    await page.evaluate(`window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))`)
    await sleep(150)
    await page.evaluate('document.querySelector("#portals .portal").click()')
    // The cursor lands on the hero: step right, where nobody stands, or Enter
    // would pick the hero up instead of starting a portal.
    await press('ArrowRight', 'ArrowRight', 39)
    await sleep(120)
    await press('ArrowRight', 'ArrowRight', 39)
    await sleep(150)
    await press('Enter', 'Enter', 13)
    await sleep(400)
    // The door opens into the storeroom, which is a scene of its own: the wizard
    // is told which one, and the cell of arrival belongs to that map.
    check(
      `${expected.lang}: a door is pointed at a scene, not at a room`,
      (await page.evaluate(`(() => {
        const select = [...document.querySelectorAll('#portal-body select')]
          .find((one) => one.dataset.field === 'Which scene')
        if (!select) return false
        select.value = 'p2'
        select.dispatchEvent(new Event('change', { bubbles: true }))
        return true
      })()`)) === true
    )
    await sleep(400)
    for (const [index, value] of [
      [0, '7'],
      [1, '14']
    ]) {
      await page.evaluate(`(() => {
        const input = document.querySelectorAll('#portal-body .triple input[type="number"]')[${index}]
        input.value = '${value}'
        input.dispatchEvent(new Event('change', { bubbles: true }))
      })()`)
      await sleep(250)
    }
    await page.evaluate('document.querySelector("#portal-body .row.end button.primary").click()')
    await sleep(800)
    const withUnderfoot = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    const underfoot = withUnderfoot.places[0].portals[withUnderfoot.places[0].portals.length - 1]
    check(
      `${expected.lang}: a portal next to the hero points at the storeroom`,
      underfoot.placeId === 'p2' && underfoot.toCol === 7 && underfoot.toRow === 14,
      `it points at ${underfoot.toCol},${underfoot.toRow}`
    )

    // --- The bag: what the hero can carry, and the money of the world
    await page.evaluate(openView('bag'))
    await sleep(400)
    check(
      `${expected.lang}: the bag window opens`,
      (await page.evaluate(
        'document.querySelector(`.view[data-view=bag]`).classList.contains("hidden")'
      )) === false
    )
    check(
      `${expected.lang}: the starter world already has its two things`,
      (await page.evaluate('document.querySelectorAll("#bag-body .item-card").length')) === 2
    )
    check(
      `${expected.lang}: the coins are there, and switched on`,
      (await page.evaluate('document.querySelectorAll("#bag-body .currency-card").length')) === 1 &&
        (await page.evaluate('document.querySelector("#bag-body .check input").checked')) === true
    )
    // The capacity of the bag is a number, and numbers are folded away.
    check(
      `${expected.lang}: how many kinds fit is folded away with the other numbers`,
      (await page.evaluate('document.getElementById("bag-body").innerText')).includes('How many kinds fit') ===
        false &&
        (await page.evaluate('document.querySelectorAll("#bag-body .numbers-toggle").length')) === 1
    )
    await page.evaluate('document.querySelector("#bag-body .numbers-toggle").click()')
    await sleep(400)
    check(
      `${expected.lang}: and one press brings it back`,
      (await page.evaluate('document.getElementById("bag-body").innerText')).includes('How many kinds fit')
    )
    await page.evaluate('document.querySelector("#bag-body .numbers-toggle").click()')
    await sleep(300)
    // Changing the bag changes the game: the style is saved with the project.
    await page.evaluate(`(() => {
      const select = [...document.querySelectorAll('#bag-body select')]
        .find((one) => [...one.options].some((option) => option.value === 'slots'))
      select.value = 'slots'
      select.dispatchEvent(new Event('change', { bubbles: true }))
    })()`)
    await sleep(700)
    const withBag = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    check(
      `${expected.lang}: the bag has a style, and it is saved`,
      withBag.bag && withBag.bag.style === 'slots',
      `style is ${withBag.bag && withBag.bag.style}`
    )
    await page.evaluate('document.querySelector(`.view[data-view=bag] .view-back`).click()')
    await sleep(200)

    // --- The quests: one in the starter world, and the panel that makes more
    await page.evaluate('document.getElementById("quests").click()')
    await sleep(400)
    check(
      `${expected.lang}: the quests window opens on the starter errand`,
      (await page.evaluate(
        'document.querySelector(`.view[data-view=quests]`).classList.contains("hidden")'
      )) === false &&
        (await page.evaluate('document.querySelectorAll("#quest-body .quest-card").length')) === 1
    )
    await page.evaluate(
      '[...document.querySelectorAll("#quest-body button")].find((one) => /quest|missione/i.test(one.textContent)).click()'
    )
    await sleep(400)
    // One screen: the archetypes to choose from, the two answers that matter,
    // and the lines already written.
    const panel = JSON.parse(
      await page.evaluate(`JSON.stringify({
        open: !document.getElementById('quest-wizard-overlay').classList.contains('hidden'),
        kinds: document.querySelectorAll('#quest-wizard-body .quest-kinds button').length,
        chosen: [...document.querySelectorAll('#quest-wizard-body .quest-kinds button')]
          .filter((one) => one.classList.contains('active')).length,
        fields: document.querySelectorAll('#quest-wizard-body .field').length,
        lines: [...document.querySelectorAll('#quest-wizard-body textarea')]
          .every((one) => one.value.trim().length > 0)
      })`)
    )
    check(
      `${expected.lang}: the errand panel is one screen and five archetypes`,
      panel.open && panel.kinds === 5 && panel.chosen === 1,
      JSON.stringify(panel)
    )
    check(
      `${expected.lang}: the name and the three lines are written before the maker types`,
      panel.fields >= 4 && panel.lines,
      JSON.stringify(panel)
    )
    // One click, because everything else was already there.
    await page.evaluate(
      'document.querySelector("#quest-wizard-body .row.end button.primary").click()'
    )
    await sleep(700)
    const withQuest = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    check(
      `${expected.lang}: the quest is in the project, with its three parts written`,
      withQuest.quests.length === 2 &&
        withQuest.quests[1].offer.length > 0 &&
        withQuest.quests[1].remind.length > 0 &&
        withQuest.quests[1].done.length > 0 &&
        withQuest.quests[1].giverId.length > 0,
      `quests: ${JSON.stringify(withQuest.quests.map((one) => [one.kind, one.giverId]))}`
    )
    await page.evaluate('document.querySelector(`.view[data-view=quests] .view-back`).click()')
    await sleep(200)

    // --- The rules window: water, hearts, the look of the words, and checks
    await page.evaluate(openView('rules'))
    await sleep(400)
    check(
      `${expected.lang}: the rules window opens`,
      (await page.evaluate(
        'document.querySelector(`.view[data-view=rules]`).classList.contains("hidden")'
      )) === false
    )
    check(
      `${expected.lang}: it offers five ways with water`,
      (await page.evaluate('document.querySelectorAll("#rules-body select option").length')) >= 14,
      `options: ${await page.evaluate('document.querySelectorAll("#rules-body select option").length')}`
    )
    await page.evaluate(`(() => {
      const select = document.querySelector('#rules-body select')
      select.value = 'drown'
      select.dispatchEvent(new Event('change', { bubbles: true }))
    })()`)
    await sleep(700)
    const withRules = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    check(
      `${expected.lang}: picking a rule saves it`,
      withRules.rules && withRules.rules.water === 'drown',
      `water is ${withRules.rules && withRules.rules.water}`
    )
    check(
      `${expected.lang}: a pointless combination is pointed out`,
      (await page.evaluate('document.querySelectorAll("#rules-body .issues li").length')) >= 1,
      `issues: ${await page.evaluate('document.querySelectorAll("#rules-body .issues li").length')}`
    )
    // --- The fight: pick a mechanic, and let the maker build its scene
    check(
      `${expected.lang}: the rules window lets a world say how it fights`,
      await page.evaluate(`(() => {
        const select = [...document.querySelectorAll('#rules-body select')]
          .find((one) => [...one.options].some((option) => option.value === 'turn-types'))
        if (!select) return false
        select.value = 'turn-types'
        select.dispatchEvent(new Event('change', { bubbles: true }))
        return true
      })()`)
    )
    await sleep(700)
    const withFight = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    check(
      `${expected.lang}: the mechanic is saved with the world`,
      withFight.combat && withFight.combat.kind === 'turn-types',
      `kind is ${withFight.combat && withFight.combat.kind}`
    )
    check(
      `${expected.lang}: it lists the pieces the mechanic needs`,
      (await page.evaluate('document.querySelectorAll("#rules-body .parts li").length')) >= 3,
      `parts: ${await page.evaluate('document.querySelectorAll("#rules-body .parts li").length')}`
    )
    // Six ways to fight and the one way not to: no more, so that each of them
    // can be explained and drawn.
    check(
      `${expected.lang}: seven ways to fight, the quiet one included`,
      (await page.evaluate(`(() => {
        const select = [...document.querySelectorAll('#rules-body select')].find((one) => one.dataset.field === 'Fighting style')
        return select ? select.options.length : 0
      })()`)) === 7
    )
    check(
      `${expected.lang}: the mechanic names a game a person can go and play`,
      (await page.evaluate('document.querySelector("#rules-body .combat-game")?.textContent ?? ""'))
        .includes('Game Boy'),
      `${await page.evaluate('document.querySelector("#rules-body .combat-game")?.textContent ?? "none"')}`
    )
    check(
      `${expected.lang}: and draws it while it plays`,
      (await page.evaluate('document.querySelectorAll("#rules-body .combat-demo").length')) === 1 &&
        (await page.evaluate('document.querySelector("#rules-body .combat-demo").width')) > 40
    )
    check(
      `${expected.lang}: the loop is written in the order it happens`,
      (await page.evaluate('document.querySelectorAll("#rules-body .how li").length')) >= 2
    )
    // The fight of the sliding mark is played with one press: the window has no
    // note under it, and the loop is the three steps of that press.
    const cursorShown = await page.evaluate(`(() => {
      const select = [...document.querySelectorAll('#rules-body select')].find((one) => one.dataset.field === 'Fighting style')
      if (!select) return false
      select.value = 'cursor-timing'
      select.dispatchEvent(new Event('change', { bubbles: true }))
      return true
    })()`)
    await sleep(700)
    // The warning of the window may also hold a check of the world: what counts
    // here is that this mechanic carries no "not playable" note.
    const cursorWarnings = await page.evaluate(
      '[...document.querySelectorAll("#rules-body .warning")].map((one) => one.textContent).join(" | ")'
    )
    check(
      `${expected.lang}: the fight of the sliding mark is played, not only described`,
      cursorShown === true &&
        !/Not playable/.test(cursorWarnings) &&
        (await page.evaluate('document.querySelectorAll("#rules-body .how li").length')) === 3,
      `warnings ${cursorWarnings}`
    )
    await page.evaluate(`(() => {
      const select = [...document.querySelectorAll('#rules-body select')].find((one) => one.dataset.field === 'Fighting style')
      if (select) {
        select.value = 'turn-types'
        select.dispatchEvent(new Event('change', { bubbles: true }))
      }
    })()`)
    await sleep(700)
    // The calm style has no battle screen: the window offers the farm rules
    // instead, and one click turns them on.
    await page.evaluate(`(() => {
      const select = [...document.querySelectorAll('#rules-body select')].find((one) => one.dataset.field === 'Fighting style')
      if (select) {
        select.value = 'time-energy'
        select.dispatchEvent(new Event('change', { bubbles: true }))
      }
    })()`)
    await sleep(700)
    const calmOffer = await page.evaluate(
      '[...document.querySelectorAll("#rules-body .note button")].map((one) => one.textContent).join(" | ")'
    )
    check(
      `${expected.lang}: the calm style offers the farm rules, not a scene`,
      /farm rules/i.test(calmOffer),
      `buttons ${calmOffer}`
    )
    await page.evaluate(`(() => {
      const node = [...document.querySelectorAll('#rules-body .note button')].find((one) => /farm rules/i.test(one.textContent))
      if (node) node.click()
    })()`)
    await sleep(700)
    const withFarm = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    check(
      `${expected.lang}: one click turns the farm rules on`,
      withFarm.farm && withFarm.farm.enabled === true,
      `farm ${withFarm.farm && withFarm.farm.enabled}`
    )
    // Back to the world the rest of the run was built on: no farm, the fight of
    // turns and types.
    await page.evaluate(`document.querySelector('.rules-tabs [data-tab=farm]').click()`)
    await sleep(200)
    await page.evaluate(`(() => {
      const select = [...document.querySelectorAll('#rules-body .rules-panel[data-tab=farm] select')].find((one) => one.dataset.field === 'Farming')
      if (select) {
        select.value = 'off'
        select.dispatchEvent(new Event('change', { bubbles: true }))
      }
    })()`)
    await sleep(600)
    await page.evaluate(`(() => {
      document.querySelector('.rules-tabs [data-tab=combat]').click()
      const select = [...document.querySelectorAll('#rules-body select')].find((one) => one.dataset.field === 'Fighting style')
      if (select) {
        select.value = 'turn-types'
        select.dispatchEvent(new Event('change', { bubbles: true }))
      }
    })()`)
    await sleep(700)
    // The style that fights on the map: also played, and also without a note.
    await page.evaluate(`(() => {
      const select = [...document.querySelectorAll('#rules-body select')].find((one) => one.dataset.field === 'Fighting style')
      if (select) {
        select.value = 'action-items'
        select.dispatchEvent(new Event('change', { bubbles: true }))
      }
    })()`)
    await sleep(700)
    const openWarnings = await page.evaluate(
      '[...document.querySelectorAll("#rules-body .warning")].map((one) => one.textContent).join(" | ")'
    )
    check(
      `${expected.lang}: the fight in the open is played, not only described`,
      !/Not playable/.test(openWarnings) &&
        (await page.evaluate('document.querySelectorAll("#rules-body .how li").length')) === 3,
      `warnings ${openWarnings}`
    )
    await page.evaluate(`(() => {
      const select = [...document.querySelectorAll('#rules-body select')].find((one) => one.dataset.field === 'Fighting style')
      if (select) {
        select.value = 'turn-types'
        select.dispatchEvent(new Event('change', { bubbles: true }))
      }
    })()`)
    await sleep(700)
    check(
      `${expected.lang}: it makes the battle scene for you`,
      await page.evaluate(`(() => {
        const button = document.querySelector('#rules-body .note button')
        if (!button) return false
        button.click()
        return true
      })()`)
    )
    await sleep(700)
    const withBattle = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    check(
      `${expected.lang}: the battle scene is in the project`,
      withBattle.scenes.some((scene) => scene.kind === 'battle'),
      `scenes: ${withBattle.scenes.map((scene) => scene.kind).join(',')}`
    )
    check(
      `${expected.lang}: it arrives with steps to edit, not empty`,
      (withBattle.scenes.find((scene) => scene.kind === 'battle')?.steps.length ?? 0) >= 4,
      `steps: ${withBattle.scenes.find((scene) => scene.kind === 'battle')?.steps.length}`
    )
    check(
      `${expected.lang}: the window now says where the fight is played`,
      (await page.evaluate('document.querySelectorAll("#rules-body .note button").length')) === 0 &&
        (await page.evaluate('document.querySelectorAll("#rules-body .note p").length')) >= 1
    )

    // --- The opening: two cards, then a menu
    check(
      `${expected.lang}: the rules window makes an opening scene`,
      await page.evaluate(`(() => {
        const button = document.querySelector('#rules-body [data-act="make-opening"]')
        if (!button) return false
        button.click()
        return true
      })()`)
    )
    await sleep(700)
    const withOpening = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    check(
      `${expected.lang}: the opening scene is in the project`,
      withOpening.scenes.some((scene) => scene.kind === 'title') &&
        withOpening.title &&
        withOpening.title.menu === true,
      `title: ${JSON.stringify(withOpening.title)}`
    )
    check(
      `${expected.lang}: it arrives with cards to read`,
      (withOpening.scenes.find((scene) => scene.kind === 'title')?.steps.length ?? 0) >= 2
    )
    check(
      `${expected.lang}: the window now says what the game opens with`,
      (await page.evaluate(`[...document.querySelectorAll('#rules-body button')]
        .filter((one) => one.textContent === 'Make the opening scene' || one.textContent === "Crea la scena d'apertura").length`)) === 0
    )

    // --- The hour and the journal: a clock the game keeps itself, and a page
    // the player can open
    check(
      `${expected.lang}: the rules window keeps a clock`,
      await page.evaluate(`(() => {
        const select = [...document.querySelectorAll('#rules-body select')]
          .find((one) => [...one.options].some((option) => option.value === 'real'))
        if (!select) return false
        select.value = 'game'
        select.dispatchEvent(new Event('change', { bubbles: true }))
        return true
      })()`)
    )
    await sleep(700)
    const withClock = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    check(
      `${expected.lang}: the clock is saved with the world`,
      withClock.time && withClock.time.mode === 'game',
      `time: ${JSON.stringify(withClock.time)}`
    )
    check(
      `${expected.lang}: a clock brings the hours it needs`,
      await page.evaluate(`(() => {
        const labels = [...document.querySelectorAll('#rules-body label')].map((one) => one.textContent || '')
        return labels.some((text) => text.includes('hour') || text.includes('ora'))
      })()`)
    )
    // The journal is the only select whose choice mentions the errands, in
    // either language: it is found by what it says, not by where it sits.
    const journalSelect = async (value) =>
      page.evaluate(`(() => {
        const select = [...document.querySelectorAll('#rules-body select')]
          .find((one) => [...one.options].some((option) => /quests|missioni/i.test(option.textContent || '')))
        if (!select) return false
        select.value = '${value}'
        select.dispatchEvent(new Event('change', { bubbles: true }))
        return true
      })()`)
    check(`${expected.lang}: the journal is a choice of the world`, await journalSelect('off'))
    await sleep(700)
    const withoutJournal = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    check(
      `${expected.lang}: a world can be saved without a journal`,
      withoutJournal.journal && withoutJournal.journal.enabled === false,
      `journal: ${JSON.stringify(withoutJournal.journal)}`
    )
    await journalSelect('on')
    await sleep(700)
    const withJournal = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    check(
      `${expected.lang}: the journal is saved with the world`,
      withJournal.journal && withJournal.journal.enabled === true,
      `journal: ${JSON.stringify(withJournal.journal)}`
    )

    check(
      `${expected.lang}: the menu of the game has two looks to choose from`,
      await page.evaluate(`(() => {
        const select = [...document.querySelectorAll('#rules-body select')]
          .find((one) => [...one.options].some((option) => option.value === 'full'))
        if (!select) return false
        select.value = 'full'
        select.dispatchEvent(new Event('change', { bubbles: true }))
        return true
      })()`)
    )
    await sleep(700)
    const withMenu = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    check(
      `${expected.lang}: the look of the menu is saved with the world`,
      withMenu.menu && withMenu.menu.style === 'full',
      `menu: ${JSON.stringify(withMenu.menu)}`
    )

    // Back to the safe rule for the rest of the run.
    await page.evaluate(`(() => {
      const select = document.querySelector('#rules-body select')
      select.value = 'block'
      select.dispatchEvent(new Event('change', { bubbles: true }))
    })()`)
    await sleep(400)
    await page.evaluate('document.querySelector(`.view[data-view=rules] .view-back`).click()')
    await sleep(200)

    // How much of the left edge of the picture is black: the world fills the
    // window, a menu does not.
    const darkEdge = async () =>
      page.evaluate(`(() => {
        const c = document.getElementById('play-canvas')
        const ctx = c.getContext('2d')
        const data = ctx.getImageData(0, 0, 8, c.height).data
        let dark = 0
        let total = 0
        for (let i = 0; i < data.length; i += 4) {
          total += 1
          if (data[i] < 40 && data[i + 1] < 40 && data[i + 2] < 40) dark += 1
        }
        return dark / total
      })()`)

    // The band in the middle of the canvas, which is the part a small scene does
    // not have to fill: a scene narrower than the window keeps its margins.
    const litMiddle = async () =>
      page.evaluate(`(() => {
        const c = document.getElementById('play-canvas')
        const ctx = c.getContext('2d')
        const x = Math.max(0, Math.round(c.width / 2) - 40)
        const data = ctx.getImageData(x, 0, 80, c.height).data
        let lit = 0
        let total = 0
        for (let i = 0; i < data.length; i += 4) {
          total += 1
          if (data[i] + data[i + 1] + data[i + 2] > 90) lit += 1
        }
        return lit / total
      })()`)

    // --- Play mode
    // The only moment this run raises its own window: a covered window stops its
    // animation frames, and the game would look frozen while it is only asleep.
    // Every check below reads the picture, so the picture has to be painted.
    await page.front()
    await page.evaluate('window.dispatchEvent(new KeyboardEvent("keydown", { key: "F5" }))')
    await sleep(500)
    check(
      `${expected.lang}: Play opens the game`,
      (await page.evaluate('document.getElementById("play-overlay").classList.contains("hidden")')) ===
        false
    )
    check(
      `${expected.lang}: the game canvas has a size`,
      (await page.evaluate('document.getElementById("play-canvas").width')) > 100
    )
    await page.screenshot(`${language}-opening.png`)
    // Two cards of about a second and a half, then the menu: the world is
    // behind a black screen until somebody chooses.
    await sleep(3600)
    const behindTheMenu = await darkEdge()
    check(
      `${expected.lang}: after the cards the game asks, on a black screen`,
      behindTheMenu > 0.5,
      `dark ${behindTheMenu}`
    )
    // The logo of the title, imported as a PNG, is what the menu shows: bright
    // pixels in the band where the name would have been.
    const logoInk = await page.evaluate(`(() => {
      const canvas = document.getElementById('play-canvas')
      const ink = canvas.getContext('2d')
      const x = Math.round(canvas.width * 0.2)
      const y = Math.round(canvas.height * 0.14)
      const data = ink.getImageData(x, y, Math.round(canvas.width * 0.6), Math.round(canvas.height * 0.28)).data
      let bright = 0
      for (let i = 0; i < data.length; i += 4) {
        if (data[i] > 180 && data[i + 1] > 180 && data[i + 2] > 180) bright += 1
      }
      return bright
    })()`)
    check(
      `${expected.lang}: the menu wears the logo, not the typed name`,
      logoInk > 200,
      `bright pixels ${logoInk}`
    )
    await page.screenshot(`${language}-menu.png`)
    await press('Enter', 'Enter', 13)
    await sleep(800)
    // The world lets the player choose the hero: the maker of heroes comes
    // first, and the world waits behind it.
    const creatorInk = await page.evaluate(`(() => {
      const canvas = document.getElementById('play-canvas')
      const ink = canvas.getContext('2d')
      const data = ink.getImageData(0, 0, canvas.width, canvas.height).data
      let lit = 0
      for (let i = 0; i < data.length; i += 4) {
        if (data[i] + data[i + 1] + data[i + 2] > 120) lit += 1
      }
      return lit
    })()`)
    check(
      `${expected.lang}: a new game opens with the maker of heroes`,
      creatorInk > 400,
      `lit pixels ${creatorInk}`
    )
    await page.screenshot(`${language}-creator.png`)
    // Nine rows down is Done; Enter begins the story with the hero just made.
    for (let i = 0; i < 9; i++) await press('ArrowDown', 'ArrowDown', 40)
    await sleep(250)
    await press('ArrowRight', 'ArrowRight', 39)
    await sleep(200)
    await press('Enter', 'Enter', 13)
    await sleep(900)
    const afterChoosing = await litMiddle()
    check(
      `${expected.lang}: choosing a new game opens the world`,
      afterChoosing > 0.6,
      `lit ${afterChoosing}`
    )
    // The whole frame went through the eight inks: the grass, the roofs and the
    // skin are colours of the house palette now, not a hundred shades.
    const inks = await page.evaluate(`(() => {
      const canvas = document.getElementById('play-canvas')
      const ink = canvas.getContext('2d')
      const x = Math.round(canvas.width * 0.2)
      const y = Math.round(canvas.height * 0.2)
      const data = ink.getImageData(x, y, Math.round(canvas.width * 0.5), Math.round(canvas.height * 0.4)).data
      const seen = new Set()
      for (let i = 0; i < data.length; i += 4) seen.add(data[i] + ',' + data[i + 1] + ',' + data[i + 2])
      return seen.size
    })()`)
    check(
      `${expected.lang}: the whole picture is reduced to the eight inks`,
      inks <= 9,
      `inks ${inks}`
    )
    const litPixels = await page.evaluate(`(() => {
      const c = document.getElementById('play-canvas')
      const ctx = c.getContext('2d')
      const data = ctx.getImageData(0, 0, c.width, c.height).data
      let lit = 0
      for (let i = 0; i < data.length; i += 4 * 97) if (data[i] + data[i + 1] + data[i + 2] > 60) lit++
      return lit
    })()`)
    check(`${expected.lang}: something is drawn in it`, litPixels > 200, `lit=${litPixels}`)
    await page.screenshot(`${language}-play.png`)

    // --- The bag in the game: I opens it, Escape closes it and does not leave
    await page.send('Input.dispatchKeyEvent', {
      type: 'keyDown',
      code: 'KeyI',
      key: 'i',
      windowsVirtualKeyCode: 73
    })
    await page.send('Input.dispatchKeyEvent', {
      type: 'keyUp',
      code: 'KeyI',
      key: 'i',
      windowsVirtualKeyCode: 73
    })
    await sleep(400)
    const bagPixels = await page.evaluate(`(() => {
      const c = document.getElementById('play-canvas')
      const ctx = c.getContext('2d')
      const data = ctx.getImageData(0, Math.floor(c.height * 0.8), c.width, 40).data
      let lit = 0
      for (let i = 0; i < data.length; i += 4 * 11) if (data[i] + data[i + 1] + data[i + 2] > 120) lit++
      return lit
    })()`)
    check(`${expected.lang}: I opens the bag over the game`, bagPixels > 40, `lit=${bagPixels}`)
    await page.screenshot(`${language}-bag.png`)
    await page.send('Input.dispatchKeyEvent', {
      type: 'keyDown',
      code: 'Escape',
      key: 'Escape',
      windowsVirtualKeyCode: 27
    })
    await page.send('Input.dispatchKeyEvent', {
      type: 'keyUp',
      code: 'Escape',
      key: 'Escape',
      windowsVirtualKeyCode: 27
    })
    await sleep(300)
    check(
      `${expected.lang}: Escape closes the bag and stays in the game`,
      (await page.evaluate(
        'document.getElementById("play-overlay").classList.contains("hidden")'
      )) === false
    )

    // --- The journal in the game: J opens a page over everything, and Escape
    // closes the page instead of leaving the game
    const stripColours = async () =>
      page.evaluate(`(() => {
        const c = document.getElementById('play-canvas')
        const ctx = c.getContext('2d')
        const data = ctx.getImageData(0, 0, c.width, Math.floor(c.height * 0.3)).data
        const counts = new Map()
        let total = 0
        let light = 0
        for (let i = 0; i < data.length; i += 4 * 13) {
          const key = data[i] + ',' + data[i + 1] + ',' + data[i + 2]
          counts.set(key, (counts.get(key) || 0) + 1)
          light += data[i] + data[i + 1] + data[i + 2]
          total += 1
        }
        let best = 0
        for (const value of counts.values()) if (value > best) best = value
        return { flat: best / total, colours: counts.size, light: light / total }
      })()`)
    const worldStrip = await stripColours()
    await page.send('Input.dispatchKeyEvent', {
      type: 'keyDown',
      code: 'KeyJ',
      key: 'j',
      windowsVirtualKeyCode: 74
    })
    await page.send('Input.dispatchKeyEvent', {
      type: 'keyUp',
      code: 'KeyJ',
      key: 'j',
      windowsVirtualKeyCode: 74
    })
    await sleep(400)
    const journalStrip = await stripColours()
    check(
      `${expected.lang}: J opens the journal over the world`,
      journalStrip.flat > 0.5 && journalStrip.flat > worldStrip.flat,
      `flat ${worldStrip.flat.toFixed(2)} -> ${journalStrip.flat.toFixed(2)}`
    )
    await page.screenshot(`${language}-journal.png`)
    await page.send('Input.dispatchKeyEvent', {
      type: 'keyDown',
      code: 'Escape',
      key: 'Escape',
      windowsVirtualKeyCode: 27
    })
    await page.send('Input.dispatchKeyEvent', {
      type: 'keyUp',
      code: 'Escape',
      key: 'Escape',
      windowsVirtualKeyCode: 27
    })
    await sleep(400)
    const afterJournal = await stripColours()
    check(
      `${expected.lang}: Escape closes the journal and the game goes on`,
      Math.abs(afterJournal.flat - worldStrip.flat) < 0.12 &&
        afterJournal.flat < journalStrip.flat &&
        (await page.evaluate(
          'document.getElementById("play-overlay").classList.contains("hidden")'
        )) === false,
      `flat ${worldStrip.flat.toFixed(2)} -> ${journalStrip.flat.toFixed(2)} -> ${afterJournal.flat.toFixed(2)}`
    )

    // --- The menu of the game: M opens it, saving writes a slot of its own
    const worldFlat = await stripColours()
    await press('KeyM', 'm', 77)
    await sleep(400)
    const menuFlat = await stripColours()
    // A box of the game is a little see-through, so it is the light of the strip
    // that tells a menu from a meadow, not the flatness of it.
    check(
      `${expected.lang}: M opens the menu of the game over the world`,
      Math.abs(menuFlat.light - worldFlat.light) > 8,
      `light ${worldFlat.light.toFixed(0)} -> ${menuFlat.light.toFixed(0)}`
    )
    await page.screenshot(`${language}-menu.png`)
    // The bag, the journal, then saving: two steps down and Enter.
    await press('ArrowDown', 'ArrowDown', 40)
    await sleep(120)
    await press('ArrowDown', 'ArrowDown', 40)
    await sleep(150)
    await press('Enter', 'Enter', 13)
    await sleep(400)
    const picking = await stripColours()
    check(
      `${expected.lang}: saving asks which slot`,
      Math.abs(picking.light - worldFlat.light) > 8,
      `light ${picking.light.toFixed(0)}`
    )
    await page.screenshot(`${language}-save.png`)
    await press('Enter', 'Enter', 13)
    await sleep(500)
    const slotText = await page.evaluate(`(() => {
      const key = Object.keys(localStorage).find((one) => one.includes('/slot/0'))
      return key ? localStorage.getItem(key) || '' : ''
    })()`)
    check(
      `${expected.lang}: the slot is written, under the name of the game`,
      slotText.length > 80 && slotText.includes('"minutes"'),
      `slot length ${slotText.length}`
    )
    // Back in the game, and the menu now offers to load it.
    await press('KeyM', 'm', 77)
    await sleep(350)
    await press('ArrowDown', 'ArrowDown', 40)
    await sleep(100)
    await press('ArrowDown', 'ArrowDown', 40)
    await sleep(100)
    await press('ArrowDown', 'ArrowDown', 40)
    await sleep(100)
    await press('Enter', 'Enter', 13)
    await sleep(350)
    const loading = await stripColours()
    check(
      `${expected.lang}: the menu now has a game to load`,
      Math.abs(loading.light - worldFlat.light) > 8,
      `light ${loading.light.toFixed(0)}`
    )
    await press('Escape', 'Escape', 27)
    await sleep(200)
    await press('Escape', 'Escape', 27)
    await sleep(250)
    check(
      `${expected.lang}: backing out of the menu leaves the game running`,
      (await page.evaluate(
        'document.getElementById("play-overlay").classList.contains("hidden")'
      )) === false
    )

    // --- Walking into the front door: a portal, a fade, and another scene
    const outInTheMeadow = await litMiddle()
    check(
      `${expected.lang}: the village is painted in the middle of the window`,
      outInTheMeadow > 0.6,
      `lit ${outInTheMeadow}`
    )
    const hold = async (key, code, vk, ms) => {
      await page.send('Input.dispatchKeyEvent', {
        type: 'keyDown',
        key,
        code,
        windowsVirtualKeyCode: vk
      })
      await sleep(ms)
      await page.send('Input.dispatchKeyEvent', {
        type: 'keyUp',
        key,
        code,
        windowsVirtualKeyCode: vk
      })
    }
    // The portal is one cell to the right of the hero: a short walk into it is
    // the whole trip, and it cannot be missed.
    await hold('ArrowRight', 'ArrowRight', 39, 260)
    await sleep(2400)
    // The game writes itself down when the hero lands: the place it names is the
    // scene the door opened into.
    const arrived = await page.evaluate(`(() => {
      const key = Object.keys(localStorage).find(
        (one) => one.startsWith('lazy-rpg-maker/save/') && !one.includes('/slot/')
      )
      if (!key) return ''
      try {
        return JSON.parse(localStorage.getItem(key) || '{}').placeId || ''
      } catch {
        return ''
      }
    })()`)
    check(
      `${expected.lang}: the front door takes you into the storeroom`,
      arrived === 'p2',
      `the hero is in ${arrived || 'no scene'}`
    )
    // The storeroom is narrower than the window, so the picture has black margins
    // on both sides: the map ends where it ends, and nothing is invented there.
    const inside = await darkEdge()
    check(
      `${expected.lang}: the margins of the storeroom are black`,
      inside > 0.5,
      `dark edge ${inside}`
    )
    await page.screenshot(`${language}-inside.png`)

    await page.evaluate('window.dispatchEvent(new KeyboardEvent("keydown", { code: "Escape" }))')
    await sleep(300)
    check(
      `${expected.lang}: Escape comes back to the editor`,
      (await page.evaluate('document.getElementById("play-overlay").classList.contains("hidden")')) ===
        true
    )

    // --- A person made of layers: one body, then the clothes on top of it
    // The middle of the map: where the farmer of the first click stands, so this
    // selects a person either way — the one already there, or a new mage.
    await page.evaluate("document.querySelectorAll('#characters .character')[2].click()")
    await mouse('mousePressed', box.x, box.y)
    await mouse('mouseReleased', box.x, box.y)
    await sleep(350)
    const card = String(await page.evaluate('document.getElementById("card").textContent.slice(0, 40)'))
    check(
      `${expected.lang}: a person can be shaped instead of drawn`,
      (await page.evaluate('document.querySelectorAll(".doll-editor select").length')) >= 1,
      `card says ${card}`
    )
    await page.evaluate(
      '(() => { const node = document.querySelector("[data-doll=\'looks\']"); if (!node) return false; node.value = "doll"; node.dispatchEvent(new Event("change")); return true })()'
    )
    await sleep(400)
    check(
      `${expected.lang}: the doll is a 48 by 96 walk, drawn at once`,
      (await page.evaluate(
        '(() => { const node = document.querySelector(".doll-preview"); return node ? node.width + "x" + node.height : "none" })()'
      )) === '48x96'
    )
    const dollInk = async () =>
      page.evaluate(`(() => {
        const node = document.querySelector('.doll-preview')
        if (!node) return 0
        const data = node.getContext('2d').getImageData(0, 0, node.width, node.height).data
        let painted = 0
        for (let i = 3; i < data.length; i += 4) if (data[i] > 0) painted += 1
        return painted
      })()`)
    const skull = await page.evaluate(
      '(() => { const node = document.querySelector(".doll-preview"); return node ? node.toDataURL() : "" })()'
    )
    check(`${expected.lang}: the preview is a person, not an empty box`, (await dollInk()) > 300)
    await page.evaluate(
      '(() => { const node = document.querySelector("[data-doll=\'hair\']"); if (!node) return false; node.value = "long"; node.dispatchEvent(new Event("change")); return true })()'
    )
    await sleep(400)
    check(
      `${expected.lang}: changing the hair changes the person`,
      (await page.evaluate(
        '(() => { const node = document.querySelector(".doll-preview"); return node ? node.toDataURL() : "" })()'
      )) !== skull
    )
    await sleep(700)
    const withDoll = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    const shaped = withDoll.places[0].characters.find((one) => one.doll)
    check(
      `${expected.lang}: the recipe is saved with the world`,
      shaped !== undefined && shaped.doll.hair === 'long',
      `doll: ${JSON.stringify(shaped && shaped.doll)}`
    )
    await page.evaluate(
      '(() => { const node = document.querySelector(".doll-drawing"); if (node) node.click() })()'
    )
    await sleep(700)
    const plain = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    check(
      `${expected.lang}: and it can go back to the drawing that comes with the app`,
      plain.places[0].characters.every((one) => !one.doll)
    )
    // One last doll, so the exported game has a person of layers to draw.
    await page.evaluate(
      '(() => { const node = document.querySelector("[data-doll=\'looks\']"); if (!node) return false; node.value = "doll"; node.dispatchEvent(new Event("change")); return true })()'
    )
    await sleep(500)
    await page.evaluate(
      '(() => { const node = document.querySelector(".doll-surprise"); if (node) node.click() })()'
    )
    await sleep(700)

    // --- The menu beside the thing: the commands of what stands there
    // Without a mouse first, because it also says where the hero is: Escape lets
    // go of the cursor, a cursor that is nowhere starts on the hero again.
    const escapeKey = async () => {
      await page.send('Input.dispatchKeyEvent', { type: 'keyDown', code: 'Escape', key: 'Escape', windowsVirtualKeyCode: 27 })
      await page.send('Input.dispatchKeyEvent', { type: 'keyUp', code: 'Escape', key: 'Escape', windowsVirtualKeyCode: 27 })
    }
    const shiftF10 = async () => {
      await page.send('Input.dispatchKeyEvent', {
        type: 'keyDown',
        code: 'F10',
        key: 'F10',
        windowsVirtualKeyCode: 121,
        modifiers: 8
      })
      await page.send('Input.dispatchKeyEvent', {
        type: 'keyUp',
        code: 'F10',
        key: 'F10',
        windowsVirtualKeyCode: 121,
        modifiers: 8
      })
    }
    const menuOpen = () =>
      page.evaluate('document.querySelectorAll(\'[data-menu="open"]\').length')
    const menuItems = () =>
      page.evaluate('document.querySelectorAll(\'[data-menu="open"] .context-item\').length')
    const menuTitle = () =>
      page.evaluate('document.querySelector(\'[data-menu="open"] .context-title\')?.textContent ?? "none"')

    await page.evaluate('document.getElementById("map").focus()')
    await escapeKey()
    await sleep(250)
    await shiftF10()
    await sleep(350)
    check(
      `${expected.lang}: Shift+F10 opens the menu of the cell under the cursor`,
      (await menuOpen()) === 1 && (await menuItems()) === 1 && (await menuTitle()).trim() === expected.hero,
      `${await menuOpen()} menus, ${await menuItems()} items, "${await menuTitle()}"`
    )
    check(
      `${expected.lang}: the menu never leaves the window`,
      (await page.evaluate(`(() => {
        const r = document.querySelector('[data-menu="open"]').getBoundingClientRect()
        return r.left >= 0 && r.top >= 0 &&
          r.right <= window.innerWidth + 1 && r.bottom <= window.innerHeight + 1
      })()`)) === true
    )
    // Where the menu put itself: that corner is the cell it belongs to, so the
    // mouse can be tried on the very same cell.
    const anchor = await page.evaluate(`(() => {
      const r = document.querySelector('[data-menu="open"]').getBoundingClientRect()
      return { x: r.left + 3, y: r.top + 3 }
    })()`)
    await escapeKey()
    await sleep(300)
    check(
      `${expected.lang}: Escape closes the menu and stops there`,
      (await menuOpen()) === 0 &&
        String(await page.evaluate('document.querySelector("#card h3 span").textContent')).trim() ===
          expected.hero
    )
    await rightClick(anchor.x, anchor.y)
    await sleep(400)
    check(
      `${expected.lang}: the right button opens the menu of what is under it`,
      (await menuOpen()) === 1 && (await menuItems()) === 1 && (await menuTitle()).trim() === expected.hero,
      `${await menuOpen()} menus, ${await menuItems()} items, "${await menuTitle()}"`
    )
    await escapeKey()
    await sleep(300)

    // --- Another one like this, from the card of a farmer put down by hand
    await page.evaluate(
      `[...document.querySelectorAll('#characters .character')].find((node) => ['Farmer', 'Contadino'].includes(node.getAttribute('aria-label'))).click()`
    )
    await sleep(300)
    // Away from the middle and from the cell the horse uses in a moment.
    await mouse('mousePressed', box.x - 180, box.y + 120)
    await mouse('mouseReleased', box.x - 180, box.y + 120)
    await sleep(600)
    check(
      `${expected.lang}: a farmer is in hand, with the commands of a person`,
      String(await page.evaluate('document.querySelector("#card h3 span").textContent')).trim() ===
        expected.farmer &&
        (await page.evaluate('document.querySelectorAll(\'[data-act="duplicate-character"]\').length')) === 1
    )
    // --- An errand starts at the person: the menu of who stands there. The
    // farmer was put down at that point of the window, so the right button there
    // is the right button on the farmer.
    await rightClick(box.x - 180, box.y + 120)
    await sleep(350)
    const errandMenu = JSON.parse(
      await page.evaluate(
        `JSON.stringify([...document.querySelectorAll('[data-menu="open"] .context-item')].map((one) => one.textContent))`
      )
    )
    check(
      `${expected.lang}: a person in the world is given an errand from their menu`,
      errandMenu.length === 4 && errandMenu.some((one) => /errand/i.test(one)),
      JSON.stringify(errandMenu)
    )
    await page.evaluate(
      `[...document.querySelectorAll('[data-menu="open"] .context-item')].find((one) => /errand/i.test(one.textContent)).click()`
    )
    await sleep(450)
    const fromMenu = JSON.parse(
      await page.evaluate(`JSON.stringify({
        open: !document.getElementById('quest-wizard-overlay').classList.contains('hidden'),
        giver: document.querySelector('#quest-wizard-body select')?.selectedOptions[0]?.textContent ?? ''
      })`)
    )
    check(
      `${expected.lang}: the panel opens on that person, with the archetype chosen`,
      fromMenu.open && /farmer/i.test(fromMenu.giver),
      JSON.stringify(fromMenu)
    )
    await page.evaluate(
      'document.querySelector("#quest-wizard-body .row.end button.ghost").click()'
    )
    await sleep(300)

    const countBefore = await characterCount()
    const farmersBefore = JSON.parse(
      readFileSync(join(app.userData, 'draft.json'), 'utf8')
    ).places[0].characters.filter((one) => one.kind === 'farmer').length
    await page.evaluate('document.querySelector(\'[data-act="duplicate-character"]\').click()')
    await sleep(900)
    check(
      `${expected.lang}: Duplicate puts another one in the world`,
      (await characterCount()) === countBefore + 1,
      `${countBefore} → ${await characterCount()}`
    )
    check(
      `${expected.lang}: the copy is the one now in hand, and it is the same kind`,
      String(await page.evaluate('document.querySelector("#card h3 span").textContent')).trim() ===
        expected.farmer
    )
    const withCopy = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    const farmers = withCopy.places[0].characters.filter((one) => one.kind === 'farmer')
    check(
      `${expected.lang}: the copy stands on its own cell, not on the original`,
      farmers.length >= farmersBefore + 1 &&
        new Set(farmers.map((one) => `${one.x},${one.y}`)).size === farmers.length,
      `${farmers.map((one) => `${one.x},${one.y}`).join(' ')}`
    )
    // A copy is a change like any other: one undo, and the scene is as it was.
    await page.evaluate('document.getElementById("undo").click()')
    await sleep(600)
    check(
      `${expected.lang}: undo takes the copy away`,
      (await characterCount()) === countBefore,
      `${await characterCount()} against ${countBefore}`
    )

    // --- A horse: the hero can ride it, and the card says how
    await page.evaluate(
      `[...document.querySelectorAll('#characters .character')].find((node) => ['Horse', 'Cavallo'].includes(node.getAttribute('aria-label'))).click()`
    )
    // Click a cell that is grass and empty in the world right now, at its real
    // screen point: a fixed offset would land wherever the village has a sign.
    const draftNow = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    const place0 = draftNow.places[0]
    const emptyCell = (() => {
      for (let row = 1; row < place0.map.rows - 1; row++) {
        for (let col = 1; col < place0.map.cols - 1; col++) {
          if (place0.map.ground[row * place0.map.cols + col] !== 0) continue
          const taken = place0.characters.some((c) => Math.floor(c.x) === col && Math.floor(c.y) === row)
          if (!taken) return { col, row }
        }
      }
      return null
    })()
    const horsePoint = await page.evaluate(
      `window.lazyEditor.clientFromCell(${emptyCell.col}, ${emptyCell.row})`
    )
    await mouse('mousePressed', horsePoint.x, horsePoint.y)
    await mouse('mouseReleased', horsePoint.x, horsePoint.y)
    await sleep(400)
    check(
      `${expected.lang}: the click puts a horse where there was grass`,
      String(await page.evaluate('document.querySelector("#card h3 span").textContent')).trim() ===
        expected.horse,
      `card says ${String(await page.evaluate('document.querySelector("#card h3 span").textContent')).trim()}`
    )
    check(
      `${expected.lang}: a horse arrives ready to be ridden`,
      (await page.evaluate(
        '(() => { const node = [...document.querySelectorAll("#card input")].find((entry) => entry.dataset.field === "Ride"); return node ? node.checked : "none" })()'
      )) === true
    )
    check(
      `${expected.lang}: it says how fast, and that it does not float`,
      (await page.evaluate(
        '(() => { const speed = [...document.querySelectorAll("#card select")].find((entry) => entry.dataset.field === "Ride speed"); const floats = [...document.querySelectorAll("#card input")].find((entry) => entry.dataset.field === "Ride floats"); return speed && floats ? speed.options.length + "/" + floats.checked : "none" })()'
      )) === '4/false'
    )
    await page.evaluate(
      '(() => { const node = [...document.querySelectorAll("#card input")].find((entry) => entry.dataset.field === "Ride"); node.checked = false; node.dispatchEvent(new Event("change")) })()'
    )
    await sleep(700)
    const noRide = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    check(
      `${expected.lang}: the ride can be taken away, and then it only talks`,
      noRide.places[0].characters.some((one) => one.kind === 'horse' && one.ride === null)
    )
    await page.evaluate(
      '(() => { const node = [...document.querySelectorAll("#card input")].find((entry) => entry.dataset.field === "Ride"); node.checked = true; node.dispatchEvent(new Event("change")) })()'
    )
    await sleep(700)
    const withRide = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    check(
      `${expected.lang}: and given back, three times a walk`,
      withRide.places[0].characters.some(
        (one) => one.kind === 'horse' && one.ride && one.ride.speed === 3 && one.ride.floats === false
      )
    )
    await page.evaluate(
      '(() => { const node = [...document.querySelectorAll("#card button")].find((entry) => entry.className.includes("danger")); if (node) node.click() })()'
    )
    await sleep(700)
    const noHorse = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    check(
      `${expected.lang}: and the horse can be taken out of the world again`,
      !noHorse.places[0].characters.some((one) => one.kind === 'horse')
    )

    // --- A character in four steps: who, the look, the talk, the cell
    const countBeforeSteps = await characterCount()
    const idsBefore = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
      .places[0].characters.map((one) => one.id)
    await page.evaluate('document.getElementById("character-new").click()')
    await sleep(600)
    check(
      `${expected.lang}: the character button opens the four steps`,
      (await page.evaluate('!document.getElementById("steps-overlay").classList.contains("hidden")')) ===
        true &&
        (await page.evaluate('document.querySelectorAll("#steps-body .steps-tab").length')) === 4 &&
        (await page.evaluate('document.querySelectorAll("#steps-body .steps-row").length')) ===
          countBeforeSteps,
      `${await page.evaluate('document.querySelectorAll("#steps-body .steps-row").length')} rows against ${countBeforeSteps}`
    )
    check(
      `${expected.lang}: the list comes first, and the look waits for somebody`,
      (await page.evaluate('document.querySelector("#steps-body .steps-tab.active").dataset.step')) === '0' &&
        (await page.evaluate('document.querySelectorAll("#steps-body .steps-tab")[1].disabled')) === true
    )
    // One new farmer, and the window goes on to the look by itself.
    await page.evaluate('document.querySelector("#steps-body .steps-kinds [data-kind=\'farmer\']").click()')
    await sleep(800)
    check(
      `${expected.lang}: choosing a kind adds one and moves on to the look`,
      (await characterCount()) === countBeforeSteps + 1 &&
        (await page.evaluate('document.querySelector("#steps-body .steps-tab.active").dataset.step')) ===
          '1' &&
        (await page.evaluate('document.querySelectorAll("#steps-body .doll-editor select").length')) >= 1 &&
        String(await page.evaluate('document.querySelector("#card h3 span").textContent')).trim() ===
          expected.farmer,
      `${countBeforeSteps} → ${await characterCount()}`
    )
    check(
      `${expected.lang}: the two windows show the same person`,
      String(await page.evaluate('document.querySelector("#card h3 span").textContent')).trim() ===
        String(await page.evaluate('document.querySelector("#steps-body .steps-now").textContent')).trim()
    )
    // The talk step, and a line typed there is the line of the world.
    await page.evaluate('document.querySelectorAll("#steps-body .steps-tab")[2].click()')
    await sleep(400)
    check(
      `${expected.lang}: the talk step has the lines and the conversation`,
      (await page.evaluate('document.querySelectorAll("#steps-body textarea").length')) === 1 &&
        (await page.evaluate('document.querySelectorAll("#steps-body [data-act=\'open-talk\']").length')) === 1
    )
    await page.evaluate(`(() => {
      const area = document.querySelector('#steps-body textarea')
      area.focus()
      area.value = 'Mind the step.'
      area.dispatchEvent(new Event('input'))
    })()`)
    await sleep(900)
    const typed = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    const made = typed.places[0].characters.find((one) => !idsBefore.includes(one.id))
    check(
      `${expected.lang}: what is typed there is written in the scene`,
      made !== undefined && made.lines.includes('Mind the step.'),
      made ? made.lines.join(' / ') : 'no new character'
    )
    // The last step, the cell, and the way back beside the hero.
    await page.evaluate('document.querySelectorAll("#steps-body .steps-tab")[3].click()')
    await sleep(400)
    const firstSpot = String(
      await page.evaluate('document.querySelector("#steps-body .steps-spot").textContent')
    )
    await page.evaluate('document.querySelector("#steps-body [data-act=\'place-beside-hero\']").click()')
    await sleep(800)
    const secondSpot = String(
      await page.evaluate('document.querySelector("#steps-body .steps-spot").textContent')
    )
    check(
      `${expected.lang}: the last step says the cell, and can move it`,
      firstSpot.includes(',') && secondSpot.includes(',') && firstSpot !== secondSpot,
      `${firstSpot.trim()} → ${secondSpot.trim()}`
    )
    await page.evaluate('document.querySelector("#steps-body .steps-foot .primary").click()')
    await sleep(600)
    check(
      `${expected.lang}: Done closes the window and the card has caught up`,
      (await page.evaluate('document.getElementById("steps-overlay").classList.contains("hidden")')) ===
        true &&
        (await page.evaluate('document.getElementById("lines").value')).includes('Mind the step.')
    )
    // Escape has the same job.
    await page.evaluate('document.getElementById("character-new").click()')
    await sleep(500)
    await page.send('Input.dispatchKeyEvent', { type: 'keyDown', code: 'Escape', key: 'Escape', windowsVirtualKeyCode: 27 })
    await page.send('Input.dispatchKeyEvent', { type: 'keyUp', code: 'Escape', key: 'Escape', windowsVirtualKeyCode: 27 })
    await sleep(400)
    check(
      `${expected.lang}: Escape closes the four steps`,
      (await page.evaluate('document.getElementById("steps-overlay").classList.contains("hidden")')) === true
    )
    // And the scene goes back to what it was.
    await page.evaluate(
      '(() => { const node = [...document.querySelectorAll("#card button")].find((entry) => entry.className.includes("danger")); if (node) node.click() })()'
    )
    await sleep(700)
    check(
      `${expected.lang}: the new character can be taken away again`,
      (await characterCount()) === countBeforeSteps,
      `${await characterCount()} against ${countBeforeSteps}`
    )

    // --- Music: four tracks that keep their own time, and the notes in them
    await page.evaluate(openView('music'))
    await sleep(500)
    check(
      `${expected.lang}: the music window opens`,
      (await page.evaluate('document.querySelector(`.view[data-view=music]`).classList.contains("hidden")')) ===
        false
    )
    // The example village is silent, on purpose: a demo that plays at you
    // before you have written a note is a demo people mute.
    check(
      `${expected.lang}: the starter world comes with no song`,
      (await page.evaluate('document.querySelectorAll("#music-body .song-row").length')) === 0
    )
    check(
      `${expected.lang}: and offers to make the first one`,
      (await page.evaluate('document.querySelectorAll("#music-body [data-act=\'add-song\']").length')) === 1
    )
    await page.evaluate('document.querySelector("#music-body [data-act=\'add-song\']").click()')
    await sleep(600)
    check(
      `${expected.lang}: a new song arrives with its four empty tracks`,
      (await page.evaluate('document.querySelectorAll("#music-body .song-row").length')) === 1 &&
        (await page.evaluate('document.querySelectorAll("#music-body [data-roll]").length')) === 4
    )
    check(
      `${expected.lang}: and the grid has nothing written on it yet`,
      (await page.evaluate('document.querySelectorAll("#music-body .note").length')) === 0
    )
    check(
      `${expected.lang}: the window offers MIDI export and import`,
      (await page.evaluate('document.querySelectorAll("#music-body [data-act=export-midi]").length')) === 1 &&
        (await page.evaluate('document.querySelectorAll("#music-body [data-act=import-midi]").length')) === 1
    )
    await page.evaluate('document.querySelector("#music-body [data-act=export-midi]").click()')
    await sleep(400)
    check(
      `${expected.lang}: exporting MIDI writes the file`,
      (await page.evaluate('document.querySelector("#music-body [data-act=export-midi]").textContent')) ===
        'Saved'
    )
    // A drum lane is eight hits on a grid, and its lines say which is which.
    check(
      `${expected.lang}: one lane is a drum grid with eight lines`,
      (await page.evaluate('document.querySelectorAll(".lane-keys")[3].children.length')) === 8
    )
    check(
      `${expected.lang}: a melody lane shows twelve semitones`,
      (await page.evaluate('document.querySelectorAll(".lane-keys")[0].children.length')) === 12
    )
    // Out of the scale is dimmed: C major has five of the twelve.
    check(
      `${expected.lang}: the notes outside the scale are dimmed`,
      (await page.evaluate('document.querySelectorAll(\'[data-roll="0"] .grid-row.outside\').length')) === 5
    )
    // A song can hold two to eight channels: the buttons add and remove them.
    await page.evaluate('document.querySelector("#music-body [data-act=add-track]").click()')
    await sleep(400)
    check(
      `${expected.lang}: a fifth channel can be added`,
      (await page.evaluate('document.querySelectorAll("#music-body [data-roll]").length')) === 5,
      `${await page.evaluate('document.querySelectorAll("#music-body [data-roll]").length')} lanes`
    )
    await page.evaluate('document.querySelector("#music-body [data-act=remove-track]").click()')
    await sleep(400)
    check(
      `${expected.lang}: and taken away again`,
      (await page.evaluate('document.querySelectorAll("#music-body [data-roll]").length')) === 4
    )
    for (let i = 0; i < 6; i++) {
      await page.evaluate('document.querySelector("#music-body [data-act=add-track]").click()')
      await sleep(120)
    }
    check(
      `${expected.lang}: eight channels is the ceiling, and the button says so`,
      (await page.evaluate('document.querySelectorAll("#music-body [data-roll]").length')) === 8 &&
        (await page.evaluate('document.querySelector("#music-body [data-act=add-track]").disabled')) === true
    )
    for (let i = 0; i < 7; i++) {
      await page.evaluate('document.querySelector("#music-body [data-act=remove-track]").click()')
      await sleep(120)
    }
    check(
      `${expected.lang}: two channels is the floor`,
      (await page.evaluate('document.querySelectorAll("#music-body [data-roll]").length')) === 2 &&
        (await page.evaluate('document.querySelector("#music-body [data-act=remove-track]").disabled')) === true
    )
    // Back to four for the rest of the checks.
    for (let i = 0; i < 2; i++) {
      await page.evaluate('document.querySelector("#music-body [data-act=add-track]").click()')
      await sleep(120)
    }
    // The banks: the instrument of a melody lane is the voices of the palette,
    // and nothing else — no presets, no bare oscillators.
    check(
      `${expected.lang}: the instrument list offers only the voices of the banks`,
      (await page.evaluate(`(() => {
        const select = [...document.querySelectorAll('#music-body select')].find((one) => one.dataset.field === 'Instrument')
        if (!select) return false
        const options = [...select.options]
        return options.length > 0 && options.every((one) => one.value.startsWith('bank:'))
      })()`)) === true
    )
    const wornVoice = await page.evaluate(`(() => {
      const select = [...document.querySelectorAll('#music-body select')].find((one) => one.dataset.field === 'Instrument')
      const ocarina = [...select.options].find((one) => /ocarina/i.test(one.value))
      if (!ocarina) return null
      select.value = ocarina.value
      select.dispatchEvent(new Event('change', { bubbles: true }))
      return ocarina.textContent
    })()`)
    await sleep(900)
    const withVoice = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    // The panel shows one lane at a time, so the voice belongs to whichever
    // track was in hand: the check asks the song, not the first track of it.
    const wornLane = withVoice.music?.songs?.[0]?.tracks?.find((one) => one.voice)
    check(
      `${expected.lang}: a voice of the palette can be given to a lane`,
      wornVoice !== null && wornLane?.voice === 'ocarina',
      `${String(wornVoice)} / ${String(wornLane?.voice)}`
    )
    await page.screenshot(`${language}-music.png`)

    // A click on the grid writes a note there, and the same click takes it back.
    const laneNotes = () =>
      page.evaluate('document.querySelectorAll(\'[data-roll="1"] .note\').length')
    const gridBefore = await laneNotes()
    const cell = await page.evaluate(`(() => {
      const r = document.querySelector('[data-roll="1"]').getBoundingClientRect()
      return { x: r.left + r.width * 0.42, y: r.top + r.height * 0.45 }
    })()`)
    await mouse('mousePressed', cell.x, cell.y)
    await mouse('mouseReleased', cell.x, cell.y)
    await sleep(600)
    const gridAfter = await laneNotes()
    check(
      `${expected.lang}: clicking the grid writes a note`,
      Math.abs(gridAfter - gridBefore) === 1,
      `${gridBefore} → ${gridAfter}`
    )
    const withNote = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    const drawnLane = withNote.music.songs[0].tracks[1].patterns[0].notes.length
    check(
      `${expected.lang}: and the note is kept in the world`,
      drawnLane > 0,
      `notes ${withNote.music.songs[0].tracks.map((track) => track.patterns[0].notes.length)}`
    )
    await mouse('mousePressed', cell.x, cell.y)
    await mouse('mouseReleased', cell.x, cell.y)
    await sleep(500)
    check(
      `${expected.lang}: a second click on the same cell takes the note away`,
      (await laneNotes()) === gridBefore,
      `${gridBefore} ← ${await laneNotes()}`
    )

    // --- The strip over a lane: its end is a grip, and the pattern grows
    check(
      `${expected.lang}: every lane shows how long its pattern is`,
      (await page.evaluate('document.querySelectorAll("#music-body .lane-ruler").length')) === 4
    )
    const barsBefore = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8')).music
      .songs[0].tracks[2].patterns[0].bars
    const grip = await page.evaluate(`(() => {
      const strips = document.querySelectorAll('.lane-ruler')
      const strip = strips[2].getBoundingClientRect()
      const end = strips[2].querySelector('.ruler-end').getBoundingClientRect()
      return {
        x: end.left + end.width / 2,
        y: end.top + end.height / 2,
        bar: strip.width / ${barsBefore}
      }
    })()`)
    await mouse('mousePressed', grip.x, grip.y)
    await mouse('mouseMoved', grip.x + grip.bar * 0.8, grip.y)
    await mouse('mouseMoved', grip.x + grip.bar, grip.y)
    await mouse('mouseReleased', grip.x + grip.bar, grip.y)
    await sleep(800)
    const withBars = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    const barsAfter = withBars.music.songs[0].tracks[2].patterns[0].bars
    check(
      `${expected.lang}: dragging the end of the strip makes the pattern longer`,
      barsAfter === barsBefore + 1,
      `${barsBefore} → ${barsAfter}`
    )

    // --- A pattern copied out of one lane and written into another one
    await page.evaluate('document.querySelector(\'[data-track="1"] .lane-name\').click()')
    await sleep(300)
    const carry = await page.evaluate(`(() => {
      const r = document.querySelector('[data-roll="1"]').getBoundingClientRect()
      return { x: r.left + r.width * 0.3, y: r.top + r.height * 0.45 }
    })()`)
    await mouse('mousePressed', carry.x, carry.y)
    await mouse('mouseReleased', carry.x, carry.y)
    await sleep(500)
    await page.evaluate('document.querySelector(\'[data-act="copy-pattern"]\').click()')
    await sleep(400)
    check(
      `${expected.lang}: copying a pattern says which channel it came from`,
      /2/.test(String(await page.evaluate('document.querySelector("#music-body").textContent')))
    )
    await page.evaluate('document.querySelector(\'[data-track="2"] .lane-name\').click()')
    await sleep(400)
    check(
      `${expected.lang}: and paste is offered only once something is in hand`,
      (await page.evaluate('document.querySelector(\'[data-act="paste-pattern"]\').disabled')) === false
    )
    await page.evaluate('document.querySelector(\'[data-act="paste-pattern"]\').click()')
    await sleep(800)
    const pasted = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    check(
      `${expected.lang}: the pattern lands in the other channel`,
      pasted.music.songs[0].tracks[2].patterns[0].notes.length > 0,
      `notes ${pasted.music.songs[0].tracks[2].patterns[0].notes.length}`
    )
    // Back to the first lane: the checks after this one look at it.
    await page.evaluate('document.querySelector(\'[data-track="0"] .lane-name\').click()')
    await sleep(400)

    // A second pattern on a track: the tab appears, and the world keeps it.
    await page.evaluate('document.querySelector(\'[data-track="0"] [data-act="add-pattern"]\').click()')
    await sleep(500)
    check(
      `${expected.lang}: a track can hold a second pattern`,
      (await page.evaluate('document.querySelectorAll(\'[data-track="0"] .pattern-tab\').length')) === 3,
      'two patterns and the plus'
    )
    const withPatterns = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    check(
      `${expected.lang}: and the world keeps both patterns`,
      withPatterns.music.songs[0].tracks[0].patterns.length === 2,
      `patterns ${withPatterns.music.songs[0].tracks[0].patterns.length}`
    )

    // The metre of one track, which is not the metre of the others. The panel
    // belongs to the track the cursor is in, so the first lane is picked first.
    await page.evaluate('document.querySelector(\'[data-track="0"] .lane-name\').click()')
    await sleep(400)
    await page.evaluate(`(() => {
      const pick = document.querySelector('#music-body select[data-field="Signature"]')
      pick.value = '5/4'
      pick.dispatchEvent(new Event('change', { bubbles: true }))
    })()`)
    await sleep(600)
    const withMetre = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    check(
      `${expected.lang}: a track can count in its own metre`,
      withMetre.music.songs[0].tracks[0].signature === '5/4',
      `signature ${withMetre.music.songs[0].tracks[0].signature}`
    )

    // The volume envelope of the channel: on, start level, direction.
    await page.evaluate(`(() => {
      const box = document.querySelector('#music-body input[data-field="Volume envelope"]')
      box.checked = true
      box.dispatchEvent(new Event('change', { bubbles: true }))
    })()`)
    await sleep(300)
    await page.evaluate(`(() => {
      const pick = document.querySelector('#music-body select[data-field="Envelope direction"]')
      pick.value = 'up'
      pick.dispatchEvent(new Event('change', { bubbles: true }))
    })()`)
    await sleep(300)
    await page.evaluate(`(() => {
      const input = document.querySelector('#music-body input[data-field="Envelope start"]')
      input.value = '9'
      input.dispatchEvent(new Event('change', { bubbles: true }))
    })()`)
    await sleep(600)
    const withEnv = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    check(
      `${expected.lang}: a channel can give each note a volume envelope`,
      JSON.stringify(withEnv.music.songs[0].tracks[0].envelope) ===
        JSON.stringify({ on: true, start: 9, direction: 'up', length: 3 }),
      `envelope ${JSON.stringify(withEnv.music.songs[0].tracks[0].envelope)}`
    )

    // The stereo place of the first channel: automatic by default, then panned
    // hard left by hand.
    await page.evaluate('document.querySelectorAll("#music-body .lane")[0].click()')
    await sleep(300)
    const panAutoBefore = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    check(
      `${expected.lang}: a channel is spread automatically by default`,
      panAutoBefore.music.songs[0].tracks[0].pan === null,
      `pan ${JSON.stringify(panAutoBefore.music.songs[0].tracks[0].pan)}`
    )
    await page.evaluate(`(() => {
      const auto = document.querySelector('#music-body input[data-field="Pan automatic"]')
      auto.checked = false
      auto.dispatchEvent(new Event('change', { bubbles: true }))
      const slider = document.querySelector('#music-body input[data-field="Pan"]')
      slider.value = '-100'
      slider.dispatchEvent(new Event('change', { bubbles: true }))
    })()`)
    await sleep(600)
    const withPan = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    check(
      `${expected.lang}: a channel can be panned hard left`,
      withPan.music.songs[0].tracks[0].pan === -1,
      `pan ${JSON.stringify(withPan.music.songs[0].tracks[0].pan)}`
    )

    // Every melody lane of a new song wears a voice of the palette from the start.
    const withDefaultVoice = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    check(
      `${expected.lang}: a new channel wears a voice of the palette from the start`,
      withDefaultVoice.music.songs[0].tracks
        .slice(0, 3)
        .every((one) => typeof one.voice === 'string' && one.voice.length > 0),
      JSON.stringify(withDefaultVoice.music.songs[0].tracks.map((one) => one.voice))
    )

    // The scale: a click outside it lands on the nearest note that is inside.
    await page.evaluate(`(() => {
      const pick = document.querySelector('#music-body select[data-field="Scale"]')
      pick.value = 'major'
      pick.dispatchEvent(new Event('change', { bubbles: true }))
    })()`)
    await sleep(400)
    const blackCell = await page.evaluate(`(() => {
      const rows = [...document.querySelectorAll('[data-roll="0"] .grid-row')]
      const outside = rows.findIndex((row) => row.classList.contains('outside'))
      const r = document.querySelector('[data-roll="0"]').getBoundingClientRect()
      const row = rows[outside].getBoundingClientRect()
      return { x: r.left + r.width * 0.08, y: row.top + row.height / 2 }
    })()`)
    await mouse('mousePressed', blackCell.x, blackCell.y)
    await mouse('mouseReleased', blackCell.x, blackCell.y)
    await sleep(600)
    const snapped = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    const lastNote = snapped.music.songs[0].tracks[0].patterns.at(-1).notes.at(-1)
    check(
      `${expected.lang}: a click outside the scale snaps onto it`,
      Boolean(lastNote) && [0, 2, 4, 5, 7, 9, 11].includes(((lastNote.pitch % 12) + 12) % 12),
      `pitch ${lastNote ? lastNote.pitch : 'none'}`
    )
    await page.screenshot(`${language}-music-scale.png`)

    // Play, and the button turns into a way to stop: the song is running.
    await page.evaluate('document.querySelector(\'[data-act="play"]\').click()')
    await sleep(800)
    check(
      `${expected.lang}: the song plays`,
      /stop|ferma/i.test(
        (await page.evaluate('document.querySelector(\'[data-act="play"]\').textContent')) || ''
      )
    )
    check(
      `${expected.lang}: and every track walks its own playhead`,
      (await page.evaluate(
        '[...document.querySelectorAll(".playhead")].filter((one) => !one.classList.contains("hidden")).length'
      )) === 4
    )
    await page.screenshot(`${language}-music-playing.png`)
    await page.evaluate('document.querySelector(\'[data-act="play"]\').click()')
    await sleep(400)
    check(
      `${expected.lang}: and it can be stopped`,
      /^(listen|ascolta)$/i.test(
        ((await page.evaluate('document.querySelector(\'[data-act="play"]\').textContent')) || '').trim()
      )
    )
    await page.evaluate('document.querySelector(`.view[data-view=music] .view-back`).click()')
    await sleep(400)
    check(
      `${expected.lang}: the music window closes`,
      (await page.evaluate('document.querySelector(`.view[data-view=music]`).classList.contains("hidden")')) ===
        true
    )

    // The rule: a world either has music or it does not.
    await page.evaluate(openView('rules'))
    await sleep(350)
    await page.evaluate('document.querySelector(".rules-tabs .tab-music").click()')
    await sleep(350)
    check(
      `${expected.lang}: music is a rule of the world`,
      (await page.evaluate(
        '[...document.querySelectorAll("#rules-body select")].some((one) => one.dataset.field === "Music in the game")'
      )) === true
    )
    await page.evaluate(`(() => {
      const select = [...document.querySelectorAll('#rules-body select')].find((one) => one.dataset.field === 'Music in the game')
      select.value = 'off'
      select.dispatchEvent(new Event('change', { bubbles: true }))
    })()`)
    await sleep(700)
    const silent = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    check(
      `${expected.lang}: a world can be saved without music`,
      silent.music.enabled === false,
      `music ${JSON.stringify(silent.music.enabled)}`
    )
    await page.evaluate(`(() => {
      const select = [...document.querySelectorAll('#rules-body select')].find((one) => one.dataset.field === 'Music in the game')
      select.value = 'on'
      select.dispatchEvent(new Event('change', { bubbles: true }))
    })()`)
    await sleep(500)

    // The tune of the whole world is chosen from a list, the same one a scene
    // opens: every song can be heard before it is picked.
    await page.evaluate('document.querySelector(\'[data-act="browse-song"]\').click()')
    await sleep(500)
    check(
      `${expected.lang}: the song a new game starts with is picked from a list`,
      (await page.evaluate('document.getElementById("song-overlay").classList.contains("hidden")')) === false,
      'the list of songs is open'
    )
    check(
      `${expected.lang}: the list says which song is chosen now`,
      (await page.evaluate('document.querySelectorAll("#song-body .pick-row.active").length')) === 1
    )
    await page.evaluate('document.getElementById("song-cancel").click()')
    await sleep(300)
    check(
      `${expected.lang}: and it can be closed without changing anything`,
      (await page.evaluate('document.getElementById("song-overlay").classList.contains("hidden")')) === true
    )
    await page.evaluate('document.querySelector(`.view[data-view=rules] .view-back`).click()')
    await sleep(250)

    // A scene can change the song, with a step of its own.
    await page.evaluate(openView('scenes'))
    await sleep(400)
    await page.evaluate('document.querySelector(\'.add-step\').click()')
    await sleep(450)
    await page.evaluate(
      '(() => { const rows = [...document.querySelectorAll("#scene-steps .step .step-title")]; rows[rows.length - 1].click() })()'
    )
    await sleep(350)
    await page.evaluate(
      '(() => { const pick = document.querySelector(".step-editor select[data-field=\'What happens\']"); pick.value = "music"; pick.dispatchEvent(new Event("change")) })()'
    )
    await sleep(450)
    check(
      `${expected.lang}: a step can change the music`,
      (await page.evaluate(
        'document.querySelectorAll(".step-editor select[data-field=\'Which song\']").length'
      )) === 1
    )
    await page.evaluate(`(() => {
      const pick = document.querySelector('.step-editor select[data-field="Which song"]')
      pick.value = pick.options[1].value
      pick.dispatchEvent(new Event('change'))
    })()`)
    await sleep(700)
    const withStep = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    const musicStep = withStep.scenes.flatMap((scene) => scene.steps).find((step) => step.kind === 'music')
    check(
      `${expected.lang}: and the song of the step is the one that was chosen`,
      Boolean(musicStep) && musicStep.songId === withStep.music.songs[0].id,
      `step ${JSON.stringify(musicStep)}`
    )

    // The music of the scene itself, from a list that plays each song first.
    await page.evaluate('document.querySelector(\'[data-act="pick-scene-song"]\').click()')
    await sleep(500)
    check(
      `${expected.lang}: a scene brings its own music`,
      (await page.evaluate('document.getElementById("song-overlay").classList.contains("hidden")')) === false
    )
    await page.evaluate(`(() => {
      const row = [...document.querySelectorAll('#song-body .pick-row')].find((one) => one.dataset.song)
      row.querySelector('.pick-name').click()
    })()`)
    await sleep(300)
    await page.evaluate('document.getElementById("song-use").click()')
    await sleep(700)
    const withSceneSong = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    check(
      `${expected.lang}: and the scene keeps the song that was picked`,
      withSceneSong.scenes.some((scene) => scene.song === withSceneSong.music.songs[0].id),
      `songs ${JSON.stringify(withSceneSong.scenes.map((scene) => scene.song))}`
    )
    await page.evaluate('document.querySelector(`.view[data-view=scenes] .view-back`).click()')
    await sleep(300)

    check(
      `${expected.lang}: the editor ran without errors`,
      page.problems.length === 0,
      page.problems.join(' | ')
    )

    // --- The shapes of an export: one page, one page for a phone, a cartridge
    await page.evaluate('document.getElementById("export").click()')
    await sleep(300)
    const shapes = await page.evaluate(
      '[...document.querySelectorAll("#export-overlay .option")].map((node) => node.id).join(",")'
    )
    check(
      `${expected.lang}: the export window offers a page, a phone page and a cartridge`,
      shapes === 'export-html,export-mobile,export-cartridge',
      shapes
    )
    await page.evaluate('document.getElementById("export-close").click()')
    await sleep(200)
    check(
      `${expected.lang}: the export window closes again`,
      await page.evaluate(
        'document.getElementById("export-overlay").classList.contains("hidden")'
      )
    )

    // --- The exported game, opened in the same window (Electron has no new targets)
    const gameFile = writeGameFile(app.userData)
    const problemsBefore = page.problems.length
    await page.send('Page.navigate', { url: `file://${gameFile}` })
    await sleep(1600)
    check(
      `${expected.lang}: the exported game sizes its canvas`,
      (await page.evaluate('document.getElementById("game").width')) > 100
    )
    check(
      `${expected.lang}: the exported game draws something`,
      (await page.evaluate('document.getElementById("game").toDataURL().length')) > 8000
    )
    // The opening plays in the export too, and its menu waits for a key.
    await sleep(3200)
    await page.send('Input.dispatchKeyEvent', {
      type: 'keyDown',
      key: 'Enter',
      code: 'Enter',
      windowsVirtualKeyCode: 13
    })
    await page.send('Input.dispatchKeyEvent', {
      type: 'keyUp',
      key: 'Enter',
      code: 'Enter',
      windowsVirtualKeyCode: 13
    })
    // The fade from the menu to the world takes a moment, and a frame caught in
    // the middle of a black fade is a small picture: read the canvas until the
    // world is there, then judge it.
    let shown = 0
    for (let attempt = 0; attempt < 16 && shown <= 20000; attempt += 1) {
      await sleep(250)
      shown = Number(await page.evaluate('document.getElementById("game").toDataURL().length'))
    }
    check(
      `${expected.lang}: the exported game opens the world when you choose`,
      shown > 20000,
      `the frame was ${shown} bytes long`
    )
    // Walk right for a moment: no exception may come out of it.
    await page.send('Input.dispatchKeyEvent', {
      type: 'keyDown',
      key: 'ArrowRight',
      code: 'ArrowRight',
      windowsVirtualKeyCode: 39
    })
    await sleep(500)
    await page.send('Input.dispatchKeyEvent', {
      type: 'keyUp',
      key: 'ArrowRight',
      code: 'ArrowRight',
      windowsVirtualKeyCode: 39
    })
    await sleep(200)
    await page.screenshot(`${language}-export.png`)
    check(
      `${expected.lang}: the exported game runs without errors`,
      page.problems.length === problemsBefore,
      page.problems.slice(problemsBefore).join(' | ')
    )
  } finally {
    page?.close()
    // Wait for the window to really be gone: a window still on screen occludes
    // the next one, and an occluded window stops painting, which the next pass
    // would read as a black canvas.
    app.process.kill('SIGTERM')
    await Promise.race([new Promise((resolve) => app.process.once('exit', resolve)), sleep(2000)])
    if (app.process.exitCode === null && app.process.signalCode === null) app.process.kill('SIGKILL')
    await Promise.race([new Promise((resolve) => app.process.once('exit', resolve)), sleep(1000)])
    if (failures > 0) {
      console.log('\n--- app log ---')
      console.log(app.log.join('').slice(-2000))
    }
  }
}

// The Combat Beasts template gets its own window and its own pass: it is reached
// from the start window, on a launch of its own, so nothing of the village run is
// in the way.
async function runBeasts(port) {
  console.log('\n== Combat Beasts template ==')
  const app = await launch(port, 'en-US')
  let page = null
  try {
    const target = await waitForPage(port, (url) => !url.startsWith('file:///tmp'))
    page = await Cdp.connect(target.webSocketDebuggerUrl)
    await page.send('Runtime.enable')
    await page.send('Log.enable')
    await sleep(1400)

    const press = async (code, key, vk) => {
      await page.send('Input.dispatchKeyEvent', { type: 'keyDown', code, key, windowsVirtualKeyCode: vk })
      await page.send('Input.dispatchKeyEvent', { type: 'keyUp', code, key, windowsVirtualKeyCode: vk })
    }

    // The picker, opened from the start window: four ready templates.
    await page.evaluate('document.getElementById("start-template").click()')
    await sleep(400)
    check(
      'beasts: the picker lists four ready templates',
      (await page.evaluate('document.querySelectorAll("#template-body .template-row").length')) === 4 &&
        (await page.evaluate('document.querySelectorAll("#template-body .template-row.soon").length')) === 0
    )
    await page.evaluate('document.querySelector(\'[data-template="combat-beasts"]\').click()')
    await sleep(200)
    await page.evaluate('document.getElementById("template-use").click()')
    await sleep(900)
    check(
      'beasts: Combat Beasts opens from the picker, with its own name',
      (await page.evaluate('document.getElementById("template-overlay").classList.contains("hidden")')) === true &&
        (await page.evaluate('document.getElementById("game-name").value')) === 'Combat Beasts',
      `name is ${await page.evaluate('document.getElementById("game-name").value')}`
    )
    check(
      'beasts: the town, the route and the lab are three scenes',
      (await page.evaluate('document.querySelectorAll("#places option").length')) === 3
    )

    // The scene index in the World view: codes, and the lab nested under the town.
    await page.evaluate(openView('world'))
    await sleep(600)
    const codes = await page.evaluate(
      '[...document.querySelectorAll(".scene-row .code")].map((node) => node.textContent).join(",")'
    )
    check('beasts: the scene index numbers the scenes and nests the lab', codes === '0001,0002,00010001', `codes ${codes}`)
    await page.evaluate('document.querySelector(".view[data-view=world] .view-back").click()')
    await sleep(400)

    // Rules: the world fights in turns, and the Checks tab has nothing to say.
    await page.evaluate(openView('rules'))
    await sleep(500)
    const combatValue = await page.evaluate(
      '([ ...document.querySelectorAll(".view[data-view=rules] select")].find((s) => [...s.options].some((o) => o.value === "turn-types")) ?? { value: "" }).value'
    )
    check('beasts: the world fights in turns with types and capture', combatValue === 'turn-types', `value ${combatValue}`)
    await page.evaluate('document.querySelector(".view[data-view=rules] .rules-tabs [data-tab=checks]").click()')
    await sleep(400)
    check(
      'beasts: the checks find no problems in the template',
      (await page.evaluate('document.querySelectorAll(".view[data-view=rules] .rules-panel[data-tab=checks] ul.issues li").length')) === 0 &&
        (await page.evaluate('document.querySelector(".view[data-view=rules] .rules-panel[data-tab=checks] .muted")?.textContent.trim()')) ===
          'No problems found.'
    )
    await page.evaluate('document.querySelector(".view[data-view=rules] .view-back").click()')
    await sleep(400)

    // The autosave on disk carries the whole template.
    const draft = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    check(
      'beasts: the autosave carries the fight, the beasts and the beast sheet',
      draft.combat.kind === 'turn-types' &&
        draft.places.length === 3 &&
        draft.places[1].characters.filter((c) => c.battleSceneId).length === 5 &&
        draft.assets.length === 1 &&
        String(draft.assets[0].png).startsWith('data:image/png;base64,') &&
        draft.music.songs.length === 2 &&
        draft.scenes.some((s) => s.kind === 'battle'),
      JSON.stringify({
        combat: draft.combat.kind,
        places: draft.places.length,
        beasts: draft.places[1].characters.filter((c) => c.battleSceneId).length,
        assets: draft.assets.length
      })
    )

    // Wild encounters: set the chance to 100 so the walk below is deterministic.
    await page.evaluate(openView('rules'))
    await sleep(400)
    await page.evaluate('document.querySelector(".view[data-view=rules] .rules-tabs [data-tab=combat]").click()')
    await sleep(300)
    check(
      'beasts: the combat tab offers wild encounters in tall grass',
      (await page.evaluate(
        'document.querySelector(".view[data-view=rules] input[data-field=\'Encounter chance per step, percent\']") !== null'
      )) === true &&
        (await page.evaluate('document.querySelectorAll(".view[data-view=rules] .foe-list input").length')) === 6
    )
    await page.evaluate(`(() => {
      const input = document.querySelector(".view[data-view=rules] input[data-field='Encounter chance per step, percent']")
      input.value = "100"
      input.dispatchEvent(new Event("change"))
    })()`)
    await sleep(500)
    const encDraft = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    check(
      'beasts: the encounter chance and the foes are saved with the world',
      encDraft.combat.encounters.chance === 100 && encDraft.combat.encounters.foes.length === 3,
      JSON.stringify(encDraft.combat.encounters)
    )
    // Trainer sightlines: an optional rule, off by default, settable from here.
    check(
      'beasts: the combat tab offers the trainer sightlines, off by default',
      (await page.evaluate(
        'document.querySelector(".view[data-view=rules] input[data-field=\'Trainer sightlines on\']") !== null'
      )) === true &&
        (await page.evaluate(
          'document.querySelector(".view[data-view=rules] input[data-field=\'Trainer sightlines on\']").checked'
        )) === false
    )
    await page.evaluate(`(() => {
      const on = document.querySelector(".view[data-view=rules] input[data-field='Trainer sightlines on']")
      on.checked = true
      on.dispatchEvent(new Event("change"))
      const tiles = document.querySelector(".view[data-view=rules] input[data-field='Sight length in tiles']")
      tiles.value = "6"
      tiles.dispatchEvent(new Event("change"))
      const mode = document.querySelector(".view[data-view=rules] select[data-field='Sight direction']")
      mode.value = "circle"
      mode.dispatchEvent(new Event("change"))
    })()`)
    await sleep(500)
    const sightDraft = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    check(
      'beasts: the sightline rule is saved with the world',
      sightDraft.combat.sight.on === true &&
        sightDraft.combat.sight.tiles === 6 &&
        sightDraft.combat.sight.fullCircle === true,
      JSON.stringify(sightDraft.combat.sight)
    )
    // Back off again: the beasts walk below must not be ambushed by the trainer.
    await page.evaluate(`(() => {
      const on = document.querySelector(".view[data-view=rules] input[data-field='Trainer sightlines on']")
      on.checked = false
      on.dispatchEvent(new Event("change"))
    })()`)
    await sleep(300)
    await page.evaluate('document.querySelector(".view[data-view=rules] .view-back").click()')
    await sleep(400)

    // Play: the menu, a new game, and the town on the screen.
    await page.evaluate('window.dispatchEvent(new KeyboardEvent("keydown", { key: "F5" }))')
    await sleep(500)
    check(
      'beasts: Play opens the game',
      (await page.evaluate('document.getElementById("play-overlay").classList.contains("hidden")')) === false
    )
    await sleep(3600)
    await press('Enter', 'Enter', 13)
    await sleep(900)
    const lit = await page.evaluate(`(() => {
      const canvas = document.getElementById('play-canvas')
      const data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data
      let n = 0
      for (let i = 0; i < data.length; i += 4) if (data[i] + data[i + 1] + data[i + 2] > 120) n += 1
      return n
    })()`)
    check(
      'beasts: a new game draws the town',
      (await page.evaluate('document.getElementById("play-canvas").width')) > 100 && lit > 400,
      `lit ${lit}`
    )
    await page.screenshot('en-beasts-world.png')

    // Walk north: through the edge portal onto the route, and into the tall
    // grass, where a wild fight starts at once (chance is 100).
    const worldShot = await page.evaluate('document.getElementById("play-canvas").toDataURL()')
    await page.send('Input.dispatchKeyEvent', {
      type: 'keyDown',
      key: 'ArrowUp',
      code: 'ArrowUp',
      windowsVirtualKeyCode: 38
    })
    await sleep(5200)
    await page.send('Input.dispatchKeyEvent', {
      type: 'keyUp',
      key: 'ArrowUp',
      code: 'ArrowUp',
      windowsVirtualKeyCode: 38
    })
    await sleep(800)
    const fightShot = await page.evaluate('document.getElementById("play-canvas").toDataURL()')
    check(
      'beasts: stepping into tall grass starts a wild fight',
      fightShot !== worldShot && fightShot.length > 8000,
      `before ${worldShot.length} after ${fightShot.length}`
    )
    await page.screenshot('en-beasts-fight.png')
    // Play the fight out: Tackle until the foe faints, then through the scene.
    for (let i = 0; i < 6; i++) {
      await press('Enter', 'Enter', 13)
      await sleep(450)
    }
    await sleep(600)
    check('beasts: the wild fight can be played and closed without errors', page.problems.length === 0, page.problems.join(' | '))
  } finally {
    page?.close()
    // Wait for the window to really be gone: a window still on screen occludes
    // the next one, and an occluded window stops painting, which the next pass
    // would read as a black canvas.
    app.process.kill('SIGTERM')
    await Promise.race([new Promise((resolve) => app.process.once('exit', resolve)), sleep(2000)])
    if (app.process.exitCode === null && app.process.signalCode === null) app.process.kill('SIGKILL')
    await Promise.race([new Promise((resolve) => app.process.once('exit', resolve)), sleep(1000)])
    if (failures > 0) {
      console.log('\n--- app log ---')
      console.log(app.log.join('').slice(-2000))
    }
  }
}

// The Cozy Farm template gets the same treatment: its own window, its own
// pass, from the picker to a running world with its own clock.
async function runCozyFarm(port) {
  console.log('\n== Cozy Farm template ==')
  const app = await launch(port, 'en-US')
  let page = null
  try {
    const target = await waitForPage(port, (url) => !url.startsWith('file:///tmp'))
    page = await Cdp.connect(target.webSocketDebuggerUrl)
    await page.send('Runtime.enable')
    await page.send('Log.enable')
    await sleep(1400)

    const press = async (code, key, vk) => {
      await page.send('Input.dispatchKeyEvent', { type: 'keyDown', code, key, windowsVirtualKeyCode: vk })
      await page.send('Input.dispatchKeyEvent', { type: 'keyUp', code, key, windowsVirtualKeyCode: vk })
    }

    await page.evaluate('document.getElementById("start-template").click()')
    await sleep(400)
    check(
      'farm: the picker lists four ready templates',
      (await page.evaluate('document.querySelectorAll("#template-body .template-row").length')) === 4 &&
        (await page.evaluate('document.querySelectorAll("#template-body .template-row.soon").length')) === 0
    )
    await page.evaluate('document.querySelector(\'[data-template="cozy-farm"]\').click()')
    await sleep(200)
    await page.evaluate('document.getElementById("template-use").click()')
    await sleep(900)
    check(
      'farm: Cozy Farm opens from the picker, with its own name',
      (await page.evaluate('document.getElementById("template-overlay").classList.contains("hidden")')) === true &&
        (await page.evaluate('document.getElementById("game-name").value')) === 'Cozy Farm',
      `name is ${await page.evaluate('document.getElementById("game-name").value')}`
    )
    check(
      'farm: the farm and the farmhouse are two scenes',
      (await page.evaluate('document.querySelectorAll("#places option").length')) === 2
    )

    // The scene index: the farmhouse nested under the farm.
    await page.evaluate(openView('world'))
    await sleep(600)
    const codes = await page.evaluate(
      '[...document.querySelectorAll(".scene-row .code")].map((node) => node.textContent).join(",")'
    )
    check('farm: the scene index numbers the farm and nests the farmhouse', codes === '0001,00010001', `codes ${codes}`)
    await page.evaluate('document.querySelector(".view[data-view=world] .view-back").click()')
    await sleep(400)

    // Rules: no fighting, and the Checks tab has nothing to say.
    await page.evaluate(openView('rules'))
    await sleep(500)
    const combatValue = await page.evaluate(
      '([ ...document.querySelectorAll(".view[data-view=rules] select")].find((s) => s.dataset.field === "Fighting style") ?? { value: "" }).value'
    )
    check(
      'farm: the world has no foes, and its days are the challenge',
      combatValue === 'time-energy',
      `value ${combatValue}`
    )
    // The farm is a set of switches, and the template has all of them on.
    await page.evaluate('document.querySelector(".view[data-view=rules] .rules-tabs [data-tab=farm]").click()')
    await sleep(400)
    const farmText = await page.evaluate(
      'document.querySelector(".view[data-view=rules] .rules-panel[data-tab=farm]").innerText'
    )
    check(
      'farm: the template arrives with seasons, beds and midnight on',
      farmText.includes('The year has seasons') &&
        farmText.includes('A bed ends the day') &&
        farmText.includes('Midnight ends the day') &&
        farmText.includes('More numbers')
    )
    // The numbers of the field are folded away until somebody asks for them.
    check(
      'farm: the fine numbers are folded away by default',
      farmText.includes('Days in a season') === false && farmText.includes('Energy of a full day') === false
    )
    await page.evaluate(
      'document.querySelector(".view[data-view=rules] .rules-panel[data-tab=farm] .numbers-toggle").click()'
    )
    await sleep(400)
    const numbersText = await page.evaluate(
      'document.querySelector(".view[data-view=rules] .rules-panel[data-tab=farm]").innerText'
    )
    check(
      'farm: and one press unfolds the days of a season and the cost of a day',
      numbersText.includes('Days in a season') &&
        numbersText.includes('Energy of a full day') &&
        numbersText.includes('Fewer numbers')
    )
    await page.evaluate(
      'document.querySelector(".view[data-view=rules] .rules-panel[data-tab=farm] .numbers-toggle").click()'
    )
    await sleep(300)
    await page.evaluate('document.querySelector(".view[data-view=rules] .rules-tabs [data-tab=checks]").click()')
    await sleep(400)
    check(
      'farm: the checks find no problems in the template',
      (await page.evaluate('document.querySelectorAll(".view[data-view=rules] .rules-panel[data-tab=checks] ul.issues li").length')) === 0 &&
        (await page.evaluate('document.querySelector(".view[data-view=rules] .rules-panel[data-tab=checks] .muted")?.textContent.trim()')) ===
          'No problems found.'
    )
    // The rules that hold another rule up. The farm has a clock and a bed, so
    // both are free; turning the bed off leaves midnight as the only end, and
    // midnight needs a clock that runs.
    await page.evaluate('document.querySelector(".view[data-view=rules] .rules-tabs [data-tab=farm]").click()')
    await sleep(300)
    await page.evaluate(`(() => {
      const node = [...document.querySelectorAll('.view[data-view=rules] select')]
        .find((one) => one.dataset.field === 'A bed ends the day')
      node.value = 'off'
      node.dispatchEvent(new Event('change'))
    })()`)
    await sleep(500)
    const heldNight = await page.evaluate(`(() => {
      const pick = (field) => [...document.querySelectorAll('.view[data-view=rules] select')]
        .find((one) => one.dataset.field === field)
      const midnight = pick('Midnight ends the day')
      const clock = pick('How the day goes by')
      const off = clock ? [...clock.options].find((one) => one.value === 'off') : null
      return [midnight.value, midnight.disabled, off ? off.disabled : 'none'].join(':')
    })()`)
    check(
      'farm: with no bed, midnight is held on and the clock cannot stop',
      heldNight === 'on:true:true',
      heldNight
    )
    check(
      'farm: and the window says which rule holds it',
      (await page.evaluate(
        'document.querySelector(".view[data-view=rules] .rules-panel[data-tab=farm]").innerText'
      )).includes('The bed is off, so midnight is the only thing that ends a day.')
    )
    // The bed goes back on, and the world is the one the template came with.
    await page.evaluate(`(() => {
      const node = [...document.querySelectorAll('.view[data-view=rules] select')]
        .find((one) => one.dataset.field === 'A bed ends the day')
      node.value = 'on'
      node.dispatchEvent(new Event('change'))
    })()`)
    await sleep(400)
    await page.evaluate('document.querySelector(".view[data-view=rules] .view-back").click()')
    await sleep(400)

    // The autosave carries the clock and the two errands.
    const draft = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    check(
      'farm: the autosave carries the game clock and the errands',
      draft.combat.kind === 'time-energy' &&
        draft.time.mode === 'game' &&
        draft.places.length === 2 &&
        draft.quests.length === 2 &&
        new Set(draft.quests.map((q) => q.giverId)).size === 2 &&
        draft.music.songs.length === 1,
      JSON.stringify({ combat: draft.combat.kind, time: draft.time.mode, quests: draft.quests.length })
    )

    // Play: the menu, a new game, and the farm on the screen.
    await page.evaluate('window.dispatchEvent(new KeyboardEvent("keydown", { key: "F5" }))')
    await sleep(500)
    check(
      'farm: Play opens the game',
      (await page.evaluate('document.getElementById("play-overlay").classList.contains("hidden")')) === false
    )
    await sleep(3600)
    await press('Enter', 'Enter', 13)
    await sleep(900)
    const lit = await page.evaluate(`(() => {
      const canvas = document.getElementById('play-canvas')
      const data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data
      let n = 0
      for (let i = 0; i < data.length; i += 4) if (data[i] + data[i + 1] + data[i + 2] > 120) n += 1
      return n
    })()`)
    check(
      'farm: a new game draws the farm',
      (await page.evaluate('document.getElementById("play-canvas").width')) > 100 && lit > 400,
      `lit ${lit}`
    )
    await page.screenshot('en-farm-world.png')
    check('farm: the template plays without errors', page.problems.length === 0, page.problems.join(' | '))
  } finally {
    page?.close()
    // Wait for the window to really be gone: a window still on screen occludes
    // the next one, and an occluded window stops painting, which the next pass
    // would read as a black canvas.
    app.process.kill('SIGTERM')
    await Promise.race([new Promise((resolve) => app.process.once('exit', resolve)), sleep(2000)])
    if (app.process.exitCode === null && app.process.signalCode === null) app.process.kill('SIGKILL')
    await Promise.race([new Promise((resolve) => app.process.once('exit', resolve)), sleep(1000)])
    if (failures > 0) {
      console.log('\n--- app log ---')
      console.log(app.log.join('').slice(-2000))
    }
  }
}

// Cardteller of the Year: the two linked ages, on its own window.
async function runCardteller(port) {
  console.log('\n== Cardteller of the Year template ==')
  const app = await launch(port, 'en-US')
  let page = null
  try {
    const target = await waitForPage(port, (url) => !url.startsWith('file:///tmp'))
    page = await Cdp.connect(target.webSocketDebuggerUrl)
    await page.send('Runtime.enable')
    await page.send('Log.enable')
    await sleep(1400)

    const press = async (code, key, vk) => {
      await page.send('Input.dispatchKeyEvent', { type: 'keyDown', code, key, windowsVirtualKeyCode: vk })
      await page.send('Input.dispatchKeyEvent', { type: 'keyUp', code, key, windowsVirtualKeyCode: vk })
    }

    await page.evaluate('document.getElementById("start-template").click()')
    await sleep(400)
    check(
      'cardteller: the picker lists four ready templates',
      (await page.evaluate('document.querySelectorAll("#template-body .template-row").length')) === 4 &&
        (await page.evaluate('document.querySelectorAll("#template-body .template-row.soon").length')) === 0
    )
    await page.evaluate('document.querySelector(\'[data-template="vuvuzela-of-ages"]\').click()')
    await sleep(200)
    await page.evaluate('document.getElementById("template-use").click()')
    await sleep(900)
    check(
      'cardteller: Cardteller of the Year opens from the picker, with its own name',
      (await page.evaluate('document.getElementById("template-overlay").classList.contains("hidden")')) === true &&
        (await page.evaluate('document.getElementById("game-name").value')) === 'Cardteller of the Year',
      `name is ${await page.evaluate('document.getElementById("game-name").value')}`
    )
    check(
      'cardteller: the two ages and the cottage are three scenes',
      (await page.evaluate('document.querySelectorAll("#places option").length')) === 3
    )

    // The scene index: the two ages side by side, the cottage nested under the present.
    await page.evaluate(openView('world'))
    await sleep(600)
    const codes = await page.evaluate(
      '[...document.querySelectorAll(".scene-row .code")].map((node) => node.textContent).join(",")'
    )
    check(
      'cardteller: the scene index numbers the ages and nests the cottage',
      codes === '0001,0002,00010001',
      `codes ${codes}`
    )
    await page.evaluate('document.querySelector(".view[data-view=world] .view-back").click()')
    await sleep(400)

    // Rules: a blade in the open, and the Checks tab has nothing to say.
    await page.evaluate(openView('rules'))
    await sleep(500)
    await page.evaluate('document.querySelector(".view[data-view=rules] .rules-tabs [data-tab=checks]").click()')
    await sleep(400)
    check(
      'cardteller: the checks find no problems in the template',
      (await page.evaluate('document.querySelectorAll(".view[data-view=rules] .rules-panel[data-tab=checks] ul.issues li").length')) === 0 &&
        (await page.evaluate('document.querySelector(".view[data-view=rules] .rules-panel[data-tab=checks] .muted")?.textContent.trim()')) ===
          'No problems found.'
    )
    await page.evaluate('document.querySelector(".view[data-view=rules] .view-back").click()')
    await sleep(400)

    // The autosave carries the two ages, the stones and the two songs, and the
    // fight is met in the open: no battle scene in the file.
    const draft = JSON.parse(readFileSync(join(app.userData, 'draft.json'), 'utf8'))
    check(
      'cardteller: the autosave carries the two ages, the stones and the songs',
      draft.places.length === 3 &&
        draft.places[0].portals.filter((p) => p.kind === 'teleport').length === 2 &&
        draft.places[1].portals.filter((p) => p.kind === 'teleport').length === 2 &&
        draft.music.songs.length === 2 &&
        draft.combat.kind === 'action-items' &&
        draft.scenes.every((s) => s.kind !== 'battle') &&
        draft.quests.length === 2 &&
        draft.scenes.filter((s) => s.kind === 'story').length === 2,
      JSON.stringify({
        places: draft.places.length,
        stones: draft.places[0].portals.filter((p) => p.kind === 'teleport').length,
        songs: draft.music.songs.length,
        combat: draft.combat.kind
      })
    )

    // Play: the menu, a new game, and the present village on the screen.
    await page.evaluate('window.dispatchEvent(new KeyboardEvent("keydown", { key: "F5" }))')
    await sleep(500)
    check(
      'cardteller: Play opens the game',
      (await page.evaluate('document.getElementById("play-overlay").classList.contains("hidden")')) === false
    )
    await sleep(3600)
    await press('Enter', 'Enter', 13)
    await sleep(900)
    const lit = await page.evaluate(`(() => {
      const canvas = document.getElementById('play-canvas')
      const data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data
      let n = 0
      for (let i = 0; i < data.length; i += 4) if (data[i] + data[i + 1] + data[i + 2] > 120) n += 1
      return n
    })()`)
    check(
      'cardteller: a new game draws the present village',
      (await page.evaluate('document.getElementById("play-canvas").width')) > 100 && lit > 400,
      `lit ${lit}`
    )
    await page.screenshot('en-cardteller-world.png')
    check('cardteller: the template plays without errors', page.problems.length === 0, page.problems.join(' | '))
  } finally {
    page?.close()
    // Wait for the window to really be gone: a window still on screen occludes
    // the next one, and an occluded window stops painting, which the next pass
    // would read as a black canvas.
    app.process.kill('SIGTERM')
    await Promise.race([new Promise((resolve) => app.process.once('exit', resolve)), sleep(2000)])
    if (app.process.exitCode === null && app.process.signalCode === null) app.process.kill('SIGKILL')
    await Promise.race([new Promise((resolve) => app.process.once('exit', resolve)), sleep(1000)])
    if (failures > 0) {
      console.log('\n--- app log ---')
      console.log(app.log.join('').slice(-2000))
    }
  }
}

// The workshop speaks English only, so the end-to-end run drives the English
// window. LAZY_E2E_LANG stays as the way to run a single pass by hand.
const only = process.env.LAZY_E2E_LANG ?? ''

if (!only || only === 'en-US')
  await run('en-US', 9341, {
  lang: 'english',
  appName: 'Lazy RPG Maker',
  paint: 'Paint',
  painted: 'painted',
  charactersWord: 'characters',
  duplicate: 'Duplicate',
  starterName: 'The lazy village',
  starterPlace: 'The village',
  secondScene: 'Scene 3',
  farmer: 'Farmer',
  hero: 'Hero',
  horse: 'Horse',
  writeTalk: 'Write the conversation',
  talk: 'The conversation',
  changes: 'What it changes',
  zoneWord: 'Zone',
  checksWord: 'Checks',
  villageGreen: 'The village green',
  door: 'Door',
  nothing: 'Nothing selected.'
})

if (!only || only === 'en-US') await runBeasts(9342)
if (!only || only === 'en-US') await runCozyFarm(9343)
if (!only || only === 'en-US') await runCardteller(9344)


console.log(`\nScreenshots in ${SHOTS}`)
if (failures > 0) {
  console.log(`${failures} checks failed`)
  process.exit(1)
}
console.log('All checks passed')
