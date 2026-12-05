// src/runtime/debug/DebugHandle.ts
// Attaches window.__DUNE__. The shape lives in debugHandleTypes.ts, split off
// so this file stays the half that decides when the handle exists.
//
// E2E must never assert on pixels: headless WebGL runs through SwiftShader and
// pixel comparison is both slow and flaky. Instead we expose the facts a test
// actually cares about — is it rendering, which mode, how many draw calls —
// and let assertions run against those.

import type { DebugExtras, DebugHandle } from './debugHandleTypes'
import { NORMAL_TEST_SPEED, testSpeedFrom } from './testSpeed'

export type { DebugExtras, DebugHandle, DrawnItem } from './debugHandleTypes'

declare global {
  interface Window {
    __DUNE__?: DebugHandle
  }
}

/**
 * Attach the handle. Enabled in dev, or in any build with `?debug=1`, so a
 * production bundle stays clean unless explicitly asked.
 */
export function shouldAttachDebug(): boolean {
  if (typeof window === 'undefined') return false
  if (import.meta.env?.DEV) return true
  return new URLSearchParams(window.location.search).has('debug')
}

/** The test clock multiplier this page asks for (testSpeed.ts); 1 outside debug mode. */
export function pageTestSpeed(): number {
  if (typeof window === 'undefined') return NORMAL_TEST_SPEED
  return testSpeedFrom(window.location.search, shouldAttachDebug())
}

export function attachDebugHandle(
  pick: (id: string) => void,
  extras: DebugExtras = {},
): DebugHandle | null {
  if (!shouldAttachDebug()) return null

  const handle: DebugHandle = {
    mode: 'strategic',
    frame: 0,
    worldTime: 0,
    pick,
    ...extras,
  }
  window.__DUNE__ = handle
  return handle
}

export function detachDebugHandle(): void {
  if (typeof window !== 'undefined') delete window.__DUNE__
}
