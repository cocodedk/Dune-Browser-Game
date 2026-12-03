import { test, expect } from '@playwright/test'
import { advanceUntilArrived, chooseReply, clickButton, completeOpeningBriefing, enterGameFromTitle } from './helpers'
import { GIFT_SPOT, hotspotsFor, PLEDGE_SPOT } from '../src/scene/location/locationDefs'
import { hotspotToCanvas } from '../src/ui/scene2d/hotspotHit'
import { pledgeConfirmCopy } from '../src/ui/confirmCopy'
import { canvasBox, settleFrames } from './screens2dHelpers'

// Saltglass S133c: once the clan trusts the player, a Pledge spot shows in
// the scene beside Speak; it opens the same confirm as the side panel, and
// confirming it pledges the clan (its crew's first field shows up).

const CLAN_NAME = "The Tern's Keel"

test('the scene Pledge spot opens the pledge confirm and pledges the clan', async ({ page }, info) => {
  test.setTimeout(60000)
  await page.goto('/?debug=1')
  await enterGameFromTitle(page)
  await completeOpeningBriefing(page)
  await chooseReply(page, /The Morrow/)
  await advanceUntilArrived(page, 'morrow')
  await page.getByRole('button', { name: /^The Tern's Keel/ }).dispatchEvent('click')
  await advanceUntilArrived(page, 'terns_keel')
  await chooseReply(page, /fair exchange/i)
  await chooseReply(page, /Agreed/i)
  await page.waitForFunction(() => window.__DUNE__?.mode === 'location')
  await settleFrames(page)
  await page.screenshot({ path: info.outputPath('pledge-spot.png') })

  const box = await canvasBox(page)
  const spots = hotspotsFor('wreck', true, { pledge: true, gift: true })
  const pointOf = (id: string) => {
    const spot = spots.find(s => s.id === id)
    if (!spot) throw new Error(`no ${id} spot`)
    const p = hotspotToCanvas(spot, box.width, box.height)
    return { x: box.x + p.x, y: box.y + p.y }
  }
  // The pledge card sits dead centre; both spots must stay clear of it.
  for (const id of [PLEDGE_SPOT, GIFT_SPOT]) {
    expect(await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.tagName, pointOf(id)), id).toBe('CANVAS')
  }
  const at = pointOf(PLEDGE_SPOT)
  await page.mouse.click(at.x, at.y)

  // The side panel's button carries the same words, so look in the centre frame only.
  const title = page.locator('[data-center-frame]').getByText(pledgeConfirmCopy(CLAN_NAME).title, { exact: true })
  await expect(title).toBeVisible()
  await page.screenshot({ path: info.outputPath('pledge-confirm.png') })
  await clickButton(page, pledgeConfirmCopy(CLAN_NAME).confirmLabel)
  await expect(title).toHaveCount(0)
  // The pledge raised a crew: its card offers the recommended field.
  await expect(page.getByRole('button', { name: /Tern's Keel Pan/ }).first()).toBeVisible()
})
