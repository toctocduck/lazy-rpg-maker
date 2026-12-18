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
await page.waitForTimeout(2000)

const patched = await page.evaluate(() => {
  const raw = window.localStorage.getItem('lazyrpg.autosave')
  if (!raw) return { ok: false, why: 'no autosave' }
  const project = JSON.parse(raw)
  const place = project.places?.[0]
  const hero = place?.characters.find((one) => one.kind === 'hero')
  if (!place || !hero) return { ok: false, why: 'no hero' }
  project.scenes.push({
    id: 's-sign', name: 'The sign', kind: 'story', transition: null,
    steps: [
      { kind: 'emote', characterId: hero.id, sign: 'heart', duration: 8 },
      { kind: 'say', speaker: 'Hero', lines: ['A heart, over my head.'] }
    ]
  })
  // The scene plays as the introduction of a new game: no walking, no portal.
  project.title = project.title ?? {}
  project.title.introSceneId = 's-sign'
  window.localStorage.setItem('lazyrpg.autosave', JSON.stringify(project))
  return { ok: true, hero: { id: hero.id, x: hero.x, y: hero.y }, intro: 's-sign' }
})
console.log('patched:', JSON.stringify(patched))

await page.reload({ waitUntil: 'networkidle' })
await page.waitForTimeout(1600)
await page.evaluate(() => document.getElementById('splash-overlay')?.click())
await page.waitForTimeout(400)
const continued = await page.evaluate(() => {
  const first = document.querySelector('#start-body button')
  const label = first?.textContent ?? ''
  first?.click()
  return label
})
console.log('start window:', JSON.stringify(continued))
await page.waitForTimeout(1600)
await page.evaluate(() => document.getElementById('play')?.click())
await page.waitForTimeout(1600)
await page.keyboard.press('Enter')
await page.waitForTimeout(1400)

// The head of the hero: the camera keeps them in the middle of the picture.
const head = () => page.evaluate(() => {
  const canvas = document.getElementById('play-canvas')
  const ctx = canvas.getContext('2d')
  const cx = Math.round(canvas.width / 2)
  const cy = Math.round(canvas.height / 2)
  const box = { x: cx - 14, y: cy - 58, w: 28, h: 30 }
  const frame = ctx.getImageData(box.x, box.y, box.w, box.h)
  let cream = 0
  let ink = 0
  for (let index = 0; index < frame.data.length; index += 4) {
    const [r, g, b] = [frame.data[index], frame.data[index + 1], frame.data[index + 2]]
    if (Math.abs(r - 242) < 8 && Math.abs(g - 231) < 8 && Math.abs(b - 205) < 8) cream += 1
    if (r < 40 && g < 40 && b < 56) ink += 1
  }
  return { cream, ink }
})
const before = await head()
await page.screenshot({ path: '/tmp/emote-before.png' })
await page.waitForTimeout(1500)
const during = await head()
await page.screenshot({ path: '/tmp/emote-during.png' })
console.log('head:', JSON.stringify({ before, during }))
console.log('errors:', errors.length ? errors.slice(0, 3) : 'none')
await browser.close()
server.close()
process.exit(during.cream > before.cream + 10 && errors.length === 0 ? 0 : 1)
