// src/ui/map2d/modeState.ts
// The 2D host's scene mode: the current id plus the one-deep history the
// SceneModes reducer needs when a conversation ends. The same bookkeeping
// ModeManager does for the 3D host, without three.js. Pure.

import { nextMode } from '../../game-render/core/SceneModes'
import type { EngineSignal } from '../../game-render/core/SceneModes'
import type { SceneModeId } from '../../types'

export interface ModeState2D {
  current: SceneModeId
  previous: SceneModeId
}

/** Where the 2D host starts, as the 3D host does: the strategic map. */
export const INITIAL_MODE_2D: ModeState2D = { current: 'strategic', previous: 'strategic' }

/** The state after `signal`; the same object when the mode does not change. */
export function stepMode(state: ModeState2D, signal: EngineSignal): ModeState2D {
  const next = nextMode(state.current, signal, state.previous)
  if (next === state.current) return state
  return { current: next, previous: state.current }
}
