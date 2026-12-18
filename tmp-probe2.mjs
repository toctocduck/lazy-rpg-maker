import { chromium } from 'playwright'

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 960, height: 640 } })
const errors = []
page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`))
page.on('console', (msg) => { if (msg.type() === 'error') errors.push(`console: ${msg.text()}`) })
await page.goto('file:///tmp/grisbino-a1.html')
await page.waitForTimeout(1000)
await page.keyboard.press('Enter')
await page.waitForTimeout(500)
await page.keyboard.press('Enter')
await page.waitForTimeout(600)
await page.screenshot({ path: '/tmp/a1.png' })
// Talk to whatever is in front: a pickup or nobody.
await page.keyboard.press('KeyE')
await page.waitForTimeout(400)
await page.screenshot({ path: '/tmp/a1-talk.png' })
await page.keyboard.press('Enter')
await page.waitForTimeout(300)
await page.keyboard.press('Enter')
await page.waitForTimeout(300)
// Walk up into the meadow to reach the plettro at 13,7.
for (let step = 0; step < 4; step += 1) {
  await page.keyboard.down('ArrowUp')
  await page.waitForTimeout(300)
  await page.keyboard.up('ArrowUp')
  await page.waitForTimeout(80)
}
await page.screenshot({ path: '/tmp/a1-meadow.png' })
console.log(errors.join('\n') || 'no errors')
await browser.close()
