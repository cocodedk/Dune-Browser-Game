// e2e/play/actTwoSteps.ts
// Saltglass SPLAY: act 2 played through the page's WebMCP tools only, doing
// what the objective banner names at each step, from the start of act 2 to
// the end card (moved here from act2.play.spec.ts, SA6+SA7, so the campaign
// spec can run it after act 1). describe does not report the banner, so its
// title is read from the page. Written for a clock 40 times the 1x pace.

import { expect } from '@playwright/test'
import type { Page, TestInfo } from '@playwright/test'
import { act, callTool } from './playThroughTools'
import { advanceUntil, closeConversation, describe, journey, shot, type TithePolicy } from './playSteps'
import { actTwoBanner } from '../../src/ui/actTwoObjectiveCopy'
import { BUILT_END_BANNER, BUILT_END_TITLE } from '../../src/ui/builtEndCopy'
import { BULB_CACHE_PRICE } from '../../src/game-engine/market/market'
import { INITIAL_GLASS_FIELDS } from '../../src/data/glassFields'

const SMUGGLER_DEN = 'ninefathom'
/** Next to both the den and the third clan, so every hop is in range. */
const WAYPOINT = 'saint_ebba'
const BULB_CACHE = 'bulb_cache'
const PLANT = 'ecology'
/** The fourth tithe on normal: the cache is bought only when it leaves that in hand. */
const NEXT_TITHE = 45
const STEP_WAIT_MS = 120000
const PROSPECT = 'prospect'

interface Gear { gear: { id: string; kind: string; crewId: string | null }[]; crews: { id: string; placeId: string; size: number; task: string }[] }
interface Places { places: { id: string; name: string }[]; routes: { from: string; to: string }[] }

const title = (page: Page) => page.getByTestId('objective-title')
const glass = (page: Page) => page.evaluate(() => window.__DUNE__?.player?.().glass ?? 0)
const endCard = (page: Page) => page.getByTestId('built-end-card')

/** Plays from the first day of act 2 to the end card, paying each tithe by `policy`. */
export async function playActTwo(page: Page, info: TestInfo, policy: TithePolicy): Promise<void> {
  const advance = (done: () => Promise<boolean>, what: string) => advanceUntil(page, done, what, STEP_WAIT_MS, policy)
  const hop = async (placeId: string) => {
    await journey(page, placeId, STEP_WAIT_MS, policy)
    await closeConversation(page)
  }
  /** Runs time on until the banner names `wanted`: it hides its line while a tithe card is open. */
  const banner = (wanted: string | RegExp, step: string) => advance(async () => {
    const shown = (await title(page).textContent()) ?? ''
    return typeof wanted === 'string' ? shown === wanted : wanted.test(shown)
  }, `showed the ${step} step`)
  /** Goes straight there when the map draws a route from here, else through the waypoint. */
  const go = async (placeId: string) => {
    const here = (await describe(page)).playerLocation?.id
    const { routes } = await callTool<Places>(page, 'map_places')
    const linked = here === placeId || routes.some(r => (r.from === here && r.to === placeId) || (r.to === here && r.from === placeId))
    if (!linked) await hop(WAYPOINT)
    await hop(placeId)
  }

  // 0. Act 1 leaves the third clan's crew idle (describe offers its harvest)
  // and the skiff crew prospecting, which the banner sends back to harvest (SA9).
  const offered = (await describe(page)).decision
  if (offered?.kind === 'first_harvest') await act(page, 'order_crew', { crewId: offered.crewId, fieldId: offered.fieldId })
  const prospector = (await callTool<Gear>(page, 'issue_equipment')).crews.find(c => c.task === PROSPECT)
  if (prospector) {
    const { places } = await callTool<Places>(page, 'map_places')
    const crew = { ...prospector, place: places.find(p => p.id === prospector.placeId)?.name ?? '', here: false }
    // The title names the crew; the field is the one whose line the banner shows.
    const named = (fieldId: string) => actTwoBanner({ kind: 'harvest', crew, fieldId }).substeps![1]
    await banner(actTwoBanner({ kind: 'harvest', crew, fieldId: '' }).title, 'harvest')
    await shot(page, info, 'a2-00-harvest')
    const field = await (async () => {
      for (const f of INITIAL_GLASS_FIELDS) if (await page.getByText(named(f.id)).count()) return f.id
      return null
    })()
    expect(field, 'the banner names no known glass field').not.toBeNull()
    await go(prospector.placeId)
    await act(page, 'order_crew', { crewId: prospector.id, fieldId: field })
  }

  // 1. Buy a bulb cache at Ninefathom, once the stock spares it.
  await banner(actTwoBanner({ kind: 'buy', glass: 0, price: BULB_CACHE_PRICE }).title, 'buy')
  await shot(page, info, 'a2-01-buy')
  await advance(async () => (await glass(page)) >= BULB_CACHE_PRICE + NEXT_TITHE, 'spared the price')
  await go(SMUGGLER_DEN)
  await act(page, 'trade', { item: BULB_CACHE })

  // 2. Give it to a crew of 20 or more, at the market.
  await banner(actTwoBanner({ kind: 'give' }).title, 'give')
  await shot(page, info, 'a2-02-give')
  const { gear, crews } = await callTool<Gear>(page, 'issue_equipment')
  const cache = gear.find(g => g.kind === BULB_CACHE && g.crewId === null)
  const crew = crews[crews.length - 1]
  expect(cache, 'the bulb cache is not in store').toBeDefined()
  await act(page, 'issue_equipment', { equipmentId: cache!.id, crewId: crew.id })

  // 3. Set that crew to plant where it stands.
  await banner(/to plant/, 'plant')
  await shot(page, info, 'a2-03-plant')
  await go(crew.placeId)
  await act(page, 'order_crew', { crewId: crew.id, task: PLANT })

  // 4. Keep planting until the water is back; the end card closes act 2.
  await banner(actTwoBanner({ kind: 'water', water: 0, crew: { id: '', placeId: '', place: '', size: 0, here: true } }).title, 'water')
  await shot(page, info, 'a2-04-water')
  await advance(async () => (await endCard(page).count()) > 0, 'reached the end card')
  await expect(endCard(page).getByText(BUILT_END_TITLE)).toBeVisible()
  await expect(title(page)).toHaveText(BUILT_END_BANNER)
  await shot(page, info, 'a2-05-end-card')
}
