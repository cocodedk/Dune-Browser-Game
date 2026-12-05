import { test, expect } from '@playwright/test'
import { enterGameFromTitle } from '../helpers'
import { ACT1_TEST_SPEED, fastClockQuery } from '../testSpeed'
import { act, callTool, listTools } from './playThroughTools'
import { BRIEFING_REPLIES, FAST_SPEED, conversation, decision, describe, reply, shot, travelTo } from './playSteps'

// Saltglass S115, S119: the opening played through the page's WebMCP tools
// only — briefing, the trip to the first clan (The Tern's Keel, by way of
// The Morrow), Harrow's conversation and his first trust, the pledge, the
// first harvest order and the first tribute paid. Playwright opens the
// page, takes one screenshot per step and clicks the title screen, which
// declares no tools (they register with the 2D game page). Playwright's
// bundled Chromium has no WebMCP, so this runs the installed Chrome.

const TOOLS = [
  'choose_option', 'conversation_options', 'depart', 'describe', 'gift', 'issue_equipment', 'location_hotspots', 'map_places',
  'map_storms', 'order_crew', 'pause', 'pay_tithe', 'people_here', 'pledge', 'select_place', 'set_speed', 'speak', 'trade', 'travel', 'wait_for_event',
]

const WAYPOINT_ID = 'morrow'
const FIRST_CLAN_ID = 'terns_keel'
const CLAN_LEADER = 'Harrow'
/**
 * A ceiling: day 12 at speed 5 was about 144 real seconds before the fast test clock.
 * The slower act-1 multiplier keeps the first harvest ahead of the day-12 tithe
 * (at 40x x speed 5 the order could land after it; S164 review).
 */
const TITHE_TIMEOUT_MS = 180000
/** The tithe wait plus both hops of the trip, the title and the briefing. */
const PLAY_TIMEOUT_MS = 300000

interface People { people: { id: string; name: string }[] }

test.use({ channel: 'chrome', launchOptions: { args: ['--enable-features=WebMCP'] } })

test('the opening loop plays through WebMCP tools alone', async ({ page }, info) => {
  test.setTimeout(PLAY_TIMEOUT_MS)
  await page.goto(`/?view=2d&${fastClockQuery(ACT1_TEST_SPEED)}`)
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
