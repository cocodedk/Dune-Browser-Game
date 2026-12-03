import { describe, it, expect } from 'vitest'
import { speakerCharacter } from './speakerCharacter'
import { INITIAL_CHARACTERS } from '../../data/characters'

describe('speakerCharacter', () => {
  it('matches Thufir by name at Arrakeen, not the Duke (first resident by location)', () => {
    // The regression this closes: Arrakeen lists aurel first in
    // INITIAL_CHARACTERS, so a location-only lookup always returns him,
    // even for Thufir's own conversation.
    const result = speakerCharacter(INITIAL_CHARACTERS, 'Castellan Brannock', 'port_lumen')
    expect(result?.id).toBe('brannock')
  })

  it('matches the Duke by name at the same location', () => {
    expect(speakerCharacter(INITIAL_CHARACTERS, 'Lord Aurel Orrin', 'port_lumen')?.id).toBe('aurel')
  })

  it('falls back to the first character at the location for a generic placeholder speaker', () => {
    expect(speakerCharacter(INITIAL_CHARACTERS, 'Village Elder', 'port_lumen')?.id).toBe('aurel')
  })

  it('returns undefined for an unknown speaker at a location with nobody at all', () => {
    expect(speakerCharacter(INITIAL_CHARACTERS, 'A Voice', 'nowhere')).toBeUndefined()
  })

  it('resolves Harrow correctly at Red Wall, where he is the only resident', () => {
    expect(speakerCharacter(INITIAL_CHARACTERS, 'Harrow', 'terns_keel')?.id).toBe('harrow')
  })
})
