// e2e/waits.ts
// Saltglass S169: waits on game state instead of fixed sleeps. Every wait
// here reads the debug handle (`?debug=1`) or the save row itself.

import type { Page } from '@playwright/test'
import { SAVE_DB_NAME, SAVE_STORE_NAME, SAVE_KEY } from '../src/game-engine/saveStore'

/** The page's own clock, to mark a moment a later save must come after. */
export function pageNow(page: Page): Promise<number> {
  return page.evaluate(() => Date.now())
}

/** Wait until the frame loop has run `count` more frames. */
export async function waitFrames(page: Page, count: number): Promise<void> {
  const start = await page.evaluate(() => window.__DUNE__?.frame ?? 0)
  await page.waitForFunction(target => (window.__DUNE__?.frame ?? 0) >= target, start + count)
}

/**
 * Move the game clock on by `seconds` and wait for the next frame. setTime
 * is a raw write made between frames, and each frame runs the engine tick
 * before it bumps the handle's frame count (runtime/frameLoop.ts), so the
 * jump has been ticked once that count moves. Waiting on the count, not on
 * worldTime reaching the target, also returns when the tick pulls the clock
 * back (a tithe deadline or an ending pins it) or skips it (paused).
 */
export async function jumpClock(page: Page, seconds: number): Promise<void> {
  const frame = await page.evaluate(s => {
    const debug = window.__DUNE__
    debug?.setTime?.((debug?.worldTime ?? 0) + s)
    return debug?.frame ?? 0
  }, seconds)
  await page.waitForFunction(f => (window.__DUNE__?.frame ?? 0) > f, frame)
}

/**
 * Reload, then press the title's Continue: the production save and load
 * path. First waits for the save row to exist and, when `savedSince` is
 * given (a pageNow reading taken before the action that saves), to be that
 * save rather than an older one: the autosave's IndexedDB write is
 * fire-and-forget, and under full-suite load a 500 ms guess lost the race.
 * After Continue it waits for the loaded campaign's first frame.
 */
export async function reloadAndContinue(page: Page, savedSince = 0): Promise<void> {
  await page.waitForFunction(({ dbName, storeName, key, since }) => new Promise<boolean>(resolve => {
    const req = indexedDB.open(dbName)
    req.onsuccess = () => {
      const db = req.result
      try {
        const get = db.transaction(storeName, 'readonly')
          .objectStore(storeName).get(key)
        get.onsuccess = () => { db.close(); resolve((get.result?.savedAt ?? -1) >= since) }
        get.onerror = () => { db.close(); resolve(false) }
      } catch { db.close(); resolve(false) }
    }
    req.onerror = () => resolve(false)
  }), { dbName: SAVE_DB_NAME, storeName: SAVE_STORE_NAME, key: SAVE_KEY, since: savedSince })
  await page.reload()
  await page.getByRole('button', { name: /^Continue/ }).click()
  await page.locator('#scene-container canvas').waitFor({ state: 'attached' })
  await page.waitForFunction(() => (window.__DUNE__?.frame ?? 0) > 0)
}
