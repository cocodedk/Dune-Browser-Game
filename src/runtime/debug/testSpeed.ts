// src/runtime/debug/testSpeed.ts
// Saltglass S164: a test-only clock multiplier. With `?debug=1&testSpeed=40`
// the game clock runs 40 times faster than the chosen speed, so browser tests
// that wait for game days finish sooner. Debug mode only: a player's page
// never reads it, and the status bar still shows the chosen speed.
// Kept free of imports so e2e helpers can load the param name cheaply.

/** The URL param that sets the test clock multiplier. */
export const TEST_SPEED_PARAM = 'testSpeed'
/** The largest multiplier allowed; a larger value is clamped to it. */
export const TEST_SPEED_MAX = 60
/** No multiplier: the clock runs at the chosen speed. */
export const NORMAL_TEST_SPEED = 1

/** The multiplier a page with `search` asks for; 1 unless debug is on and the param is a number. */
export function testSpeedFrom(search: string, debugOn: boolean): number {
  if (!debugOn) return NORMAL_TEST_SPEED
  const raw = new URLSearchParams(search).get(TEST_SPEED_PARAM)
  if (raw === null) return NORMAL_TEST_SPEED
  const asked = Number(raw)
  if (!Number.isFinite(asked)) return NORMAL_TEST_SPEED
  return Math.min(Math.max(asked, NORMAL_TEST_SPEED), TEST_SPEED_MAX)
}
