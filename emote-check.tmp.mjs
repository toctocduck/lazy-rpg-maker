import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { join, extname } from 'node:path'
import { chromium } from 'playwright'

const ROOT = 'out/renderer'
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff': 'font/woff', '.woff2': 'font/woff2', '.json': 'application/json', '.mid': 'audio/midi' }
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
page.on('pageerror', (error) => errors.push(error.message))

await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'networkidle' })
await page.waitForTimeout(1400)
await page.evaluate(() => document.getElementById('splash-overlay')?.click())
await page.waitForTimeout(400)
await page.evaluate(() => document.querySelector('#start-body button')?.click())
await page.waitForTimeout(1200)
await page.evaluate(() => { document.getElementById('web-menu').click(); document.querySelector('#web-menu-panel button[data-action="example-village"]').click() })
await page.waitForTimeout(1800)

// The autosave is the world as the app holds it: a scene with the sign, and a
// portal two cells to the right of the hero that plays it.
const patched = await page.evaluate(() => {
  const raw = window.localStorage.getItem('lazyrpg.autosave')
  if (!raw) return { ok: false, why: 'no autosave' }
  const project = JSON.parse(raw)
  const place = project.places?.[0]
  if (!place) return { ok: false, why: 'no place' }
  const hero = place.characters.find((one) => one.kind === 'hero') ?? place.characters[0]
  if (!hero) return { ok: false, why: 'no hero' }
  project.scenes = project.scenes ?? []
  project.scenes.push({
    id: 's-sign',
    name: 'The sign',
    kind: 'story',
    transition: null,
    steps: [
      { kind: 'emote', characterId: hero.id, sign: 'heart', duration: 6 },
      { kind: 'say', speaker: 'Hero', lines: ['A heart, over my head.'] }
    ]
  })
  const x = Math.min(place.map.cols - 2, hero.x + 2)
  place.portals = place.portals ?? []
  place.portals.push({
    id: 'p-sign',
    kind: 'door',
    col: x,
    row: hero.y,
    toCol: hero.x,
    toRow: hero.y,
    toDirection: 'down',
    transition: null,
    sceneId: 's-sign',
    placeId: null
  })
  window.localStorage.setItem('lazyrpg.autosave', JSON.stringify(project))
  return { ok: true, hero: { id: hero.id, x: hero.x, y: hero.y }, portal: { x, y: hero.y } }
})
console.log('patched:', JSON.stringify(patched))
if (!patched.ok) {
  await browser.close(); server.close()
  process.exit(1)
}

await page.reload({ waitUntil: 'networkidle' })
await page.waitForTimeout(1600)
await page.evaluate(() => document.getElementById('splash-overlay')?.click())
await page.waitForTimeout(500)
await page.evaluate(() => document.getElementById('play')?.click())
await page.waitForTimeout(1800)
const open = await page.evaluate(() => !document.getElementById('play-overlay')?.classList.contains('hidden'))
console.log('play overlay:', open)
await page.keyboard.press('Enter')
await page.waitForTimeout(1200)
// Walk right, one cell at a time, until the scene starts (or six tries).
for (let step = 0; step < 6; step++) {
  await page.keyboard.down('ArrowRight')
  await page.waitForTimeout(300)
  await page.keyboard.up('ArrowRight')
  await page.waitForTimeout(400)
}
await page.waitForTimeout(900)
const read = await page.evaluate(() => {
  const canvas = document.getElementById('play-canvas')
  const ctx = canvas.getContext('2d')
  const frame = ctx.getImageData(0, 0, canvas.width, canvas.height)
  let cream = 0
  let heart = 0
  for (let index = 0; index < frame.data.length; index += 4) {
    const [r, g, b] = [frame.data[index], frame.data[index + 1], frame.data[index + 2]]
    if (Math.abs(r - 242) < 6 && Math.abs(g - 231) < 6 && Math.abs(b - 205) < 6) cream += 1
    if (Math.abs(r - 168) < 8 && Math.abs(g - 64) < 8 && Math.abs(b - 47) < 8) heart += 1
  }
  const dialogue = document.getElementById('play-canvas')
  return { cream, heart, size: [canvas.width, canvas.height], dialogue: !!dialogue }
})
console.log('pixels:', JSON.stringify(read))
await page.screenshot({ path: '/tmp/emote-play.png' })
console.log('errors:', errors.length ? errors.slice(0, 3) : 'none')
await browser.close()
server.close()
process.exit(read.cream > 30 && errors.length === 0 ? 0 : 1)
