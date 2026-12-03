import { describe, it, expect } from 'vitest'
import { INITIAL_MODE_STATE, modeSignals, readModeState } from './modeSignals'
import type { ModeState } from './modeSignals'
import { INITIAL_MODE_2D, stepMode } from '../ui/map2d/modeState'
import type { ModeState2D } from '../ui/map2d/modeState'

const idle = INITIAL_MODE_STATE
const traveling = { traveling: true, inDialogue: false }
const talking = { traveling: false, inDialogue: true }

describe('modeSignals', () => {
  it('returns travel_start when travel begins', () => {
    expect(modeSignals(idle, traveling)).toEqual([{ kind: 'travel_start' }])
  })

  it('returns travel_complete when travel ends', () => {
    expect(modeSignals(traveling, idle)).toEqual([{ kind: 'travel_complete' }])
  })

  it('returns dialogue_start when a dialogue opens', () => {
    expect(modeSignals(idle, talking)).toEqual([{ kind: 'dialogue_start' }])
  })

  it('returns dialogue_end when a dialogue closes', () => {
    expect(modeSignals(talking, idle)).toEqual([{ kind: 'dialogue_end' }])
  })

  it('returns nothing when state is unchanged', () => {
    expect(modeSignals(idle, idle)).toEqual([])
    expect(modeSignals(traveling, { ...traveling })).toEqual([])
    expect(modeSignals(talking, { ...talking })).toEqual([])
  })

  it('returns a closing dialogue before a starting trip in one frame', () => {
    expect(modeSignals(talking, traveling)).toEqual([
      { kind: 'dialogue_end' },
      { kind: 'travel_start' },
    ])
  })

  it('returns both flips in one frame, travel first', () => {
    expect(modeSignals(traveling, talking)).toEqual([
      { kind: 'travel_complete' },
      { kind: 'dialogue_start' },
    ])
  })
})

/** The 2D host's mode after each frame's flips are applied in order. */
function play(start: ModeState2D, frames: ModeState[]): ModeState2D {
  let mode = start
  let prev = frames[0]
  for (const next of frames.slice(1)) {
    for (const signal of modeSignals(prev, next)) mode = stepMode(mode, signal)
    prev = next
  }
  return mode
}

describe('modeSignals driving the 2D host', () => {
  it('opens the place scene when a trip starts as a dialogue closes', () => {
    const inConversation: ModeState2D = { current: 'conversation', previous: INITIAL_MODE_2D.current }
    expect(play(inConversation, [talking, traveling, idle]).current).toBe('location')
  })

  it('opens the conversation when arrival starts a dialogue in one frame', () => {
    const flying: ModeState2D = { current: 'flight', previous: INITIAL_MODE_2D.current }
    expect(play(flying, [traveling, talking]).current).toBe('conversation')
  })
})

describe('readModeState', () => {
  it('reads traveling and dialogue from the world', () => {
    expect(readModeState({ player: { state: 'traveling' }, dialogue: null })).toEqual(traveling)
    expect(readModeState({ player: { state: 'idle' }, dialogue: {} })).toEqual(talking)
  })
})
