import { describe, it, expect } from 'vitest'
import { INITIAL_MODE_STATE, modeSignals, readModeState } from './modeSignals'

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

  it('returns both flips in one frame, travel first', () => {
    expect(modeSignals(traveling, talking)).toEqual([
      { kind: 'travel_complete' },
      { kind: 'dialogue_start' },
    ])
  })
})

describe('readModeState', () => {
  it('reads traveling and dialogue from the world', () => {
    expect(readModeState({ player: { state: 'traveling' }, dialogue: null })).toEqual(traveling)
    expect(readModeState({ player: { state: 'idle' }, dialogue: {} })).toEqual(talking)
  })
})
