import { describe, it, expect } from 'vitest'
import { PLACEHOLDERS } from './placeholders'
import { SPRITE_FOR_KIND, SPRITE_IDS } from './spriteIds'

const SPRITE_COUNT = 12

describe('sprite registry', () => {
  it('lists every sprite once', () => {
    expect(SPRITE_IDS).toHaveLength(SPRITE_COUNT)
    expect(new Set(SPRITE_IDS).size).toBe(SPRITE_COUNT)
  })

  it('has a placeholder drawer for every sprite id, and no others', () => {
    expect(Object.keys(PLACEHOLDERS).sort()).toEqual([...SPRITE_IDS].sort())
    for (const id of SPRITE_IDS) expect(typeof PLACEHOLDERS[id]).toBe('function')
  })

  it('maps every kind of place to a known sprite', () => {
    for (const id of Object.values(SPRITE_FOR_KIND)) expect(SPRITE_IDS).toContain(id)
  })
})
