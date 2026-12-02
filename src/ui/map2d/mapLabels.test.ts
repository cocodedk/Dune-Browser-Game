import { describe, it, expect } from 'vitest'
import { mapLabel } from './mapLabels'

const NAME = 'Port Lumen'

describe('mapLabel', () => {
  it('hides the name of an undiscovered place', () => {
    expect(mapLabel({ name: NAME, discovered: false })).toBeNull()
  })

  it('shows the name of a discovered place', () => {
    expect(mapLabel({ name: NAME, discovered: true })).toBe(NAME)
  })
})
