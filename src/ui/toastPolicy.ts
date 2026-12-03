// src/ui/toastPolicy.ts
// How long a message stays on screen, and whether it appears there at all.
//
// PURE — takes a GameEventType, returns a duration. No React, no DOM, so the
// policy is unit-testable and the component stays a renderer.
//
// The problem this solves: every message in the game went to the event log at
// the bottom of the right-hand command column. Measured against how the game is
// actually played, that is the wrong place — a player watching Arrakis in the
// centre of the screen never looks there, so travel refusals ("out of range",
// "undiscovered") read as the game silently ignoring the click. The messages
// were being written and never delivered.

import type { GameEventType } from '../types'

/**
 * How long a message that needs no answer stays on screen. The owner
 * (2026-08): "anything that doesn't need a response should disappear after
 * ~2 seconds". No message asks for anything — choices live in the centred
 * boxes — so every message uses it (Saltglass S140).
 */
export const MESSAGE_CLEAR_MS = 2000

/**
 * Events that already own a piece of the screen, and so must not be duplicated
 * as a floating message.
 *
 * The dialogue pair is the whole reason this set exists: `dialogue_start` fires
 * at the same moment DialoguePanel opens a modal card carrying the same words.
 * Toasting it would put the speaker's name on screen twice, in two places, for
 * the same event.
 */
const OWNS_ITS_OWN_UI: ReadonlySet<GameEventType> = new Set([
  'dialogue_start',
  'dialogue_end',
])

/**
 * How long this event should sit in the centre of the screen.
 *
 * @returns milliseconds, or 0 when the event must not be shown as a toast.
 */
export function toastDurationMs(type: GameEventType): number {
  if (OWNS_ITS_OWN_UI.has(type)) return 0
  return MESSAGE_CLEAR_MS
}

/** Whether this event appears in the centre of the screen at all. */
export function isToasted(type: GameEventType): boolean {
  return toastDurationMs(type) > 0
}

/**
 * Most messages the player can act on arrive in bursts — a day boundary fires
 * several at once. Showing all of them stacks a wall of text over the map, so
 * the layer keeps only the newest few.
 */
export const MAX_VISIBLE = 3
