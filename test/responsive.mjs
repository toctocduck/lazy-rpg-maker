// The editor on a tablet: no horizontal overflow, chrome that keeps its height,
// the map that keeps the middle (or the whole width in portrait), a finger that
// paints, two that zoom.
//
// It runs headless against out/renderer, so `npm run build` has to have run:
// `npm run test:responsive` does both.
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

const SIZES = [
  { name: 'landscape 1280×800', width: 1280, height: 800, portrait: false },
  { name: 'landscape 1024×768', width: 1024, height: 768, portrait: false },
  { name: 'portrait 800×1280', width: 800, height: 1280, portrait: true },
  { name: 'portrait 600×960', width: 600, height: 960, portrait: true }
]

let failures = 0
function check(name, condition, extra = '') {
  if (condition) {
    console.log(`  ok   ${name}`)
  } else {
    failures++
    console.log(`  FAIL ${name}${extra ? ` — ${extra}` : ''}`)
  }
}

const server = createServer(async (req, res) => {
  try {
    const path = req.url === '/' ? '/index.html' : req.url.split('?')[0]
    const body = await readFile(join(ROOT, path))
    res.writeHead(200, { 'content-type': MIME[extname(path)] ?? 'application/octet-stream' })
    res.end(body)
  } catch {
    res.writeHead(404)
    res.end('not found')
  }
})
await new Promise((resolve) => server.listen(0, resolve))
const port = server.address().port

const browser = await chromium.launch()
for (const size of SIZES) {
  console.log(`\n${size.name}`)
  const page = await browser.newPage({
    viewport: { width: size.width, height: size.height },
    hasTouch: true
  })
  await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(700)
  // The splash of the web build is the first thing on screen, and any click
  // closes it: the start window only appears afterwards.
  await page.click('#splash-overlay')
  await page.waitForTimeout(500)
  await page.evaluate(() => { document.getElementById('start-overlay')?.classList.add('hidden') })
  await page.click('#web-menu')
  await page.waitForTimeout(200)
  await page.click('#web-menu-panel button[data-action="example-village"]')
  await page.waitForTimeout(1200)
  await page.evaluate(() => { document.getElementById('start-overlay')?.classList.add('hidden') })

  const layout = await page.evaluate(() => {
    const rect = (selector) => document.querySelector(selector).getBoundingClientRect()
    const painted = (document.getElementById('counts')?.textContent ?? '').match(/(\d+) painted/)
    const buttons = [...document.querySelectorAll('button, select')].filter(
      (node) => node.getBoundingClientRect().width > 0 && !node.closest('.toast')
    )
    return {
      overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      stage: { w: Math.round(rect('.stage').width), y: Math.round(rect('.stage').y) },
      palette: { y: Math.round(rect('.palette').y) },
      inspector: { y: Math.round(rect('.inspector').y) },
      views: Math.round(rect('.views').height),
      // The grip of the palette is a handle between two columns. In one column it
      // would float over the map and swallow the strokes that begin on it, so it
      // is taken out of the grid entirely and takes no room.
      grip: (() => {
        const grip = document.getElementById('palette-grip')
        if (!grip) return null
        const box = grip.getBoundingClientRect()
        return { shown: getComputedStyle(grip).display !== 'none', width: Math.round(box.width) }
      })(),
      painted: painted ? Number(painted[1]) : -1,
      smallTargets: buttons
        .filter((node) => node.getBoundingClientRect().height < 32)
        .map((node) => `${node.id || node.className}:${Math.round(node.getBoundingClientRect().height)}`)
    }
  })

  check('nothing spills sideways', layout.overflowX === 0, `${layout.overflowX}px`)
  check(
    size.portrait
      ? 'portrait: the grip of the palette is out of the way'
      : 'landscape: the grip of the palette is there, between the two columns',
    size.portrait ? layout.grip?.shown === false : layout.grip?.shown === true,
    JSON.stringify(layout.grip)
  )
  check(
    'the grip takes no room in a window of one column',
    size.portrait ? layout.grip?.width === 0 : (layout.grip?.width ?? 0) > 0,
    JSON.stringify(layout.grip)
  )
  check('the bar of the views keeps its height', layout.views >= 40, `${layout.views}px`)
  check('the map keeps the width', layout.stage.w >= size.width * (size.portrait ? 0.98 : 0.55), `${layout.stage.w}px of ${size.width}`)
  check(
    size.portrait
      ? 'portrait: the map is above the palette, and the palette above the card'
      : 'landscape: the three columns start on the same line',
    size.portrait
      ? layout.stage.y < layout.palette.y && layout.palette.y < layout.inspector.y
      : layout.palette.y === layout.stage.y && layout.stage.y === layout.inspector.y,
    JSON.stringify([layout.stage.y, layout.palette.y, layout.inspector.y])
  )
  check(
    'a finger can hit what it is meant to hit',
    layout.smallTargets.length === 0,
    layout.smallTargets.join(', ')
  )

  // One finger paints: the touch events a real finger produces.
  const client = await page.context().newCDPSession(page)
  const middle = await page.evaluate(() => {
    const rect = document.querySelector('.stage').getBoundingClientRect()
    return { x: Math.round(rect.x + rect.width / 2), y: Math.round(rect.y + rect.height * 0.6) }
  })
  await client.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: middle.x - 30, y: middle.y }]
  })
  await client.send('Input.dispatchTouchEvent', {
    type: 'touchMove',
    touchPoints: [{ x: middle.x + 30, y: middle.y }]
  })
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await page.waitForTimeout(250)
  const afterTouch = await page.evaluate(() => ({
    painted: Number(
      (document.getElementById('counts')?.textContent ?? '').match(/(\d+) painted/)?.[1] ?? -1
    ),
    scrolled: window.scrollY !== 0
  }))
  check('a finger paints and the page stays put', afterTouch.painted !== layout.painted, `${layout.painted} -> ${afterTouch.painted}`)
  check('the page did not scroll under the stroke', afterTouch.scrolled === false)

  // Two fingers zoom, because a tablet has no wheel.
  const zoomBefore = await page.evaluate(() => window.lazyEditor.zoom)
  await client.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [
      { x: middle.x - 40, y: middle.y },
      { x: middle.x + 40, y: middle.y }
    ]
  })
  await client.send('Input.dispatchTouchEvent', {
    type: 'touchMove',
    touchPoints: [
      { x: middle.x - 90, y: middle.y },
      { x: middle.x + 90, y: middle.y }
    ]
  })
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await page.waitForTimeout(200)
  const zoomAfter = await page.evaluate(() => window.lazyEditor.zoom)
  check('two fingers zoom in', zoomAfter > zoomBefore * 1.2, `${zoomBefore} -> ${zoomAfter}`)

  // The pad over the game: a finger presses a button, the button is a key, the
  // hero walks. This is the whole chain that was missing on a tablet.
  if (size.name === 'portrait 800×1280') {
    await page.evaluate(() => document.getElementById('play').click())
    await page.waitForTimeout(4200)
    const padShown = await page.evaluate(() => {
      const pad = document.getElementById('lazy-pad')
      return pad !== null && !pad.classList.contains('hidden')
    })
    check('the pad is over the game', padShown)

    const padPoint = async (action) =>
      page.evaluate((name) => {
        const node = document.querySelector(`#lazy-pad [data-pad='${name}']`)
        const rect = node.getBoundingClientRect()
        return { x: Math.round(rect.x + rect.width / 2), y: Math.round(rect.y + rect.height / 2) }
      }, action)
    const tapPad = async (action) => {
      const point = await padPoint(action)
      await client.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ x: point.x, y: point.y }]
      })
      await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    }

    // Out of the opening cards and the title menu, into the world.
    for (let tap = 0; tap < 3; tap++) {
      await tapPad('a')
      await page.waitForTimeout(600)
    }
    const before = await page.evaluate(() => ({
      x: window.lazyPlay?.state?.hero?.x ?? -1,
      y: window.lazyPlay?.state?.hero?.y ?? -1
    }))
    check('the game is running, and the hero is on a cell', before.x >= 0, JSON.stringify(before))

    const right = await padPoint('right')
    await client.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: right.x, y: right.y }]
    })
    await page.waitForTimeout(900)
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await page.waitForTimeout(200)
    const after = await page.evaluate(() => ({
      x: window.lazyPlay?.state?.hero?.x ?? -1,
      y: window.lazyPlay?.state?.hero?.y ?? -1
    }))
    check(
      'a finger on the pad walks the hero',
      after.x !== before.x || after.y !== before.y,
      `${JSON.stringify(before)} -> ${JSON.stringify(after)}`
    )
  }

  await page.close()
}

await browser.close()
server.close()

console.log(failures === 0 ? '\nAll checks passed' : `\n${failures} checks failed`)
process.exit(failures === 0 ? 0 : 1)
