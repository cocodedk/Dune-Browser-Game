import { describe, it, expect } from 'vitest'
import { INITIAL_MODE_2D, stepMode } from './modeState'

describe('stepMode', () => {
  it('enters flight on travel start and leaves it on arrival', () => {
    const flying = stepMode(INITIAL_MODE_2D, { kind: 'travel_start' })
    expect(flying.current).toBe('flight')
    expect(stepMode(flying, { kind: 'travel_complete' }).current).not.toBe('flight')
  })

  it('returns to the mode before a conversation when it ends', () => {
    const surface = { current: 'surface' as const, previous: 'strategic' as const }
    const talking = stepMode(surface, { kind: 'dialogue_start' })
    expect(talking).toEqual({ current: 'conversation', previous: 'surface' })
    expect(stepMode(talking, { kind: 'dialogue_end' }).current).toBe('surface')
  })

  it('keeps the same object when the signal changes nothing', () => {
    expect(stepMode(INITIAL_MODE_2D, { kind: 'dialogue_end' })).toBe(INITIAL_MODE_2D)
  })
})
