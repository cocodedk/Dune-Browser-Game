// src/runtime/frameLoop.ts
// The requestAnimationFrame loop: measures each frame's delta, caps it, runs
// the engine tick, then hands the delta to the caller's per-frame callback.

import { tick } from './GameDriver'

/** Longest delta one frame may report, so a tab-switch stall is not one huge step. */
export const MAX_FRAME_DELTA_MS = 100

export interface FrameLoop {
  stop(): void
}

/**
 * Start the loop; `onFrame` runs after tick(deltaMs) on every frame until stop().
 * `beforeTick` runs just before the tick: it sees what commands changed
 * between frames, which a tick that finishes the change in the same frame
 * (a trip that lands) would otherwise hide from `onFrame`.
 */
export function startFrameLoop(onFrame: (deltaMs: number) => void, beforeTick: () => void): FrameLoop {
  let raf = 0
  let last = performance.now()

  function frame(now: number): void {
    const deltaMs = Math.min(now - last, MAX_FRAME_DELTA_MS)
    last = now
    beforeTick()
    tick(deltaMs)
    onFrame(deltaMs)
    raf = requestAnimationFrame(frame)
  }
  raf = requestAnimationFrame(frame)

  return { stop: () => cancelAnimationFrame(raf) }
}
