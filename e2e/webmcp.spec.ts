import { test, expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import { chooseReply, completeOpeningBriefing, enterGameFromTitle } from './helpers'
import { FAST_CLOCK_QUERY } from './testSpeed'
import { FIRST_DEADLINE_DAY } from '../src/game-engine/tithe/tithe'
import { positionToCanvas } from '../src/ui/map2d/positionToCanvas'

// Saltglass S10: the 2D game page declares its WebMCP read tools. Playwright's
// bundled Chromium has no WebMCP, so this spec runs the installed Chrome with
// the WebMCP feature switched on. Every call goes through the registry
// (getTools / executeTool); a tool the registry does not list is not proved.

const TOOLS = [
  'choose_option', 'conversation_options', 'depart', 'describe', 'gift', 'issue_equipment', 'location_hotspots', 'map_places',
  'map_storms', 'order_crew', 'pause', 'pay_tithe', 'people_here', 'pledge', 'select_place', 'set_speed', 'speak', 'trade', 'travel', 'wait_for_event',
]

/** A seed whose quiet opening brings a storm before the first tribute (day 8 headless). */
const STORM_SEED = 1
/** Game seconds in a day (TimeSystem.ts's DAY_SECONDS). */
const DAY_SECONDS = 60
/** Canvas pixels a drawn patch may sit from the tool's position, for float rounding. */
const PIXEL_TOLERANCE = 0.001

/** Long enough for the real-time trip from Port Lumen to The Morrow. */
const TRIP_TIMEOUT_MS = 30000

test.use({ channel: 'chrome', launchOptions: { args: ['--enable-features=WebMCP'] } })

/** Names getTools() lists, polled until all expected ones are there or the wait ends. */
async function listedTools(page: Page): Promise<string[]> {
  let names: string[] = []
  await expect.poll(async () => {
    names = await page.evaluate(async () => {
      const registry = (document as unknown as { modelContext?: { getTools(): Promise<{ name: string }[]> } }).modelContext
      return registry ? (await registry.getTools()).map(t => t.name) : []
    })
    return TOOLS.every(n => names.includes(n))
  }).toBe(true).catch(() => {})
  return names
}

/** Calls one tool through executeTool and parses its JSON answer. */
async function callTool(page: Page, name: string): Promise<Record<string, unknown>> {
  return page.evaluate(async toolName => {
    type Registry = {
      getTools(): Promise<{ name: string }[]>
      executeTool(tool: unknown, input: unknown): Promise<string>
    }
    const registry = (document as unknown as { modelContext: Registry }).modelContext
    const tool = (await registry.getTools()).find(t => t.name === toolName)
    return JSON.parse(await registry.executeTool(tool, {}))
  }, name)
}

test('the 2D page lists every WebMCP tool and each read tool call answers its shape', async ({ page }) => {
  test.setTimeout(TRIP_TIMEOUT_MS * 2)
  await page.goto(`/?view=2d&${FAST_CLOCK_QUERY}`)
  await enterGameFromTitle(page)
  await page.waitForFunction(() => window.__DUNE__?.mode === 'conversation')

  const listed = await listedTools(page)
  const notProved = TOOLS.filter(n => !listed.includes(n))
  expect(notProved, `not proved (not listed by getTools): ${notProved.join(', ')}`).toEqual([])

  const described = await callTool(page, 'describe')
  expect(described.mode).toBe('conversation')
  expect([...(described.tools as string[])].sort()).toEqual(TOOLS)

  const talk = await callTool(page, 'conversation_options')
  expect(talk.available).toBe(true)
  expect((talk.options as unknown[]).length).toBeGreaterThan(0)

  await completeOpeningBriefing(page)
  await page.waitForFunction(() => window.__DUNE__?.mode === 'strategic')
  const places = await callTool(page, 'map_places')
  const here = (places.places as { id: string; here: boolean }[]).filter(p => p.here)
  expect(here.map(p => p.id)).toEqual(['port_lumen'])
  expect((await callTool(page, 'location_hotspots')).available).toBe(false)

  await chooseReply(page, /The Morrow/)
  // The 2D debug handle has no setTime, so the trip runs on the fast test clock.
  await page.waitForFunction(() => window.__DUNE__?.mode === 'location', undefined, { timeout: TRIP_TIMEOUT_MS })
  const spots = await callTool(page, 'location_hotspots')
  expect(spots.available).toBe(true)
  expect((spots.location as { id: string }).id).toBe('morrow')
  expect(Array.isArray(spots.hotspots)).toBe(true)
  const people = await callTool(page, 'people_here')
  expect((people.location as { id: string }).id).toBe('morrow')
  expect(Array.isArray(people.people)).toBe(true)
})

interface StormRef { id: string; x: number; y: number }

/** Runs the paused clock to the start of `day` through the engine's own advance path. */
async function stormsOnDay(page: Page, day: number): Promise<StormRef[]> {
  await page.evaluate(seconds => window.__DUNE__?.advanceTo?.(seconds), day * DAY_SECONDS)
  return (await callTool(page, 'map_storms')).storms as StormRef[]
}

test('map_storms reports each storm at the spot the map draws its patch', async ({ page }) => {
  await page.goto(`/?view=2d&debug=1&seed=${STORM_SEED}`)
  await enterGameFromTitle(page)
  await completeOpeningBriefing(page)
  await page.waitForFunction(() => window.__DUNE__?.mode === 'strategic')
  expect(await listedTools(page)).toContain('map_storms')
  await page.evaluate(() => window.__DUNE__?.pauseForParity?.())

  let storms: StormRef[] = []
  let day = 0
  while (storms.length === 0 && day < FIRST_DEADLINE_DAY - 2) storms = await stormsOnDay(page, ++day)
  expect(storms.length, 'no storm before the first tribute').toBeGreaterThan(0)
  // One more day carries the new storm off the west edge, still before the tribute day.
  storms = await stormsOnDay(page, day + 1)
  expect(storms.length).toBeGreaterThan(0)

  // The patches are the ones the last frame drew, so poll until a frame has drawn this day.
  await expect.poll(async () => {
    const seen = await page.evaluate(() => {
      const canvas = document.querySelector('#scene-container canvas') as HTMLCanvasElement
      return { drawn: (window.__DUNE__?.inspect?.() ?? []) as StormRef[], width: canvas.width, height: canvas.height }
    })
    return storms.filter(storm => {
      const at = positionToCanvas(storm, seen.width, seen.height)
      const patch = seen.drawn.find(item => item.id === storm.id)
      return !patch || Math.abs(patch.x - at.x) > PIXEL_TOLERANCE || Math.abs(patch.y - at.y) > PIXEL_TOLERANCE
    }).map(storm => storm.id)
  }, { message: 'storms not drawn where map_storms says' }).toEqual([])
})
