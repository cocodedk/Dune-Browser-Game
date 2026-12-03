import { test, expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import { chooseReply, completeOpeningBriefing, enterGameFromTitle } from './helpers'

// Saltglass S10: the 2D game page declares its WebMCP read tools. Playwright's
// bundled Chromium has no WebMCP, so this spec runs the installed Chrome with
// the WebMCP feature switched on. Every call goes through the registry
// (getTools / executeTool); a tool the registry does not list is not proved.

const TOOLS = [
  'choose_option', 'conversation_options', 'depart', 'describe', 'location_hotspots', 'map_places',
  'order_crew', 'pause', 'pay_tithe', 'people_here', 'pledge', 'select_place', 'set_speed', 'speak', 'travel',
]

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
  await page.goto('/?view=2d&debug=1')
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
  // The 2D debug handle has no setTime, so the trip runs in real time.
  await page.waitForFunction(() => window.__DUNE__?.mode === 'location', undefined, { timeout: TRIP_TIMEOUT_MS })
  const spots = await callTool(page, 'location_hotspots')
  expect(spots.available).toBe(true)
  expect((spots.location as { id: string }).id).toBe('morrow')
  expect(Array.isArray(spots.hotspots)).toBe(true)
  const people = await callTool(page, 'people_here')
  expect((people.location as { id: string }).id).toBe('morrow')
  expect(Array.isArray(people.people)).toBe(true)
})
