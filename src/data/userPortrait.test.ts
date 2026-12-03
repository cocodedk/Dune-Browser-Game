// src/data/userPortrait.test.ts
// Pure resolution logic only — no DOM, no <img>, per CLAUDE.md's rule that
// unit tests stay clear of anything touching document/canvas.

import { describe, it, expect } from 'vitest'
import { userPortraitUrl } from './userPortrait'

describe('userPortraitUrl', () => {
  it('builds the relative path from a characterId', () => {
    expect(userPortraitUrl('aurel')).toBe('assets/portraits/aurel.png')
  })

  it('does the same for every other characterId, with no allowlist/validation', () => {
    expect(userPortraitUrl('brannock')).toBe('assets/portraits/brannock.png')
    expect(userPortraitUrl('harrow')).toBe('assets/portraits/harrow.png')
  })

  it('has no leading slash, matching AudioManager.ts\'s relative ASSET_BASE convention', () => {
    expect(userPortraitUrl('brannock').startsWith('/')).toBe(false)
  })
})
