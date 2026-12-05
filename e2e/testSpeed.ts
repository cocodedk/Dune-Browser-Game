// e2e/testSpeed.ts
// Saltglass S164: specs that wait for game days run the clock faster with
// the test-only multiplier (src/runtime/debug/testSpeed.ts). Specs that
// check real-time UI behaviour (speed buttons, Wait, toasts clearing) keep 1x.

import { TEST_SPEED_PARAM } from '../src/runtime/debug/testSpeed'

/** How many times faster than the chosen speed the clock runs in these specs. */
export const E2E_TEST_SPEED = 40
/**
 * The act-1 play spec is balanced on how little game time passes between its
 * tool calls; at 40x the third clan is reached short of the trust a pledge needs.
 */
export const ACT1_TEST_SPEED = 8

/** Query params that turn the fast clock on (it needs debug mode). */
export const fastClockQuery = (speed: number = E2E_TEST_SPEED): string => `debug=1&${TEST_SPEED_PARAM}=${speed}`
/** The usual fast clock. */
export const FAST_CLOCK_QUERY = fastClockQuery()
