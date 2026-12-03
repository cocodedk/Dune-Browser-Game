// src/ui/viewHintCopy.ts
// The hint line's wording per scene mode, for both views. Pure, so the
// choice is unit-tested without a DOM. The 2D view has no drag or scroll:
// clicks and Esc are its only controls, so its hints name only those.

import type { SceneModeId } from '../types'

const HINTS_3D: Record<SceneModeId, string> = {
  strategic: 'Click a place to travel there · drag to turn the globe · scroll to zoom in',
  surface: 'Click a place to travel there · shift-drag to pan · scroll out to leave',
  location: 'Click Speak to talk · Depart, scroll out or Esc to leave',
  flight: 'Press Esc to skip ahead',
  conversation: 'Choose a reply, or press Esc to step away',
}

const MAP_HINT_2D = 'Click a place to travel there'

const HINTS_2D: Record<SceneModeId, string> = {
  ...HINTS_3D,
  strategic: MAP_HINT_2D,
  surface: MAP_HINT_2D,
  location: 'Click Speak to talk · click Depart or press Esc to leave',
}

/**
 * The 'conversation' hint's truthful variant during one of the opening's
 * mandatory beats (owed from W3c — DialogueSystem.ts's canCloseDialogue is
 * false throughout Duke Leto's briefing, Thufir's ledger, and Beat 4's trust
 * exchange): Escape cannot actually close the dialogue then, so offering it
 * is a lie the player would have to discover by testing it.
 */
const MANDATORY_CONVERSATION_HINT = 'Choose a reply'

/** The hint for `mode` in the 2D or 3D view; `closeable` is whether Esc can end the conversation. */
export function hintFor(mode: SceneModeId, is2D: boolean, closeable: boolean): string {
  if (mode === 'conversation' && !closeable) return MANDATORY_CONVERSATION_HINT
  const hints = is2D ? HINTS_2D : HINTS_3D
  return hints[mode] ?? hints.strategic
}
