import { test, expect } from '@playwright/test'
import { advanceUntilArrived, completeOpeningBriefing, enterGameFromTitle } from './helpers'
import { callTool, listTools } from './play/playThroughTools'
import { INITIAL_VILLAGES } from '../src/data/villages'
import { MARKET_STOCK } from '../src/game-engine/market/market'
import { marketTitle } from '../src/ui/marketCopy'

// Saltglass S133c: the trade WebMCP tool opens the den's market and buys an
// item. Playwright's bundled Chromium has no WebMCP, so this runs the
// installed Chrome with the WebMCP feature switched on.

const DEN_ID = 'ninefathom'
const TRADE = 'trade'
/** The cheapest item, affordable from the starting glass. */
const ITEM = 'krys'

interface TradeAnswer { ok: boolean; reason: string | null; stock: { item: string; label: string; price: number }[] }

test.use({ channel: 'chrome', launchOptions: { args: ['--enable-features=WebMCP'] } })

test('trade opens the market at the den and a buy works', async ({ page }, info) => {
  test.setTimeout(60000)
  await page.goto('/?view=2d&debug=1')
  await enterGameFromTitle(page)
  await completeOpeningBriefing(page)
  await page.waitForFunction(() => window.__DUNE__?.mode === 'strategic')
  expect((await listTools(page, [TRADE])).notProved).toEqual([])

  const away = await callTool<TradeAnswer>(page, TRADE)
  expect(away.ok).toBe(false)
  expect(away.stock).toEqual([])

  const den = INITIAL_VILLAGES.find(v => v.id === DEN_ID)
  const item = MARKET_STOCK.find(s => s.kind === ITEM)
  if (!den || !item) throw new Error('den or item missing')
  await page.getByRole('button', { name: new RegExp(`^${den.name}`) }).dispatchEvent('click')
  await advanceUntilArrived(page, DEN_ID)
  await page.waitForFunction(() => window.__DUNE__?.mode === 'location')

  const glassBefore = await page.evaluate(() => window.__DUNE__?.player?.().glass ?? 0)
  expect(glassBefore, 'canary: the starting glass buys the item').toBeGreaterThanOrEqual(item.price)
  const bought = await callTool<TradeAnswer>(page, TRADE, { item: ITEM })
  expect(bought).toMatchObject({ ok: true, reason: null })
  expect(bought.stock.map(s => s.item)).toContain(ITEM)
  await expect(page.getByText(marketTitle(den.name), { exact: true })).toBeVisible()
  await expect.poll(() => page.evaluate(() => window.__DUNE__?.player?.().glass ?? 0))
    .toBeLessThanOrEqual(glassBefore - item.price + 1)
  await page.screenshot({ path: info.outputPath('trade-bought.png') })
})
