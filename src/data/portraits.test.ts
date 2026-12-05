// src/data/portraits.test.ts
// The portrait slot's ids and rim colours: every character has a rim, and
// every speaker resolves to its own portrait id.

import { describe, it, expect } from 'vitest'
import { PORTRAIT_RIMS, portraitIdFor } from './portraits'
import { INITIAL_CHARACTERS } from './characters'
import { SPEAKER_ARCHETYPES } from './speakerArchetypes'

describe('PORTRAIT_RIMS', () => {
  it('gives each character exactly one rim colour', () => {
    expect(Object.keys(PORTRAIT_RIMS).sort()).toEqual(INITIAL_CHARACTERS.map(c => c.id).sort())
    for (const rim of Object.values(PORTRAIT_RIMS)) expect(rim).toMatch(/^#[0-9a-f]{6}$/)
  })
})

// speakers.test.ts proves every dialogue speaker is a character name or an
// archetype, so covering those two lists covers every speaker.
describe('portraitIdFor', () => {
  it('gives each character speaker their own character id', () => {
    for (const c of INITIAL_CHARACTERS) expect(portraitIdFor(c.name)).toBe(c.id)
  })

  it('gives each archetype speaker its own id, clear of every character id', () => {
    const characterIds = new Set(INITIAL_CHARACTERS.map(c => c.id))
    const ids = SPEAKER_ARCHETYPES.map(a => portraitIdFor(a))
    expect(SPEAKER_ARCHETYPES).toHaveLength(6)
    expect(new Set(ids).size).toBe(SPEAKER_ARCHETYPES.length)
    for (const id of ids) {
      expect(id).toMatch(/^[a-z]+(-[a-z]+)*$/)
      expect(characterIds.has(id ?? '')).toBe(false)
    }
    expect(portraitIdFor('Village Elder')).toBe('village-elder')
  })

  it('resolves no id for a name nobody has', () => {
    expect(portraitIdFor('Nobody In The Roster')).toBeUndefined()
  })
})
