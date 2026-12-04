// src/runtime/frameLoop.test.ts
// The frame order, and the arrival it protects: a trip a click starts and the
// next tick lands must still reach the place scene.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

vi.mock('./GameDriver', () => ({ tick: vi.fn() }))

import { tick } from './GameDriver'
import { startFrameLoop } from './frameLoop'
import { INITIAL_MODE_STATE, modeSignals, readModeState } from './modeSignals'
import { INITIAL_MODE_2D, stepMode } from '../ui/map2d/modeState'

const FRAME_MS = 16

let frames: ((now: number) => void)[] = []
let clock = 0

/** Runs the next queued animation frame. */
function runFrame(): void {
  const next = frames.shift()
  clock += FRAME_MS
  next?.(clock)
}

beforeEach(() => {
  frames = []
  clock = 0
  vi.mocked(tick).mockReset()
  vi.stubGlobal('requestAnimationFrame', (cb: (now: number) => void) => frames.push(cb))
  vi.stubGlobal('cancelAnimationFrame', () => { frames = [] })
})

afterEach(() => { vi.unstubAllGlobals() })

describe('startFrameLoop', () => {
  it('runs beforeTick, then the tick, then onFrame, on every frame', () => {
    const order: string[] = []
    vi.mocked(tick).mockImplementation(() => { order.push('tick'); return false })
    const loop = startFrameLoop(() => order.push('frame'), () => order.push('before'))
    runFrame()
    runFrame()
    loop.stop()
    expect(order).toEqual(['before', 'tick', 'frame', 'before', 'tick', 'frame'])
  })

  it('enters the place when a click starts a trip and the next tick lands it', () => {
    const world = { player: { state: 'idle' }, dialogue: null }
    // The engine lands the trip in the tick, as checkTravelArrival does.
    vi.mocked(tick).mockImplementation(() => {
      if (world.player.state === 'traveling') world.player.state = 'idle'
      return false
    })
    let seen = INITIAL_MODE_STATE
    let mode = INITIAL_MODE_2D
    const observe = (): void => {
      const next = readModeState(world)
      for (const signal of modeSignals(seen, next)) mode = stepMode(mode, signal)
      seen = next
    }
    const loop = startFrameLoop(observe, observe)
    runFrame()
    world.player.state = 'traveling' // the click, between two frames
    runFrame()
    loop.stop()
    expect(mode.current).toBe('location')
  })
})
