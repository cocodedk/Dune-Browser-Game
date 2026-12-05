import { test, expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import { enterGameFromTitle } from '../helpers'
import { fastClockQuery } from '../testSpeed'
import { act, callTool, listTools } from './playThroughTools'
import { BRIEFING_REPLIES, closeConversation, describe, reply, shot } from './playSteps'
import { actTwoBanner } from '../../src/ui/actTwoObjectiveCopy'
import { BUILT_END_BANNER, BUILT_END_TITLE } from '../../src/ui/builtEndCopy'
import { BULB_CACHE_PRICE } from '../../src/game-engine/market/market'

// Saltglass SA6+SA7: act 2 played through the page's WebMCP tools only,
// doing what the objective banner names at each step, from the start of
// act 2 to the end card. Act 2 starts from the debug setter startActTwo
// (src/runtime/debug/debugActTwo.ts: where the actTwo agent stands on day 29,
// normal, seed 1): playing act 1 first takes about six minutes and is
// act1.play.spec.ts's job. describe does not report the banner, so its title
// is read from the page. Tithes are paid as far as the stock goes: on
// normal the act-2 tithes outgrow two harvesting crews (SA8).

const PLAY_SEED = 1
const PLAY_SPEED = 1
const SMUGGLER_DEN = 'ninefathom'
/** Next to both the den and the third clan, so every hop is in range. */
const WAYPOINT = 'saint_ebba'
const BULB_CACHE = 'bulb_cache'
const PLANT = 'ecology'
/** The fourth tithe on normal (startActTwo): the cache is bought only when it leaves that in hand. */
const NEXT_TITHE = 45
const LOOP_INTERVAL_MS = 1000
const STEP_WAIT_MS = 120000
const PLAY_TIMEOUT_MS = 600000

interface Gear { gear: { id: string; kind: string; crewId: string | null }[]; crews: { id: string; placeId: string; size: number }[] }

test.use({ channel: 'chrome', launchOptions: { args: ['--enable-features=WebMCP'] } })

const title = (page: Page) => page.getByTestId('objective-title')
const glass = (page: Page) => page.evaluate(() => window.__DUNE__?.player?.().glass ?? 0)
const endCard = (page: Page) => page.getByTestId('built-end-card')

/** Runs time on until `done` holds, paying each tithe as far as the stock goes and closing any conversation. */
async function advanceUntil(page: Page, done: () => Promise<boolean>, what: string): Promise<void> {
  await expect.poll(async () => {
    if (await done()) return true
    const now = await describe(page)
    if (now.decision?.kind === 'tithe') await act(page, 'pay_tithe', { amount: now.decision.maxPayable })
    else if (now.mode === 'conversation') await closeConversation(page)
    else await callTool(page, 'wait_for_event')
    return false
  }, { timeout: STEP_WAIT_MS, intervals: [LOOP_INTERVAL_MS], message: `never ${what}` }).toBe(true)
}

/** Travels to a place, paying any tithe on the way, and closes the conversation that greets the player. */
async function journey(page: Page, placeId: string): Promise<void> {
  const now = await describe(page)
  if (now.playerLocation?.id === placeId && !now.traveling) return
  await act(page, 'travel', { placeId })
  await advanceUntil(page, async () => {
    const at = await describe(page)
    return !at.traveling && at.playerLocation?.id === placeId
  }, `reached ${placeId}`)
  await closeConversation(page)
}

test('act 2 is played to the end card by doing what the banner says', async ({ page }, info) => {
  test.setTimeout(PLAY_TIMEOUT_MS)
  await page.goto(`/?view=2d&seed=${PLAY_SEED}&${fastClockQuery()}`)
  await enterGameFromTitle(page)
  const { notProved } = await listTools(page, ['issue_equipment', 'order_crew', 'trade', 'wait_for_event'])
  expect(notProved, `not proved (not listed by getTools): ${notProved.join(', ')}`).toEqual([])
  for (const wanted of BRIEFING_REPLIES) await reply(page, wanted)
  await page.evaluate(() => window.__DUNE__?.startActTwo?.())
  await act(page, 'set_speed', { speed: PLAY_SPEED })

  // 1. Buy a bulb cache at Ninefathom, once the stock spares it.
  await expect(title(page)).toHaveText(actTwoBanner({ kind: 'buy', glass: 0, price: BULB_CACHE_PRICE }).title)
  await shot(page, info, '01-buy')
  await advanceUntil(page, async () => (await glass(page)) >= BULB_CACHE_PRICE + NEXT_TITHE, 'spared the price')
  await journey(page, SMUGGLER_DEN)
  await act(page, 'trade', { item: BULB_CACHE })

  // 2. Give it to a crew of 20 or more, at the market.
  await expect(title(page)).toHaveText(actTwoBanner({ kind: 'give' }).title)
  await shot(page, info, '02-give')
  const { gear, crews } = await callTool<Gear>(page, 'issue_equipment')
  const cache = gear.find(g => g.kind === BULB_CACHE && g.crewId === null)
  const crew = crews[crews.length - 1]
  expect(cache, 'the bulb cache is not in store').toBeDefined()
  await act(page, 'issue_equipment', { equipmentId: cache!.id, crewId: crew.id })

  // 3. Set that crew to plant where it stands.
  await expect(title(page)).toContainText('to plant')
  await shot(page, info, '03-plant')
  await journey(page, WAYPOINT)
  await journey(page, crew.placeId)
  await act(page, 'order_crew', { crewId: crew.id, task: PLANT })

  // 4. Keep planting until the water is back; the end card closes act 2.
  await expect(title(page)).toHaveText(actTwoBanner({ kind: 'water', water: 0, crew: { id: '', placeId: '', place: '', size: 0, here: true } }).title)
  await shot(page, info, '04-water')
  await advanceUntil(page, async () => (await endCard(page).count()) > 0, 'reached the end card')
  await expect(endCard(page).getByText(BUILT_END_TITLE)).toBeVisible()
  await expect(title(page)).toHaveText(BUILT_END_BANNER)
  await shot(page, info, '05-end-card')
})
