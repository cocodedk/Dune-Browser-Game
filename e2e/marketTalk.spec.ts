import { test, expect } from '@playwright/test'
import { enterGameFromTitle } from './helpers'
import { act, listTools } from './play/playThroughTools'
import { BRIEFING_REPLIES, closeConversation, conversation, describe, reply, travelTo } from './play/playSteps'
import { INITIAL_VILLAGES } from '../src/data/villages'
import { marketTitle } from '../src/ui/marketCopy'

// Saltglass S161: at Ninefathom, "Let me look." in Pell Varga's stock talk
// opens the market and leaves the player in the place scene, not on the map.
// Driven through the page's WebMCP tools; Playwright opens the page.

const DEN_ID = 'ninefathom'
const LOCATION_MODE = 'location'
/** How long a conversation may take to open on arrival. */
const ARRIVAL_CONVERSATION_MS = 3000

test.use({ channel: 'chrome', launchOptions: { args: ['--enable-features=WebMCP'] } })

test('"Let me look." at Pell Varga opens the market at Ninefathom', async ({ page }, info) => {
  test.setTimeout(60000)
  await page.goto('/?view=2d')
  await enterGameFromTitle(page)
  expect((await listTools(page, ['speak', 'choose_option'])).notProved).toEqual([])
  await expect.poll(async () => (await describe(page)).mode).toBe('conversation')
  for (const wanted of BRIEFING_REPLIES) await reply(page, wanted)
  await travelTo(page, DEN_ID)
  // A conversation that opens on arrival is closed, so the talk below starts at Pell's root.
  await expect.poll(async () => (await conversation(page)).available, { timeout: ARRIVAL_CONVERSATION_MS })
    .toBe(true).catch(() => {})
  await closeConversation(page)

  // speak with no person is the Talk spot (locationScene.ts emits player:talk).
  await act(page, 'speak')
  await reply(page, /what do you have/i)
  await reply(page, /let me look/i)
  await expect.poll(async () => (await conversation(page)).available).toBe(false)

  const den = INITIAL_VILLAGES.find(v => v.id === DEN_ID)
  if (!den) throw new Error('den missing')
  await expect(page.getByText(marketTitle(den.name), { exact: true })).toBeVisible()
  expect((await describe(page)).mode).toBe(LOCATION_MODE)
  await page.screenshot({ path: info.outputPath('let-me-look.png') })
})
