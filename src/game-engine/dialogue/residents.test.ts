// src/game-engine/dialogue/residents.test.ts

import { describe, it, expect } from 'vitest'
import { residentsAt } from './residents'
import type { Character } from './types'

const CHARACTERS: Character[] = [
  { id: 'isra', name: 'Isra', role: 'Scout', locationId: 'saint_ebba', recruited: false },
  { id: 'wenna', name: 'Old Wenna', role: 'Keeper', locationId: 'saint_ebba', recruited: false },
  { id: 'harrow', name: 'Harrow', role: 'Naib', locationId: 'terns_keel', recruited: false },
]

describe('residentsAt', () => {
  it('returns everyone at a location, in declaration order', () => {
    // Isra is declared before Sova for saint_ebba — the order this returns
    // them in is also the order VisitPolicy's "first resident" default reads
    // from, so a reordering here silently changes who greets you on a click.
    expect(residentsAt(CHARACTERS, 'saint_ebba').map(c => c.id)).toEqual(['isra', 'wenna'])
  })

  it('returns an empty array for a location with nobody written', () => {
    expect(residentsAt(CHARACTERS, 'old_ballast')).toEqual([])
  })

  it('does not pull in a resident of a different location', () => {
    expect(residentsAt(CHARACTERS, 'terns_keel').map(c => c.id)).toEqual(['harrow'])
  })
})
