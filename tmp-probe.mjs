import { chromium } from 'playwright'

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 960, height: 640 } })
const errors = []
page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`))
page.on('console', (msg) => { if (msg.type() === 'error') errors.push(`console: ${msg.text()}`) })
await page.goto('file:///tmp/grisbino.html')
await page.waitForTimeout(1200)
// Start the game: press the action key once or twice.
await page.keyboard.press('Enter')
await page.waitForTimeout(400)
await page.keyboard.press('Enter')
await page.waitForTimeout(400)
await page.screenshot({ path: '/tmp/g1.png' })

// Walk right for a while to reach the act 1 road.
for (let step = 0; step < 12; step += 1) {
  await page.keyboard.down('ArrowRight')
  await page.waitForTimeout(320)
  await page.keyboard.up('ArrowRight')
  await page.waitForTimeout(80)
}
await page.screenshot({ path: '/tmp/g2.png' })
console.log(errors.join('\n') || 'no errors')
await browser.close()
