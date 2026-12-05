import { test, expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import { enterGameFromTitle } from '../helpers'
import { ACT1_TEST_SPEED, fastClockQuery } from '../testSpeed'
import { act, callTool, listTools } from './playThroughTools'
import {
  BRIEFING_REPLIES, advanceUntil, closeConversation, conversation, decision, describe, giftAndPledge,
  payInFull, reply, shot, travelTo,
} from './playSteps'

// Saltglass S148: a new campaign played to act 2 through the page's WebMCP
// tools only, at a fixed seed: the opening and the first clan, a second
// clan won with gifts, two tithes paid in full, a skiff bought, issued and
// sent prospecting, wait_for_event until a hidden clan turns up, the third
// pledge and the third full tithe, and act 2. Playwright opens the page,
// clicks the title screen (it declares no tools) and takes screenshots.

/** The seed this run is pinned to (store.ts reads ?seed= for a new campaign). */
const PLAY_SEED = 1
/** 1x on a slower test clock (ACT1_TEST_SPEED): faster, days slip by between tool calls. */
const PLAY_SPEED = 1
const SECOND_CLAN_ID = 'saint_ebba'
const SMUGGLER_DEN = 'ninefathom'
const SKIFF = 'skiff'
const PROSPECT = 'prospect'
const FULL_TITHES_BEFORE_SKIFF = 2
/** Ceilings from before the fast test clock (12 real seconds a day at speed 5); a tithe falls due every 8 days. */
const TITHE_WAIT_MS = 150000
const FIND_WAIT_MS = 240000
const ACT_TWO_WAIT_MS = 240000
const JOURNEY_WAIT_MS = 60000
/** How long a conversation may take to open after a tithe is paid. */
const LATE_CONVERSATION_MS = 3000
const PLAY_TIMEOUT_MS = 900000

interface Gear { gear: { id: string; kind: string; crewId: string | null }[]; crews: { id: string; placeId: string; size: number; task: string }[] }
interface Places { places: { id: string; kind: string }[] }

test.use({ channel: 'chrome', launchOptions: { args: ['--enable-features=WebMCP'] } })

const wrecks = async (page: Page): Promise<string[]> =>
  (await callTool<Places>(page, 'map_places')).places.filter(p => p.kind === 'wreck').map(p => p.id)
const gear = (page: Page) => callTool<Gear>(page, 'issue_equipment')

/** Orders the crew describe offers to harvest, then leaves the place. */
async function harvestAndLeave(page: Page): Promise<void> {
  const harvest = await decision(page, 'first_harvest')
  await act(page, 'order_crew', { crewId: harvest.crewId, fieldId: harvest.fieldId })
  if ((await describe(page)).mode === 'location') await act(page, 'depart')
}

/** Travels to a place while time runs on, paying any tithe that falls due on the way. */
async function journey(page: Page, placeId: string): Promise<void> {
  await act(page, 'travel', { placeId })
  await advanceUntil(page, async () => {
    const now = await describe(page)
    return !now.traveling && now.playerLocation?.id === placeId
  }, `reached ${placeId}`, JOURNEY_WAIT_MS)
}

/** Closes the conversation that opens just after a tithe is paid, if one does. */
async function closeLateConversation(page: Page): Promise<void> {
  await expect.poll(async () => (await conversation(page)).available, { timeout: LATE_CONVERSATION_MS }).toBe(true).catch(() => {})
  await closeConversation(page)
}

test('a new campaign reaches act 2 through WebMCP tools alone', async ({ page }, info) => {
  test.setTimeout(PLAY_TIMEOUT_MS)
  await page.goto(`/?view=2d&seed=${PLAY_SEED}&${fastClockQuery(ACT1_TEST_SPEED)}`)
  await enterGameFromTitle(page)
  const { notProved } = await listTools(page, ['gift', 'issue_equipment', 'order_crew', 'trade', 'wait_for_event'])
  expect(notProved, `not proved (not listed by getTools): ${notProved.join(', ')}`).toEqual([])

  // The opening: the briefing, the first clan's trust, its pledge and harvest.
  await expect.poll(async () => (await describe(page)).mode).toBe('conversation')
  for (const wanted of BRIEFING_REPLIES) await reply(page, wanted)
  await act(page, 'set_speed', { speed: PLAY_SPEED })
  await travelTo(page, 'morrow')
  await travelTo(page, 'terns_keel')
  await reply(page, /fair exchange/i)
  await reply(page, /agreed/i)
  await expect.poll(async () => (await conversation(page)).available).toBe(false)
  await act(page, 'pledge')
  await harvestAndLeave(page)
  await shot(page, info, '01-first-clan')

  // The second clan, won with gifts of saltglass.
  await travelTo(page, SECOND_CLAN_ID)
  await closeConversation(page)
  await giftAndPledge(page)
  await harvestAndLeave(page)
  await shot(page, info, '02-second-clan')

  // Two tithes paid in full (days 12 and 20), each followed by the auditor's word.
  const titheDue = async () => (await describe(page)).decision?.kind === 'tithe'
  for (let i = 0; i < FULL_TITHES_BEFORE_SKIFF; i++) {
    await advanceUntil(page, titheDue, 'a tithe fell due', TITHE_WAIT_MS)
    await payInFull(page, await decision(page, 'tithe'))
    await closeLateConversation(page)
  }
  await shot(page, info, '03-tithes-paid')

  // A skiff from the den, handed to a crew, and that crew sent prospecting.
  await travelTo(page, SMUGGLER_DEN)
  await act(page, 'trade', { item: SKIFF })
  const { gear: owned, crews } = await gear(page)
  const skiff = owned.find(g => g.kind === SKIFF && g.crewId === null)
  const crew = crews[crews.length - 1]
  expect(skiff, 'the skiff is not in store').toBeDefined()
  await act(page, 'issue_equipment', { equipmentId: skiff!.id, crewId: crew.id })
  expect((await gear(page)).gear.find(g => g.id === skiff!.id)?.crewId).toBe(crew.id)
  await travelTo(page, crew.placeId)
  await closeConversation(page)
  await act(page, 'order_crew', { crewId: crew.id, task: PROSPECT })
  if ((await describe(page)).mode === 'location') await act(page, 'depart')
  await shot(page, info, '04-prospecting')

  // wait_for_event until the crew finds a hidden clan; then the third pledge.
  const known = await wrecks(page)
  let found: string | undefined
  await advanceUntil(page, async () => (found = (await wrecks(page)).find(id => !known.includes(id))) !== undefined,
    'found a hidden clan', FIND_WAIT_MS)
  await journey(page, found!)
  await closeConversation(page)
  await giftAndPledge(page)
  await shot(page, info, '05-third-pledge')
  await advanceUntil(page, async () => (await describe(page)).act === 'act2', 'reached act 2', ACT_TWO_WAIT_MS)
  await shot(page, info, '06-act-2')
})
