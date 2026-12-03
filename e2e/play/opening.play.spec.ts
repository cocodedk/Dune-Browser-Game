import { test, expect } from '@playwright/test'
import type { Page, TestInfo } from '@playwright/test'
import { enterGameFromTitle } from '../helpers'
import { act, callTool, listTools } from './playThroughTools'

// Saltglass S115: the opening loop played through the page's WebMCP tools
// only — briefing, the trip to the first clan (The Tern's Keel, by way of
// The Morrow), Harrow's conversation and his first trust. Playwright opens the
// page, takes one screenshot per step and clicks the title screen, which
// declares no tools (they register with the 2D game page). Playwright's
// bundled Chromium has no WebMCP, so this runs the installed Chrome.

const TOOLS = [
  'choose_option', 'conversation_options', 'describe', 'location_hotspots', 'map_places',
  'pause', 'select_place', 'set_speed', 'speak', 'travel',
]

/** The briefing replies, in order (data/dialogue/opening-briefing.ts, opening-ledger.ts). */
const BRIEFING_REPLIES = [
  /understand the numbers first/i, /hear him out/i, /show me the rest/i,
  /what it becomes/i, /we are short/i, /closes it/i, /go earn one/i,
]
const WAYPOINT_ID = 'hagg'
const FIRST_CLAN_ID = 'red_wall_sietch'
const CLAN_LEADER = 'Harrow'
/** The fastest speed the status bar offers. */
const FAST_SPEED = 5
/** Long enough for both hops of the trip plus the title and the briefing. */
const PLAY_TIMEOUT_MS = 120000
const HOP_TIMEOUT_MS = 30000

interface Describe { mode: string; playerLocation: { id: string } | null; traveling: boolean; tools: string[] }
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
  expect((await describe(page)).playerLocation?.id).toBe('arrakeen')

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
})
