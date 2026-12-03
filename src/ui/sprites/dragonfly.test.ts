import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { frameLookup, type FrameMap } from './frameLookup'

// The baked Dragonfly sheet (scripts/bake-dragonfly.mjs, npm run dragonfly:bake).
// The bake itself checks the PNG: palette tokens only, no half-clear pixels, distinct headings.
const SHEET_JSON = fileURLToPath(new URL('../../../public/assets/sprites/dragonfly.json', import.meta.url))
const HEADINGS = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw']
const WING_FRAMES = 4
const FRAME = 32

const map = JSON.parse(readFileSync(SHEET_JSON, 'utf-8')) as FrameMap

describe('baked Dragonfly sheet', () => {
  it('has one id per heading and nothing else', () => {
    expect(Object.keys(map.frames).sort()).toEqual(HEADINGS.map(h => `dragonfly-${h}`).sort())
  })

  it('frameLookup finds every wing frame of every heading', () => {
    for (const heading of HEADINGS) {
      for (let wing = 0; wing < WING_FRAMES; wing++) {
        expect(frameLookup(map, `dragonfly-${heading}`, wing)).toMatchObject({ w: FRAME, h: FRAME })
      }
      expect(frameLookup(map, `dragonfly-${heading}`, WING_FRAMES)).toBeNull()
    }
  })

  it('places every frame in its own cell of the sheet grid', () => {
    const frames = Object.values(map.frames).flatMap(f => f ?? [])
    const cells = frames.map(f => `${f.x},${f.y}`)
    expect(new Set(cells).size).toBe(HEADINGS.length * WING_FRAMES)
    for (const f of frames) {
      expect(f.x % FRAME).toBe(0)
      expect(f.y % FRAME).toBe(0)
      expect(f.x).toBeLessThan(FRAME * WING_FRAMES)
      expect(f.y).toBeLessThan(FRAME * HEADINGS.length)
    }
  })
})
