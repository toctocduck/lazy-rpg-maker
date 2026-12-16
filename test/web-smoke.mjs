// Smoke test: serve out/renderer, open the editor in headless Chromium, and
// check that it boots in web mode (web bridge installed, no page errors).
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { join, extname } from 'node:path'
import { chromium } from 'playwright'

const ROOT = new URL('../out/renderer', import.meta.url).pathname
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

// Switch to the music view (DOM-only) to prove the tabs work on the web build.
await page.click('#music')
await page.waitForTimeout(500)
const musicVisible = await page.evaluate(() => !document.querySelector('[data-view="music"]').classList.contains('hidden'))
console.log('musicVisible:', musicVisible)

await page.screenshot({ path: '/tmp/web-editor.png' })
console.log('errors:', errors.length ? errors : 'none')
await browser.close()
server.close()
process.exit(errors.length === 0 && report.hasLazy && report.webMenuVisible && panelVisible && musicVisible ? 0 : 1)
