// The board of the grounds: the drawings the program itself makes, at eight times
// their size, with a field of four by four cells beside them to show that a floor
// tiles. It is the honest way to judge a sixteen pixel drawing — not by reading the
// code that made it, but by looking at a picture of it.
//
//   node scripts/tiles-board.mjs              (writes screenshots/tiles.png)
//
// scripts/screenshots.mjs calls this too, so `npm run screenshots` writes the board
// with the rest of the pictures. The modules are served by Vite straight out of
// src/, so the board cannot drift from the drawings it shows: there is no copy of
// the art here, only a page that asks the program for its grounds.
import { createServer } from 'node:http'
import { mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { createServer as createViteServer } from 'vite'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const OUT = fileURLToPath(new URL('../screenshots', import.meta.url))

// The page that draws the board. Everything it knows about the grounds it reads
// out of the program: the list, the names, which of them block the way, and the
// drawing of each one, variant by variant.
const PAGE = `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<title>The grounds</title>
<style>
  html, body { margin: 0; background: #14141f; }
  canvas { display: block; image-rendering: pixelated; }
</style>
</head>
<body>
<canvas id="board"></canvas>
<script type="module">
import { TILES } from '/src/shared/doc.ts'
import { ART_TILE, tileImage, tileVariantAt } from '/src/shared/art.ts'

const SCALE = 8 // a ground, eight times its size
const FIELD_SCALE = 3 // a field of cells, three times
const CELLS = 4 // a field is four cells by four
const PAD = 16
const GAP = 10
const LABEL = 20
const WIDTH = 1200
const INK = '#14141f'
const PAPER = '#f2e7cd'
const DIM = '#9aa3b5'
const ACCENT = '#e8c451'

// The new grounds are the ones from the plank floor on; the split is by name, so
// the board keeps working if a ground is added in front of them.
const firstNew = TILES.findIndex((tile) => tile.name === 'Wood floor')
const split = firstNew < 0 ? TILES.length : firstNew
const NEW = TILES.map((tile, index) => ({ tile, index })).slice(split)
const BESIDE = ['Grass', 'Stone', 'Wall', 'Wall 2', 'Sidewalk', 'Roof', 'Bridge', 'Brown rock']
  .map((name) => TILES.findIndex((tile) => tile.name === name))
  .filter((index) => index >= 0)

const drawers = []
let y = PAD
const at = () => y

function band(title, note) {
  const top = at()
  drawers.push((ctx) => {
    ctx.fillStyle = ACCENT
    ctx.font = 'bold 15px monospace'
    ctx.fillText(title, PAD, top + 14)
    if (note) {
      ctx.fillStyle = DIM
      ctx.font = '12px monospace'
      ctx.fillText(note, PAD + ctx.measureText(title).width + 240, top + 14)
    }
  })
  y += 26
}

/** One ground at the given scale, with its number and its name under it. */
function ground(index, x, top, scale, marked) {
  const side = ART_TILE * scale
  drawers.push((ctx) => {
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(tileImage(index, 0, 0, 'spring'), x, top, side, side)
    ctx.strokeStyle = marked ? ACCENT : '#3c4152'
    ctx.lineWidth = 1
    ctx.strokeRect(x - 0.5, top - 0.5, side + 1, side + 1)
    ctx.fillStyle = marked ? PAPER : DIM
    ctx.font = '11px monospace'
    ctx.fillText(String(index) + ' ' + TILES[index].name, x, top + side + 14)
  })
}

/** A field of cells of one ground, each with the variant its place is given. */
function field(index, x, top) {
  const side = ART_TILE * FIELD_SCALE
  drawers.push((ctx) => {
    ctx.imageSmoothingEnabled = false
    for (let row = 0; row < CELLS; row++) {
      for (let col = 0; col < CELLS; col++) {
        ctx.drawImage(
          tileImage(index, tileVariantAt(col, row), 0, 'spring'),
          x + col * side,
          top + row * side,
          side,
          side
        )
      }
    }
    ctx.strokeStyle = '#3c4152'
    ctx.lineWidth = 1
    ctx.strokeRect(x - 0.5, top - 0.5, side * CELLS + 1, side * CELLS + 1)
    ctx.fillStyle = DIM
    ctx.font = '11px monospace'
    ctx.fillText(TILES[index].name + ' — ' + CELLS + 'x' + CELLS + ' cells', x, top + side * CELLS + 14)
  })
}

band('The ' + NEW.length + ' new grounds, at eight times their size', 'gold frame = new')
{
  const perRow = 8
  const side = ART_TILE * SCALE
  NEW.forEach(({ index }, i) => {
    const col = i % perRow
    const row = Math.floor(i / perRow)
    if (col === 0 && i > 0) y += side + LABEL + GAP
    ground(index, PAD + col * (side + GAP), at(), SCALE, true)
  })
  y += side + LABEL + GAP + 10
}

band('The grounds already in the palette, to judge the new ones against')
{
  const side = ART_TILE * SCALE
  BESIDE.forEach((index, i) => {
    ground(index, PAD + i * (side + GAP), at(), SCALE, false)
  })
  y += side + LABEL + GAP + 10
}

band('A field of four by four cells, each with the variant its place is given', 'does it tile?')
{
  // Five to a row: a floor is shown four cells by four, so a row of them is wide
  // enough, and the band grows downward when a palette grows.
  const perRow = 5
  const side = ART_TILE * FIELD_SCALE * CELLS
  const floors = NEW.filter(({ tile }) => !tile.solid)
  floors.forEach(({ index }, i) => {
    const col = i % perRow
    if (col === 0 && i > 0) y += side + LABEL + GAP
    field(index, PAD + col * (side + GAP), at())
  })
  if (floors.length) y += side + LABEL + GAP
}

band('A room and a yard, painted with the new grounds', 'the way a map reads')
{
  const COLS = 14
  const ROWS = 9
  const SCENE = 4 // a cell of the scene, four times its size
  const side = ART_TILE * SCENE
  const index = (name) => TILES.findIndex((tile) => tile.name === name)
  const scene = Array.from({ length: ROWS }, () => Array(COLS).fill(index('Wood floor')))
  const put = (name, col, row) => {
    scene[row][col] = index(name)
  }
  // The walls of the room, two windows in the north wall and a door in the south.
  for (let col = 0; col < COLS; col++) {
    put('Plaster wall', col, 0)
    put('Plaster wall', col, ROWS - 3)
  }
  for (let row = 0; row < ROWS - 2; row++) {
    put('Plaster wall', 0, row)
    put('Plaster wall', COLS - 1, row)
  }
  put('Window wall', 3, 0)
  put('Window wall', 4, 0)
  put('Window wall', 9, 0)
  put('Window wall', 10, 0)
  put('Wood floor', 6, ROWS - 3)
  put('Wood floor', 7, ROWS - 3)
  // The furniture, against the walls the way a person puts it.
  put('Shelf', 1, 1)
  put('Shelf', 2, 1)
  put('Bed', 1, 2)
  put('Chair', 1, 3)
  put('Table', 5, 2)
  put('Table', 6, 2)
  put('Chair', 5, 3)
  put('Chair', 6, 3)
  put('Counter', 8, 1)
  put('Counter', 9, 1)
  put('Counter', 10, 1)
  put('Fireplace', 12, 2)
  put('Brick wall', 12, 1)
  put('Brick wall', 12, 3)
  for (let row = 4; row < 6; row++) {
    for (let col = 4; col < 9; col++) put('Carpet', col, row)
  }
  put('Tile floor', 11, 4)
  put('Tile floor', 12, 4)
  put('Tile floor', 11, 5)
  put('Tile floor', 12, 5)
  // The yard below the house.
  for (let col = 0; col < COLS; col++) {
    put('Cobbles', col, ROWS - 2)
    put('Gravel', col, ROWS - 1)
  }
  put('Hedge', 1, ROWS - 1)
  put('Hedge', 2, ROWS - 1)
  put('Hedge', 3, ROWS - 1)
  put('Fence', 10, ROWS - 1)
  put('Fence', 11, ROWS - 1)
  put('Fence', 12, ROWS - 1)

  const top = at()
  drawers.push((ctx) => {
    ctx.imageSmoothingEnabled = false
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        ctx.drawImage(
          tileImage(scene[row][col], tileVariantAt(col, row), 0, 'spring'),
          PAD + col * side,
          top + row * side,
          side,
          side
        )
      }
    }
    ctx.strokeStyle = '#3c4152'
    ctx.lineWidth = 1
    ctx.strokeRect(PAD - 0.5, top - 0.5, side * COLS + 1, side * ROWS + 1)
  })
  y += side * ROWS + GAP
}

const height = Math.ceil(y) + PAD
const canvas = document.getElementById('board')
canvas.width = WIDTH
canvas.height = height
canvas.style.width = WIDTH + 'px'
canvas.style.height = height + 'px'
const ctx = canvas.getContext('2d')
ctx.fillStyle = INK
ctx.fillRect(0, 0, WIDTH, height)
ctx.textBaseline = 'alphabetic'
for (const draw of drawers) draw(ctx)
window.__boardDone = { width: WIDTH, height, grounds: TILES.length, fresh: NEW.length }
</script>
</body>
</html>`

/**
 * Writes the board. `browser` is a Playwright browser, so the script that takes
 * the other pictures can take this one with the same browser it already has.
 */
export async function writeTileBoard(browser, name = 'tiles.png') {
  const vite = await createViteServer({
    root: ROOT,
    configFile: false,
    logLevel: 'silent',
    appType: 'custom',
    server: { middlewareMode: true },
    optimizeDeps: { noDiscovery: true }
  })
  const server = createServer((req, res) => {
    if (req.url === '/' || req.url.startsWith('/board')) {
      res.writeHead(200, { 'content-type': 'text/html' })
      res.end(PAGE)
      return
    }
    vite.middlewares(req, res, () => {
      res.writeHead(404)
      res.end('nope')
    })
  })
  await new Promise((resolve) => server.listen(0, resolve))
  const port = server.address().port
  await mkdir(OUT, { recursive: true })

  const page = await browser.newPage({ viewport: { width: 1240, height: 900 }, deviceScaleFactor: 1 })
  const errors = []
  page.on('pageerror', (error) => errors.push(String(error)))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  try {
    await page.goto(`http://127.0.0.1:${port}/board.html`, { waitUntil: 'load' })
    await page.waitForFunction(() => window.__boardDone, null, { timeout: 20000 })
    const done = await page.evaluate(() => window.__boardDone)
    const canvas = page.locator('#board')
    await canvas.screenshot({ path: `${OUT}/${name}` })
    return { name, ...done, errors }
  } finally {
    await page.close()
    await new Promise((resolve) => server.close(resolve))
    await vite.close()
  }
}

// Run on its own: `node scripts/tiles-board.mjs`.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { chromium } = await import('playwright')
  const browser = await chromium.launch()
  const written = await writeTileBoard(browser)
  console.log('board:', JSON.stringify(written))
  await browser.close()
  process.exit(written.errors.length ? 1 : 0)
}
