// src/runtime/modeSignals.ts
// Turns flips in world state into the travel and dialogue signals that drive
// the scene modes. Read from world state, not a local timer, so the view can
// never disagree with the engine. Pure: the caller keeps the previous state.

export type ModeSignal =
  | { kind: 'travel_start' }
  | { kind: 'travel_complete' }
  | { kind: 'dialogue_start' }
  | { kind: 'dialogue_end' }

/** The two facts the signals depend on, copied out of the mutable world. */
export interface ModeState {
  traveling: boolean
  inDialogue: boolean
}

/** The state before the first frame: not traveling, no dialogue. */
export const INITIAL_MODE_STATE: ModeState = { traveling: false, inDialogue: false }

/** The slice of the world this module reads. */
export interface ModeWorld {
  player: { state: string }
  dialogue: unknown
}

export function readModeState(world: ModeWorld): ModeState {
  return { traveling: world.player.state === 'traveling', inDialogue: world.dialogue !== null }
}

/**
 * Signals for every flip between `prev` and `next`; empty if nothing changed.
 * A closing dialogue goes before the travel flip, so a trip that starts as a
 * dialogue closes still enters flight (travel_start is ignored mid-conversation).
 * An opening dialogue goes after it, so arrival reaches the place first.
 */
export function modeSignals(prev: ModeState, next: ModeState): ModeSignal[] {
  const signals: ModeSignal[] = []
  const dialogueFlipped = next.inDialogue !== prev.inDialogue
  if (dialogueFlipped && !next.inDialogue) signals.push({ kind: 'dialogue_end' })
  if (next.traveling !== prev.traveling) {
    signals.push({ kind: next.traveling ? 'travel_start' : 'travel_complete' })
  }
  if (dialogueFlipped && next.inDialogue) signals.push({ kind: 'dialogue_start' })
  return signals
}
