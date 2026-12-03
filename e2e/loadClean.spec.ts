import { test, expect } from '@playwright/test'
import type { Response } from '@playwright/test'
import { completeOpeningBriefing, enterGameFromTitle } from './helpers'
import { settleFrames } from './screens2dHelpers'

// Saltglass S128: a page load requests nothing the build does not ship — no
// 404 for a missing portrait, sound or atlas.

const NOT_FOUND = 404
const PAGE_TYPE = 'text/html'

/** A 404, or a file request that `vite preview` answered with the page itself
 * (its single-page fallback hides a missing file behind a 200). */
function isMissingFile(r: Response): boolean {
  if (r.status() === NOT_FOUND) return true
  return r.request().resourceType() !== 'document' && (r.headers()['content-type'] ?? '').startsWith(PAGE_TYPE)
}

test('loading the game and playing the briefing hits no 404', async ({ page }) => {
  const missing: string[] = []
  page.on('response', r => { if (isMissingFile(r)) missing.push(r.url()) })
  await page.goto('/?debug=1')
  await enterGameFromTitle(page)
  await completeOpeningBriefing(page)
  await settleFrames(page)
  expect(missing).toEqual([])
})
