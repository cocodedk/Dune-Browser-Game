import { test, expect } from '@playwright/test'
import { advanceUntilArrived, completeOpeningBriefing, enterGameFromTitle, reachFirstCrew } from './helpers'
import { hotspotsFor, TRADE_SPOT } from '../src/scene/location/locationDefs'
import { hotspotToCanvas } from '../src/ui/scene2d/hotspotHit'
import { INITIAL_VILLAGES } from '../src/data/villages'
import { MARKET_STOCK } from '../src/game-engine/market/market'
import { buyLabel, marketTitle, shortOfTitheLine } from '../src/ui/marketCopy'
import { createTitheState, daysRemaining } from '../src/game-engine/tithe/tithe'
import { CENTRE_TOLERANCE_PX, canvasBox, settleFrames } from './screens2dHelpers'

// Saltglass S133a: the den's Trade spot opens the market dead centre, its
// buy buttons read "Buy (price)", and × or Escape closes it.

const DEN_ID = 'ninefathom'
/** One game-day in game seconds (TimeSystem's DAY_SECONDS; that module pulls in JSON this runner cannot load). */
const DAY_SECONDS = 60
/** Clock steps of one game-day while the crew earns; ten end by day 11, before the day-12 tithe. */
const EARN_STEP_S = DAY_SECONDS
const EARN_STEPS = 10
/** Lets each clock step land before the next. */
const STEP_WAIT_MS = 300

test('the Trade spot opens the market centred, and a skiff can be bought', async ({ page }, info) => {
  test.setTimeout(60000)
  await page.goto('/?debug=1')
  await enterGameFromTitle(page)
  await completeOpeningBriefing(page)
  await reachFirstCrew(page)
  const den = INITIAL_VILLAGES.find(v => v.id === DEN_ID)
  const skiff = MARKET_STOCK.find(s => s.kind === 'skiff')
  const trade = den && hotspotsFor(den.kind, true).find(s => s.id === TRADE_SPOT)
  if (!den || !skiff || !trade) throw new Error('den, skiff or Trade spot missing')
  // Let the first crew earn enough for a skiff (glass starts below its price).
  for (let i = 0; i < EARN_STEPS; i++) {
    if (await page.evaluate(() => window.__DUNE__?.player?.().glass ?? 0) >= skiff.price) break
    const now = await page.evaluate(() => window.__DUNE__?.worldTime ?? 0)
    await page.evaluate(t => window.__DUNE__?.setTime?.(t), now + EARN_STEP_S)
    await page.waitForTimeout(STEP_WAIT_MS)
  }
  await page.getByRole('button', { name: new RegExp(`^${den.name}`) }).dispatchEvent('click')
  await advanceUntilArrived(page, DEN_ID)
  await page.waitForFunction(() => window.__DUNE__?.mode === 'location')
  await settleFrames(page)
  const title = page.getByText(marketTitle(den.name), { exact: true })
  await expect(title).toHaveCount(0) // not in the command column
  await page.screenshot({ path: info.outputPath('before-trade.png') })

  const box = await canvasBox(page)
  const p = hotspotToCanvas(trade, box.width, box.height)
  await page.mouse.click(box.x + p.x, box.y + p.y)
  await expect(title).toBeVisible()
  await settleFrames(page)
  const frames = await page.evaluate(() => [...document.querySelectorAll('[data-center-frame]')].map(f => {
    const r = f.getBoundingClientRect()
    return { dx: r.x + r.width / 2 - window.innerWidth / 2, dy: r.y + r.height / 2 - window.innerHeight / 2 }
  }))
  expect(frames).toHaveLength(1)
  expect(Math.abs(frames[0].dx)).toBeLessThanOrEqual(CENTRE_TOLERANCE_PX)
  expect(Math.abs(frames[0].dy)).toBeLessThanOrEqual(CENTRE_TOLERANCE_PX)
  await page.screenshot({ path: info.outputPath('market-open.png') })

  const glassBefore = await page.evaluate(() => window.__DUNE__?.player?.().glass ?? 0)
  expect(glassBefore, 'canary: enough glass for a skiff').toBeGreaterThanOrEqual(skiff.price)
  // S144: the skiff row says what buying it leaves against the day-12 tithe.
  const tithe = createTitheState()
  const day = Math.floor(await page.evaluate(() => window.__DUNE__?.worldTime ?? 0) / DAY_SECONDS)
  const shortLine = shortOfTitheLine(tithe.amount - (glassBefore - skiff.price), daysRemaining(tithe, day))
  expect(shortLine, 'canary: a skiff leaves you short of the first tithe').not.toBeNull()
  await expect(page.getByText(shortLine ?? '', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: buyLabel(skiff.price), exact: true }).click()
  await expect.poll(() => page.evaluate(() => window.__DUNE__?.player?.().glass ?? 0))
    .toBeLessThanOrEqual(glassBefore - skiff.price + 1)

  await page.keyboard.press('Escape')
  await expect(title).toHaveCount(0)
  expect(await page.evaluate(() => window.__DUNE__?.mode), 'Escape closes the market only').toBe('location')
  await page.mouse.click(box.x + p.x, box.y + p.y)
  await expect(title).toBeVisible()
  await page.getByRole('button', { name: 'Close', exact: true }).click()
  await expect(title).toHaveCount(0)
})
