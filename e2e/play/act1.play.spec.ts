import { test, expect } from '@playwright/test'
import { enterGameFromTitle } from '../helpers'
import { ACT1_TEST_SPEED, fastClockQuery } from '../testSpeed'
import { listTools } from './playThroughTools'
import { playActOne } from './actOneSteps'

// Saltglass S148: a new campaign played to act 2 through the page's WebMCP
// tools only, at a fixed seed (the steps: actOneSteps.ts). Playwright opens
// the page, clicks the title screen (it declares no tools) and takes screenshots.

/** The seed this run is pinned to (store.ts reads ?seed= for a new campaign). */
const PLAY_SEED = 1
const PLAY_TIMEOUT_MS = 900000

test.use({ channel: 'chrome', launchOptions: { args: ['--enable-features=WebMCP'] } })

test('a new campaign reaches act 2 through WebMCP tools alone', async ({ page }, info) => {
  test.setTimeout(PLAY_TIMEOUT_MS)
  await page.goto(`/?view=2d&seed=${PLAY_SEED}&${fastClockQuery(ACT1_TEST_SPEED)}`)
  await enterGameFromTitle(page)
  const { notProved } = await listTools(page, ['gift', 'issue_equipment', 'order_crew', 'trade', 'wait_for_event'])
  expect(notProved, `not proved (not listed by getTools): ${notProved.join(', ')}`).toEqual([])
  await playActOne(page, info)
})
