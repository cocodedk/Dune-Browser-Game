// src/game-engine/troops/fieldDisplayName.test.ts
import { describe, it, expect } from 'vitest'
import { fieldDisplayName } from './fieldDisplayName'

describe('fieldDisplayName', () => {
  it('drops the leading field_ token and title-cases the rest', () => {
    expect(fieldDisplayName('field_terns_keel_pan')).toBe("Tern's Keel Pan")
    expect(fieldDisplayName('field_saint_ebba_shallows')).toBe('Saint Ebba Shallows')
  })

  it('formats an id with no leading field_ token sensibly too', () => {
    expect(fieldDisplayName('grey_heron')).toBe('Grey Heron')
  })

  it('handles a single-word id', () => {
    expect(fieldDisplayName('field_erg')).toBe('Erg')
  })
})
