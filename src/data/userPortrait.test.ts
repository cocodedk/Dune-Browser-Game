// src/data/userPortrait.test.ts
// Pure resolution logic only — no DOM, no <img>, per CLAUDE.md's rule that
// unit tests stay clear of anything touching document/canvas.

import { describe, it, expect } from 'vitest'
import { userPortraitUrl } from './userPortrait'

const SHIPPED = ['aurel', 'brannock']

describe('userPortraitUrl', () => {
  it('builds the relative path for a characterId the build shipped', () => {
    expect(userPortraitUrl('aurel', SHIPPED)).toBe('assets/portraits/aurel.png')
    expect(userPortraitUrl('brannock', SHIPPED)).toBe('assets/portraits/brannock.png')
  })

  it('gives no URL for a characterId with no shipped PNG, so nothing is requested', () => {
    expect(userPortraitUrl('harrow', SHIPPED)).toBeNull()
  })

  it('has no leading slash, matching AudioManager.ts\'s relative ASSET_BASE convention', () => {
    expect(userPortraitUrl('brannock', SHIPPED)?.startsWith('/')).toBe(false)
  })
})
