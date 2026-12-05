// e2e/helpers.ts
// Shared Playwright helpers. Split out of game.spec.ts (chunk W3b): the
// title screen now sits in front of every scenario in this suite, and
// folding the click sequence into each test file directly would have
// pushed both over the 200-line cap.

import type { Page, Response } from '@playwright/test'
import { jumpClock } from './waits'

/** The opening briefing's first reply (completeOpeningBriefing's first step). */
export const FIRST_BRIEFING_REPLY = /understand the numbers first/i
/** Game seconds per clock nudge while waiting for an arrival. */
const ARRIVAL_STEP_S = 5
/** Nudges before giving up on the per-frame arrival check. */
const ARRIVAL_TRIES = 12

/**
 * Click through the title screen's New Campaign path, assuming the page is
 * already on a loaded '/' (or '/?debug=1').
 *
 * Ready means the canvas is attached and the opening briefing, which every
 * fresh campaign auto-opens, shows its first reply: by then the title's async
 * step (newGame's deleteSave round-trip) and the lazily-loaded renderer chunk
 * (Map2DContainer) have both landed. It replaced a flat 2 s sleep.
 */
export async function enterGameFromTitle(
  page: Page,
  difficulty: 'Easy' | 'Normal' | 'Hard' = 'Normal',
): Promise<void> {
  await page.getByRole('button', { name: 'New Campaign' }).click()
  await page.getByRole('button', { name: difficulty, exact: true }).click()
  await page.getByRole('button', { name: 'Start Campaign' }).click()
  await page.getByRole('button', { name: 'Skip', exact: true }).click() // S94's opening
  await page.locator('#scene-container canvas').waitFor({ state: 'attached' })
  await page.getByRole('button', { name: FIRST_BRIEFING_REPLY }).waitFor({ state: 'visible' })
}

/**
 * Navigate to '/' and enter a fresh Normal campaign — the common case for
 * every test that only needs the in-game UI up and does not care about the
 * raw navigation Response.
 */
export async function enterGame(
  page: Page,
  difficulty: 'Easy' | 'Normal' | 'Hard' = 'Normal',
): Promise<Response | null> {
  const response = await page.goto('/')
  await enterGameFromTitle(page, difficulty)
  return response
}

/**
 * Clicks through both opening beats (Duke Leto's briefing, then Thufir's
 * ledger — data/dialogue/opening-briefing.ts, opening-ledger.ts) via their
 * own reply buttons, the same production click path a real player takes.
 * Assumes the briefing is already open, which every fresh campaign now is
 * (runtime/openingBriefing.ts's auto-open, chunk W3c). Regex name matches
 * rather than exact strings, so this stays correct regardless of the exact
 * punctuation/apostrophe characters authored in the copy.
 */
/**
 * Click one dialogue reply by its accessible name — via dispatchEvent, not
 * click(): a beat's final reply synchronously unmounts its own button (the
 * dialogue-event bus re-renders the panel inside the click dispatch), and
 * Playwright's post-click hit-target verification then retries against a
 * locator that can never match again — a permanent hang. Measured: the game
 * state HAD advanced while click() reported a 30s timeout.
 */
export async function chooseReply(page: Page, name: RegExp): Promise<void> {
  const btn = page.getByRole('button', { name })
  await btn.waitFor({ state: 'visible' })
  await btn.dispatchEvent('click')
}

/**
 * Click a button by its exact trimmed text (or a prefix when `exact` is
 * false) via an in-page evaluate — the same DOM handler path a human click
 * takes, executed inside the page. Used for buttons living in panels that
 * re-render on the 100ms world tick, where Playwright's locator-based
 * clicking (even dispatchEvent) intermittently loses the race against
 * production-build re-renders. Verified live: the handlers behave
 * identically under this mechanism, and the UI (e.g. the pledge confirm
 * modal) is stable for 30s+ under real clicks — the flake is the test
 * mechanism, not the app.
 *
 * `nth` (chunk W3e) picks among several matches in document order — needed
 * once two CrewCards render identical field-button labels (e.g. two crews
 * both showing a "Tern's Keel Pan"-shaped recommendation), where the default
 * first match would always hit crew 1's card.
 */
export async function clickButton(page: Page, text: string, exact = true, nth = 0): Promise<void> {
  await page.waitForFunction(
    ({ t, ex, n }) => [...document.querySelectorAll('button')]
      .filter(b => ex ? b.textContent?.trim() === t : b.textContent?.includes(t)).length > n,
    { t: text, ex: exact, n: nth },
  )
  await page.evaluate(({ t, ex, n }) => {
    const matches = [...document.querySelectorAll('button')]
      .filter(x => ex ? x.textContent?.trim() === t : x.textContent?.includes(t))
    ;(matches[n] as HTMLButtonElement).click()
  }, { t: text, ex: exact, n: nth })
}

/**
 * Walks Beats 3-5 for real through production UI: travel Port Lumen -> The Morrow
 * -> Red Wall, Beat 4's auto-opened trust dialogue (transaction branch),
 * pledge confirm, and the first crew's harvest order — the common prefix
 * opening2.spec.ts and opening3.spec.ts (chunk W3e) both need, extracted
 * here rather than duplicated so a change to that flow only needs updating
 * once. Assumes Beats 1-2 are already complete (completeOpeningBriefing)
 * and the page was entered with `?debug=1`.
 */
export async function reachFirstCrew(page: Page): Promise<void> {
  await chooseReply(page, /The Morrow/)
  await advanceUntilArrived(page, 'morrow')

  const redWallAtHagg = page.getByRole('button', { name: /^The Tern's Keel/ })
  await redWallAtHagg.dispatchEvent('click')
  await advanceUntilArrived(page, 'terns_keel')

  await chooseReply(page, /fair exchange/i) // the transaction branch
  await chooseReply(page, /Agreed/i)

  await clickButton(page, 'Pledge the clan', false) // opens the confirm step
  await clickButton(page, 'Pledge')

  await clickButton(page, "Tern's Keel Pan", false) // the recommended field
  await clickButton(page, 'Issue order')
}

/**
 * Advance the engine clock via the debug handle until the player arrives at
 * `targetId` — the "setTime for time advancement" labeled pattern (docs/
 * PRD/game-completion/progress.md Round 9's browser-trace note). Requires
 * the page to have been entered via '/?debug=1' (window.__DUNE__ only
 * attaches then). ARRIVAL_STEP_S nudges add up past every opening-era
 * hop's duration (travel/rules.ts's MIN_DURATION is 4); the loop stops at
 * the first frame that sees the arrival, normally well short of a day
 * boundary (TimeSystem.DAY_SECONDS is 60).
 */
export async function advanceUntilArrived(page: Page, targetId: string): Promise<void> {
  // Re-issue the time jump in small slices instead of one +15 shot: if the
  // first setTime lands before the travel command's own frame has started
  // the journey (measured as a ~2/9 flake at this exact step), a single
  // jump is consumed with the player still idle at the origin and the
  // arrival never comes. Slicing keeps nudging the clock until the arrival
  // check has actually fired. Each nudge waits for the frame that sees it.
  for (let i = 0; i < ARRIVAL_TRIES; i++) {
    const arrived = await page.evaluate(
      id => window.__DUNE__?.player?.().location === id,
      targetId,
    )
    if (arrived) return
    await jumpClock(page, ARRIVAL_STEP_S)
  }
  await page.waitForFunction(
    id => window.__DUNE__?.player?.().location === id,
    targetId,
    { timeout: 5000 },
  )
}

export async function completeOpeningBriefing(page: Page): Promise<void> {
  const replies = [
    FIRST_BRIEFING_REPLY,
    /hear him out/i,
    /show me the rest/i,
    /what it becomes/i,
    /we are short/i,
    /closes it/i,
    /go earn one/i,
  ]
  for (const name of replies) {
    await chooseReply(page, name)
  }
  await page
    .getByRole('button', { name: /go earn one/i })
    .waitFor({ state: 'detached' })
}
