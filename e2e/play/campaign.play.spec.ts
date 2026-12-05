import { test, expect } from '@playwright/test'
import { enterGameFromTitle } from '../helpers'
import { ACT1_TEST_SPEED, fastClockQuery } from '../testSpeed'
import { act, listTools } from './playThroughTools'
import { FAST_SPEED } from './playSteps'
import { playActOne } from './actOneSteps'
import { playActTwo } from './actTwoSteps'

// Saltglass SPLAY: the headline. A new campaign on Normal, seed 1, played
// from the briefing to the end-of-act-2 card in one page through the page's
// WebMCP tools alone, with no debug state setter: act 1's steps
// (actOneSteps.ts), then act 2's (actTwoSteps.ts), every tithe paid in full.
// Act 1 is balanced at 1x on the ACT1_TEST_SPEED clock; act 2 then runs at
// FAST_SPEED on the same clock, which is the 40x pace its steps were written for.
// The game state is only read through __DUNE__ (difficulty, and at the end the run's ending), never set.

const PLAY_SEED = 1
const NORMAL = 'normal'
const ACT_TWO = 'act2'
const PLAY_TIMEOUT_MS = 1200000

test.use({ channel: 'chrome', launchOptions: { args: ['--enable-features=WebMCP'] } })

test('a new campaign on Normal reaches the end card through WebMCP tools alone', async ({ page }, info) => {
  test.setTimeout(PLAY_TIMEOUT_MS)
  await page.goto(`/?view=2d&seed=${PLAY_SEED}&${fastClockQuery(ACT1_TEST_SPEED)}`)
  await enterGameFromTitle(page, 'Normal')
  const { notProved } = await listTools(page, ['gift', 'issue_equipment', 'order_crew', 'trade', 'wait_for_event'])
  expect(notProved, `not proved (not listed by getTools): ${notProved.join(', ')}`).toEqual([])
  expect(await page.evaluate(() => window.__DUNE__?.player?.().difficulty)).toBe(NORMAL)

  await playActOne(page, info)
  await act(page, 'set_speed', { speed: FAST_SPEED })
  await playActTwo(page, info, 'full')

  // The end card closed a run that is still going: no ending, won or lost, was reached.
  const after = await page.evaluate(() => JSON.parse(window.__DUNE__?.parityViewJSON?.() ?? '{}'))
  expect({ ending: after.ending, act: after.act }).toEqual({ ending: null, act: ACT_TWO })
})
