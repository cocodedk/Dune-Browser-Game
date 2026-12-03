// src/ui/map2d/input2d.ts
// Escape and the visible Skip control for the 2D host. Escape skips a
// flight once the three-second gate (runtime/travelSkipGate.ts) has passed,
// and backs out of a location: one press, one step (ui/sceneInput.ts can do
// both on one press). FlightSkipButton's 'player:skip_travel' goes through
// the same gate. Skipping is view-only, as in 3D: the engine still lands the
// trip. The current mode and the flight's start time come from 'scene:mode'.
// While the tribute decision is open, Escape does nothing: the modal stays
// in front, so leaving the scene behind it only lost the player's place.

import { EventBus } from '../../EventBus'
import { canSkipFlight } from '../../runtime/travelSkipGate'
import type { EngineSignal } from '../../game-render/core/SceneModes'
import type { SceneModeId } from '../../types'
import { INITIAL_MODE_2D } from './modeState'
import { useGameStore } from '../store'

/** True while the tribute decision (SettlementModal) is waiting for the player. */
function settlementOpen(): boolean {
  return useGameStore.getState().world.pendingSettlement !== null
}

/** The key that skips a flight or leaves a location. */
export const SKIP_KEY = 'Escape'

/** What a skip request does in `mode`, a flight `flightElapsedMs` real ms old; null for nothing. */
export function skipSignal(mode: SceneModeId, flightElapsedMs: number): EngineSignal | null {
  if (mode === 'flight') return canSkipFlight(flightElapsedMs) ? { kind: 'travel_complete' } : null
  if (mode === 'location') return { kind: 'ascend' }
  return null
}

/** What pressing `key` does; only Escape does anything. */
export function keySignal(key: string, mode: SceneModeId, flightElapsedMs: number): EngineSignal | null {
  return key === SKIP_KEY ? skipSignal(mode, flightElapsedMs) : null
}

/** Where keydown listeners go: the window in the app, a stub in tests. */
export interface KeyTarget {
  addEventListener(type: 'keydown', listener: (event: { key: string }) => void): void
  removeEventListener(type: 'keydown', listener: (event: { key: string }) => void): void
}

/**
 * Listens for Escape and the Skip button; `apply` gets each signal. Escape is
 * ignored while `blocked` says a modal is open. Returns the detach call.
 */
export function attachInput2D(
  apply: (signal: EngineSignal) => void,
  target: KeyTarget = window,
  now: () => number = () => performance.now(),
  blocked: () => boolean = settlementOpen,
): () => void {
  let mode: SceneModeId = INITIAL_MODE_2D.current
  let flightStartedAtMs = 0

  function request(signal: EngineSignal | null): void {
    if (signal) apply(signal)
  }
  function onMode(payload: { mode: SceneModeId }): void {
    if (payload.mode === 'flight' && mode !== 'flight') flightStartedAtMs = now()
    mode = payload.mode
  }
  function onKeyDown(event: { key: string }): void {
    if (blocked()) return
    request(keySignal(event.key, mode, now() - flightStartedAtMs))
  }
  function onSkip(): void {
    // The button only skips flights; it never leaves a location.
    if (mode === 'flight') request(skipSignal(mode, now() - flightStartedAtMs))
  }

  EventBus.on('scene:mode', onMode)
  EventBus.on('player:skip_travel', onSkip)
  target.addEventListener('keydown', onKeyDown)
  return () => {
    EventBus.off('scene:mode', onMode)
    EventBus.off('player:skip_travel', onSkip)
    target.removeEventListener('keydown', onKeyDown)
  }
}
