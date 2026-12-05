import { test, expect } from '@playwright/test'
import { enterGameFromTitle } from '../helpers'
import { fastClockQuery } from '../testSpeed'
import { act, listTools } from './playThroughTools'
import { BRIEFING_REPLIES, reply } from './playSteps'
import { playActTwo } from './actTwoSteps'

// Saltglass SA6+SA7: act 2 played to the end card through WebMCP tools only
// (the steps: actTwoSteps.ts). Act 2 starts from the debug setter startActTwo
// (src/runtime/debug/debugActTwo.ts: where the actTwo agent stands on day 29,
// normal, seed 1), so this takes under a minute where campaign.play.spec.ts
// plays act 1 first. Tithes are paid as far as the stock goes.

const PLAY_SEED = 1
const PLAY_SPEED = 1
const PLAY_TIMEOUT_MS = 600000

test.use({ channel: 'chrome', launchOptions: { args: ['--enable-features=WebMCP'] } })

test('act 2 is played to the end card by doing what the banner says', async ({ page }, info) => {
  test.setTimeout(PLAY_TIMEOUT_MS)
  await page.goto(`/?view=2d&seed=${PLAY_SEED}&${fastClockQuery()}`)
  await enterGameFromTitle(page)
  const { notProved } = await listTools(page, ['issue_equipment', 'order_crew', 'trade', 'wait_for_event'])
  expect(notProved, `not proved (not listed by getTools): ${notProved.join(', ')}`).toEqual([])
  for (const wanted of BRIEFING_REPLIES) await reply(page, wanted)
  await page.evaluate(() => window.__DUNE__?.startActTwo?.())
  await act(page, 'set_speed', { speed: PLAY_SPEED })
  await playActTwo(page, info, 'stock')
})
