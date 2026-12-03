import { describe, it, expect } from 'vitest'
import { frameLookup, type FrameMap } from './frameLookup'

const WRECK_0 = { x: 0, y: 0, w: 32, h: 32 }
const WRECK_1 = { x: 32, y: 0, w: 32, h: 32 }
const MAP: FrameMap = { frames: { wreck: [WRECK_0, WRECK_1] } }

describe('frameLookup', () => {
  it('returns the frame for a known id and frame index', () => {
    expect(frameLookup(MAP, 'wreck', 0)).toEqual(WRECK_0)
    expect(frameLookup(MAP, 'wreck', 1)).toEqual(WRECK_1)
  })

  it('returns null for an unknown id', () => {
    expect(frameLookup(MAP, 'city', 0)).toBeNull()
  })

  it('returns null for an index past the last frame', () => {
    expect(frameLookup(MAP, 'wreck', 2)).toBeNull()
  })

  it('returns null for an inherited object key', () => {
    expect(frameLookup(MAP, 'toString', 0)).toBeNull()
  })

  it('returns null for a frame with no area, so drawImage never throws', () => {
    const flat: FrameMap = { frames: { wreck: [{ x: 0, y: 0, w: 0, h: 32 }] } }
    expect(frameLookup(flat, 'wreck', 0)).toBeNull()
  })

  it('returns null when no atlas is loaded', () => {
    expect(frameLookup(null, 'wreck', 0)).toBeNull()
  })
})
