// src/ui/viewHintCopy.ts
// The hint line's wording per scene mode. Pure, so the choice is
// unit-tested without a DOM. The map has no drag or scroll: clicks and Esc
// are its only controls, so the hints name only those.

import type { SceneModeId } from '../types'

const MAP_HINT = 'Click a place to travel there'

const HINTS: Record<SceneModeId, string> = {
  strategic: MAP_HINT,
  surface: MAP_HINT,
  location: 'Click Speak to talk · click Depart or press Esc to leave',
  flight: 'Press Esc to skip ahead',
  conversation: 'Choose a reply, or press Esc to step away',
}

/**
 * The 'conversation' hint's truthful variant during one of the opening's
 * mandatory beats (owed from W3c — DialogueSystem.ts's canCloseDialogue is
 * false throughout Duke Leto's briefing, Thufir's ledger, and Beat 4's trust
 * exchange): Escape cannot actually close the dialogue then, so offering it
 * is a lie the player would have to discover by testing it.
 */
const MANDATORY_CONVERSATION_HINT = 'Choose a reply'

/** The hint for `mode`; `closeable` is whether Esc can end the conversation. */
export function hintFor(mode: SceneModeId, closeable: boolean): string {
  if (mode === 'conversation' && !closeable) return MANDATORY_CONVERSATION_HINT
  return HINTS[mode] ?? HINTS.strategic
}
