// The exported page for a phone, opened on a phone-sized screen: the picture has
// to fill the glass and the pad has to be there. This is the check the user
// asked for after seeing a game in a little box on a tablet.
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { existsSync, statSync } from 'node:fs'
import { join, extname } from 'node:path'
import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { chromium } from 'playwright'

const ROOT = '/home/tommaso/Applications/lazy-rpg-maker/out/renderer'
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json' }
let failures = 0
function check(name, condition, extra = '') {
  if (condition) console.log(`  ok   ${name}`)
  else {
    failures++
    console.log(`  FAIL ${name}${extra ? ` — ${extra}` : ''}`)
  }
}

const server = createServer(async (req, res) => {
  const path = (req.url ?? '/').split('?')[0]
  const file = join(ROOT, path === '/' ? '/index.html' : path)
  if (!existsSync(file) || !statSync(file).isFile()) {
    res.writeHead(404)
    res.end('no')
    return
  }
  res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' })
  res.end(await readFile(file))
})
await new Promise((r) => server.listen(0, r))
const port = server.address().port
const browser = await chromium.launch()

// 1. Export the phone page from the editor.
const editor = await browser.newPage({ viewport: { width: 1280, height: 800 } })
await editor.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'networkidle' })
await editor.waitForTimeout(900)
await editor.click('#splash-overlay')
await editor.waitForTimeout(500)
await editor.evaluate(() => {
  for (const id of ['start-overlay', 'welcome-overlay']) document.getElementById(id)?.classList.add('hidden')
})
await editor.click('#web-menu')
await editor.waitForTimeout(200)
await editor.click('#web-menu-panel button[data-action="example-village"]')
await editor.waitForTimeout(1500)
await editor.click('#export')
await editor.waitForTimeout(300)
const download = await Promise.all([
  editor.waitForEvent('download', { timeout: 30000 }),
  editor.click('#export-mobile')
]).then(([event]) => event)
const folder = await mkdtemp(join(tmpdir(), 'lazy-phone-'))
const file = join(folder, 'game-phone.html')
await download.saveAs(file)
check('the export is the phone page', /phone/.test(download.suggestedFilename()), download.suggestedFilename())
await editor.close()

// 2. Open it on a phone, with a finger.
const phone = await browser.newContext({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
  deviceScaleFactor: 3
})
const page = await phone.newPage()
const errors = []
page.on('pageerror', (error) => errors.push(error.message))
await page.goto(`file://${file}`, { waitUntil: 'networkidle' })
await page.waitForTimeout(2500)
const shape = await page.evaluate(() => {
  const canvas = document.getElementById('game')
  const box = canvas.getBoundingClientRect()
  const pad = document.getElementById('lazy-pad')
  return {
    css: [Math.round(box.width), Math.round(box.height)],
    pixels: [canvas.width, canvas.height],
    window: [window.innerWidth, window.innerHeight],
    padShown: !!pad && !pad.classList.contains('hidden')
  }
})
console.log('  phone:', JSON.stringify(shape))
check('the picture fills the width', shape.css[0] === shape.window[0], `${shape.css[0]} of ${shape.window[0]}`)
check('it is not a small box', shape.css[1] > shape.window[1] * 0.35, `${shape.css[1]} tall`)
check('the pad is on the glass', shape.padShown)
check('nothing threw', errors.length === 0, errors.join(' | '))
await page.screenshot({ path: '/tmp/phone-export.png' })

// 3. The same page on a tablet, in landscape.
const tablet = await browser.newContext({
  viewport: { width: 1280, height: 800 },
  hasTouch: true,
  isMobile: true,
  deviceScaleFactor: 2
})
const larger = await tablet.newPage()
await larger.goto(`file://${file}`, { waitUntil: 'networkidle' })
await larger.waitForTimeout(2500)
const big = await larger.evaluate(() => {
  const canvas = document.getElementById('game')
  const box = canvas.getBoundingClientRect()
  return {
    css: [Math.round(box.width), Math.round(box.height)],
    window: [window.innerWidth, window.innerHeight]
  }
})
console.log('  tablet:', JSON.stringify(big))
check('the picture fills the height of a tablet', big.css[1] === big.window[1], `${big.css[1]} of ${big.window[1]}`)
check('and leaves the sides dark', big.css[0] < big.window[0])
await larger.screenshot({ path: '/tmp/tablet-export.png' })

await browser.close()
server.close()
console.log(failures === 0 ? '\nAll checks passed' : `\n${failures} failed`)
process.exit(failures === 0 ? 0 : 1)
