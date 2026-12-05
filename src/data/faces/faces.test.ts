import { describe, it, expect } from 'vitest'
import { FACES, faceFor, type FaceGrid } from './index'
import { FACE_PALETTE, INK, TRANSPARENT } from './palette'
import {
  FACE_GRID_PX, FACE_SCALE, LIGHT_LUMA, MAX_FACE_COLOURS, MAX_PALETTE_COLOURS, MAX_SHADES_PER_MATERIAL, MIN_LIGHT_SHARE,
} from './faceConstants'
import { drawFace } from '../../ui/faces/drawFace'
import { INITIAL_CHARACTERS } from '../characters'

/**
 * Every face: the three reference faces, the six clan faces (SF4), three of
 * House Orrin (SF5), the Company and outsider four (SF6) and the Malvane and
 * runner four (SF7).
 */
const FACE_COUNT = 20
/** Rec. 601 luma weights for red, green and blue. */
const LUMA_WEIGHTS = [0.299, 0.587, 0.114]
const CHANNEL_MAX = 255
const HEX = /^#[0-9A-F]{6}$/i
/** The four neighbours a pixel touches: left, right, up, down. */
const NEIGHBOURS = [[-1, 0], [1, 0], [0, -1], [0, 1]]

function channels(hex: string): number[] {
  return [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))
}

function luma(hex: string): number {
  return channels(hex).reduce((sum, c, i) => sum + c * LUMA_WEIGHTS[i], 0) / CHANNEL_MAX
}

/**
 * Every opaque pixel with its key and its in-grid neighbours' keys. The grid
 * edge is not transparency: shoulders are cut off by the frame, not outlined.
 */
function opaquePixels(face: FaceGrid): { x: number; y: number; key: string; around: string[] }[] {
  const out = []
  for (let y = 0; y < face.rows.length; y++) {
    for (let x = 0; x < face.rows[y].length; x++) {
      const key = face.rows[y][x]
      if (key === TRANSPARENT) continue
      const around = NEIGHBOURS.map(([dx, dy]) => face.rows[y + dy]?.[x + dx]).filter(k => k !== undefined)
      out.push({ x, y, key, around })
    }
  }
  return out
}

describe('the face palette', () => {
  const colours = Object.values(FACE_PALETTE)

  it('holds at most MAX_PALETTE_COLOURS valid colours, none of them pure grey', () => {
    expect(colours.length).toBeLessThanOrEqual(MAX_PALETTE_COLOURS)
    for (const { hex } of colours) {
      expect(hex).toMatch(HEX)
      expect(new Set(channels(hex)).size, hex).toBeGreaterThan(1)
    }
  })

  it('uses single-character keys and never the transparent key', () => {
    for (const key of Object.keys(FACE_PALETTE)) expect(key).toHaveLength(1)
    expect(FACE_PALETTE[TRANSPARENT]).toBeUndefined()
  })
})

describe('the hand-drawn faces', () => {
  it(`has ${FACE_COUNT} faces`, () => {
    expect(Object.keys(FACES)).toHaveLength(FACE_COUNT)
  })

  it('draws a face for every character in the roster, and none for anyone else', () => {
    expect(Object.keys(FACES).sort()).toEqual(INITIAL_CHARACTERS.map(c => c.id).sort())
  })

  it('finds a face by character id and nothing for an unknown or inherited id', () => {
    expect(faceFor('aurel')).toBe(FACES.aurel)
    expect(faceFor('nobody')).toBeUndefined()
    expect(faceFor('toString')).toBeUndefined()
  })

  for (const [id, face] of Object.entries(FACES)) {
    describe(id, () => {
      const pixels = opaquePixels(face)
      const skin = new Set(face.skin)

      it('is a square grid of FACE_GRID_PX', () => {
        expect(face.rows).toHaveLength(FACE_GRID_PX)
        for (const row of face.rows) expect(row).toHaveLength(FACE_GRID_PX)
      })

      it('uses only palette keys, and names skin keys it really uses', () => {
        expect(face.skin.length).toBeGreaterThan(0)
        for (const { key, x, y } of pixels) expect(FACE_PALETTE[key], `${key} at ${x},${y}`).toBeDefined()
        for (const key of face.skin) expect(pixels.some(p => p.key === key), key).toBe(true)
      })

      it('has a 1px ink outline wherever it meets transparency', () => {
        const bare = pixels.filter(p => p.key !== INK && p.around.includes(TRANSPARENT))
        expect(bare.map(p => `${p.x},${p.y}`)).toEqual([])
      })

      it('has no lone pixel of one skin shade inside another', () => {
        const orphans = pixels.filter(p => skin.has(p.key) && p.around.length === NEIGHBOURS.length
          && p.around.every(k => skin.has(k) && k !== p.key))
        expect(orphans.map(p => `${p.key} at ${p.x},${p.y}`)).toEqual([])
      })

      it('keeps enough light pixels, at most MAX_FACE_COLOURS colours and MAX_SHADES_PER_MATERIAL shades a material', () => {
        const light = pixels.filter(p => luma(FACE_PALETTE[p.key].hex) >= LIGHT_LUMA).length
        expect(light / pixels.length).toBeGreaterThanOrEqual(MIN_LIGHT_SHARE)
        const used = new Set(pixels.map(p => p.key))
        expect(used.size).toBeLessThanOrEqual(MAX_FACE_COLOURS)
        const shades = new Map<string, Set<string>>()
        for (const key of used) {
          const { material } = FACE_PALETTE[key]
          shades.set(material, (shades.get(material) ?? new Set()).add(key))
        }
        for (const [material, keys] of shades) {
          expect(keys.size, material).toBeLessThanOrEqual(MAX_SHADES_PER_MATERIAL)
        }
      })
    })
  }
})

describe('drawFace', () => {
  const face = FACES.aurel
  const opaque = opaquePixels(face)

  it('does nothing without a context', () => {
    expect(() => drawFace(null, face, FACE_SCALE)).not.toThrow()
  })

  it('throws on a scale that is not a whole number of at least 1', () => {
    for (const scale of [FACE_SCALE + 0.5, 0, -FACE_SCALE]) expect(() => drawFace(null, face, scale)).toThrow()
  })

  it('fills one square per opaque pixel, in its own colour and place, with smoothing off', () => {
    const drawn: (string | number)[][] = []
    const fake = {
      imageSmoothingEnabled: true,
      fillStyle: '',
      fillRect(...r: number[]) { drawn.push([this.fillStyle, ...r]) },
    }
    drawFace(fake as unknown as CanvasRenderingContext2D, face, FACE_SCALE)
    expect(fake.imageSmoothingEnabled).toBe(false)
    expect(drawn).toEqual(opaque.map(({ x, y, key }) =>
      [FACE_PALETTE[key].hex, x * FACE_SCALE, y * FACE_SCALE, FACE_SCALE, FACE_SCALE]))
  })
})
