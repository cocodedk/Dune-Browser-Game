import { test, expect } from '@playwright/test'
import type { Page, TestInfo } from '@playwright/test'
import { enterGameFromTitle } from '../helpers'
import { act, callTool, listTools } from './playThroughTools'

// Saltglass S115, S119: the opening played through the page's WebMCP tools
// only — briefing, the trip to the first clan (The Tern's Keel, by way of
// The Morrow), Harrow's conversation and his first trust, the pledge, the
// first harvest order and the first tribute paid. Playwright opens the
// page, takes one screenshot per step and clicks the title screen, which
// declares no tools (they register with the 2D game page). Playwright's
// bundled Chromium has no WebMCP, so this runs the installed Chrome.

const TOOLS = [
  'choose_option', 'conversation_options', 'depart', 'describe', 'location_hotspots', 'map_places',
  'map_storms', 'order_crew', 'pause', 'pay_tithe', 'people_here', 'pledge', 'select_place', 'set_speed', 'speak', 'trade', 'travel', 'wait_for_event',
]

/** The briefing replies, in order (data/dialogue/opening-briefing.ts, opening-ledger.ts). */
const BRIEFING_REPLIES = [
  /understand the numbers first/i, /hear him out/i, /show me the rest/i,
  /what it becomes/i, /we are short/i, /closes it/i, /go earn one/i,
]
const WAYPOINT_ID = 'morrow'
const FIRST_CLAN_ID = 'terns_keel'
const CLAN_LEADER = 'Harrow'
/** The fastest speed the status bar offers. */
const FAST_SPEED = 5
/** Game days run 60 game seconds, so day 12 at speed 5 is about 144 real seconds. */
const TITHE_TIMEOUT_MS = 180000
/** The tithe wait plus both hops of the trip, the title and the briefing. */
const PLAY_TIMEOUT_MS = 300000
const HOP_TIMEOUT_MS = 30000

type Decision =
  | { kind: 'tithe'; due: number; maxPayable: number }
  | { kind: 'pledge'; placeId: string }
  | { kind: 'first_harvest'; crewId: string; fieldId: string }
interface Describe {
  mode: string; playerLocation: { id: string } | null; traveling: boolean; decision: Decision | null; tools: string[]
}
interface People { people: { id: string; name: string }[] }
interface Options { available: boolean; speaker: string | null; text: string | null; options: { id: string; text: string }[] }

test.use({ channel: 'chrome', launchOptions: { args: ['--enable-features=WebMCP'] } })

const describe = (page: Page) => callTool<Describe>(page, 'describe')
const conversation = (page: Page) => callTool<Options>(page, 'conversation_options')

async function shot(page: Page, info: TestInfo, step: string): Promise<void> {
  await page.screenshot({ path: info.outputPath(`${step}.png`) })
}

/** Waits for the reply that matches, picks it with choose_option and returns the line it answered. */
async function reply(page: Page, wanted: RegExp): Promise<Options> {
  const seen: { line?: Options; optionId?: string } = {}
  await expect.poll(async () => {
    seen.line = await conversation(page)
    seen.optionId = seen.line.options.find(o => wanted.test(o.text))?.id
    return seen.optionId !== undefined
  }, { message: `no reply matching ${wanted}` }).toBe(true)
  await act(page, 'choose_option', { optionId: seen.optionId })
  return seen.line as Options
}

/** Waits until describe offers a decision of `kind` and returns it. */
async function decision<K extends Decision['kind']>(page: Page, kind: K, timeout?: number): Promise<Extract<Decision, { kind: K }>> {
  let seen: Describe | undefined
  await expect.poll(async () => {
    seen = await describe(page)
    return seen.decision?.kind
  }, { timeout, message: `no ${kind} decision` }).toBe(kind)
  return seen?.decision as Extract<Decision, { kind: K }>
}

/** Travels to a place and waits until describe says the player stands there. */
async function travelTo(page: Page, placeId: string): Promise<void> {
  await act(page, 'travel', { placeId })
  await expect.poll(async () => {
    const now = await describe(page)
    return !now.traveling && now.playerLocation?.id === placeId
  }, { timeout: HOP_TIMEOUT_MS }).toBe(true)
}

test('the opening loop plays through WebMCP tools alone', async ({ page }, info) => {
  test.setTimeout(PLAY_TIMEOUT_MS)
  await page.goto('/?view=2d')
  await shot(page, info, '01-title')
  await enterGameFromTitle(page)

  const { listed, notProved } = await listTools(page, TOOLS)
  expect(notProved, `not proved (not listed by getTools): ${notProved.join(', ')}`).toEqual([])
  expect([...listed].sort()).toEqual(TOOLS)
  expect([...(await describe(page)).tools].sort()).toEqual(TOOLS)

  // The briefing opens on its own; every reply goes through choose_option.
  await expect.poll(async () => (await describe(page)).mode).toBe('conversation')
  await shot(page, info, '02-briefing')
  for (const wanted of BRIEFING_REPLIES) await reply(page, wanted)
  await expect.poll(async () => (await describe(page)).mode).toBe('strategic')
  expect((await describe(page)).playerLocation?.id).toBe('port_lumen')

  // Two hops to the first clan; The Morrow is the waypoint in walking range.
  await act(page, 'set_speed', { speed: FAST_SPEED })
  await travelTo(page, WAYPOINT_ID)
  await shot(page, info, '03-waypoint')
  await travelTo(page, FIRST_CLAN_ID)

  // Harrow speaks first: his conversation opens on arrival.
  await expect.poll(async () => (await conversation(page)).speaker).toBe(CLAN_LEADER)
  await shot(page, info, '04-first-clan')

  // First trust: his test, the answer that earns it, his acknowledgement.
  await reply(page, /fair exchange/i)
  const acknowledgement = await reply(page, /agreed/i)
  expect(acknowledgement.speaker).toBe(CLAN_LEADER)
  expect(acknowledgement.text).toMatch(/Tern’s Keel keeps to its side/)
  await expect.poll(async () => (await conversation(page)).available).toBe(false)
  await shot(page, info, '05-first-trust')
  const { people } = await callTool<People>(page, 'people_here')
  expect(people.map(p => p.name)).toContain(CLAN_LEADER)

  // The pledge and the first harvest order, with the ids describe offers.
  expect((await decision(page, 'pledge')).placeId).toBe(FIRST_CLAN_ID)
  await act(page, 'pledge')
  const harvest = await decision(page, 'first_harvest')
  await act(page, 'order_crew', { crewId: harvest.crewId, fieldId: harvest.fieldId })
  await shot(page, info, '06-harvest-ordered')
  await act(page, 'depart')
  await expect.poll(async () => (await describe(page)).mode).not.toBe('location')

  // The tribute falls due on day 12 and holds the clock until it is paid.
  const tithe = await decision(page, 'tithe', TITHE_TIMEOUT_MS)
  await shot(page, info, '07-tithe')
  const held = await callTool<{ ok: boolean }>(page, 'set_speed', { speed: FAST_SPEED })
  expect(held.ok).toBe(false)
  await act(page, 'pay_tithe', { amount: tithe.maxPayable })
  await expect.poll(async () => (await describe(page)).decision?.kind).not.toBe('tithe')
  expect((await callTool<{ ok: boolean }>(page, 'pay_tithe', { amount: tithe.maxPayable })).ok).toBe(false)
  await shot(page, info, '08-tithe-paid')
})
