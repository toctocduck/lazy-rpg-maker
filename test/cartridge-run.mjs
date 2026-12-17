// The cartridge, opened the way a libretro core opens it: a folder with
// index.js and game.json, a canvas that belongs to the frontend, and keys.
//
// The core cannot be installed here, so this is the closest honest check: the
// game is exported from the editor as a .jsgame, unzipped, served as a folder,
// and played in a page that gives it nothing but a canvas. If it survives that,
// the only thing left for a handheld is the core itself.
import { createServer } from 'node:http'
import { execFileSync } from 'node:child_process'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { existsSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, extname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const ROOT = fileURLToPath(new URL('../out/renderer', import.meta.url))
let failures = 0
function check(name, condition, extra = '') {
  if (condition) {
    console.log(`  ok   ${name}`)
  } else {
    failures++
    console.log(`  FAIL ${name}${extra ? ` — ${extra}` : ''}`)
  }
}

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2' }
const cart = await mkdtemp(join(tmpdir(), 'lazy-cart-'))

// What a core sees: no HTML, so the frontend owns the page.
const page = `<!doctype html><html><head><meta charset="utf-8"></head>
<body style="margin:0;background:#000"><canvas id="game"></canvas>
<script src="index.js"></script></body></html>`

const server = createServer(async (req, res) => {
  const asked = (req.url ?? '/').split('?')[0]
  const url = asked === '/' ? '/index.html' : asked
  // The fake frontend lives beside the editor bundle: "/" is the editor itself.
  if (asked === '/core') {
    res.writeHead(200, { 'content-type': 'text/html' })
    res.end(page)
    return
  }
  const candidates = [join(cart, url), join(ROOT, url)]
  for (const file of candidates) {
    if (!existsSync(file)) continue
    if (!statSync(file).isFile()) continue
    const body = await readFile(file)
    res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' })
    res.end(body)
    return
  }
  res.writeHead(404)
  res.end('no')
})
await new Promise((resolve) => server.listen(0, resolve))
const port = server.address().port

const browser = await chromium.launch()

// 1. Export a cartridge from the editor, the way the player does it.
const editor = await browser.newPage({ viewport: { width: 1280, height: 800 } })
await editor.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'networkidle' })
await editor.waitForTimeout(700)
// The splash of the web build is the first thing on screen, and any click closes
// it: the start window only appears afterwards.
await editor.click('#splash-overlay')
await editor.waitForTimeout(500)
await editor.evaluate(() => { for (const id of ['start-overlay', 'welcome-overlay']) document.getElementById(id)?.classList.add('hidden') })
await editor.click('#web-menu')
await editor.waitForTimeout(200)
await editor.click('#web-menu-panel button[data-action="example-village"]')
await editor.waitForTimeout(1500)
await editor.evaluate(() => { for (const id of ['start-overlay', 'welcome-overlay']) document.getElementById(id)?.classList.add('hidden') })
await editor.click('#export')
await editor.waitForTimeout(300)
const options = await editor.evaluate(() => document.querySelectorAll('#export-overlay .option').length)
check('the export window offers three shapes of the game', options === 3, `counted ${options}`)
const download = await Promise.all([
  editor.waitForEvent('download', { timeout: 30000 }),
  editor.click('#export-cartridge')
]).then(([event]) => event)
const archive = join(cart, '..', 'game.jsgame')
await download.saveAs(archive)
const bytes = (await readFile(archive)).length
check('the cartridge is one file', /\.jsgame$/.test(download.suggestedFilename()), download.suggestedFilename())
check('and it is not empty', bytes > 100_000, `${bytes} bytes`)
await editor.close()

// 2. Unzip it, because a frontend reads the folder.
execFileSync('unzip', ['-o', '-q', archive, '-d', cart])
for (const name of ['index.js', 'game.json', 'package.json']) {
  check(`the folder holds ${name}`, existsSync(join(cart, name)))
}

// 3. Play it with nothing but a canvas and a keyboard.
const play = await browser.newPage({ viewport: { width: 640, height: 480 } })
const errors = []
play.on('pageerror', (error) => errors.push(error.message))
play.on('console', (message) => {
  if (message.type() === 'error') errors.push(message.text())
})
await play.goto(`http://127.0.0.1:${port}/core`, { waitUntil: 'networkidle' })
await play.waitForTimeout(4000)
const state = await play.evaluate(() => {
  const canvas = document.getElementById('game')
  const context = canvas.getContext('2d')
  const data = context.getImageData(0, 0, canvas.width, canvas.height).data
  let lit = 0
  for (let i = 0; i < data.length; i += 4) if (data[i] + data[i + 1] + data[i + 2] > 40) lit++
  return { size: `${canvas.width}x${canvas.height}`, lit }
})
check('the cartridge draws at 320 by 288', state.size === '320x288', state.size)
check('the picture is not a black screen', state.lit > 5000, `${state.lit} lit pixels`)
check('nothing threw in the console', errors.length === 0, errors.join(' | '))

// The keys are the frontend's, the game just reads them.
const before = await play.evaluate(() => document.getElementById('game').toDataURL().length)
await play.keyboard.press('ArrowDown')
await play.waitForTimeout(400)
await play.keyboard.press('Enter')
await play.waitForTimeout(1200)
const after = await play.evaluate(() => document.getElementById('game').toDataURL().length)
check('the keys reach the game', before !== after)

await play.screenshot({ path: '/tmp/cartridge-run.png' })
await browser.close()
server.close()
await rm(archive, { force: true })
await rm(cart, { recursive: true, force: true })

console.log(failures === 0 ? '\nAll checks passed' : `\n${failures} checks failed`)
process.exit(failures === 0 ? 0 : 1)
