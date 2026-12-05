import { describe, it, expect } from 'vitest'
import { FACES, type FaceGrid } from './index'
import { FACE_PALETTE, INK, TRANSPARENT } from './palette'
import { FACE_GRID_PX, MIN_FACE_DIFF_RATIO, MIN_SILHOUETTE_DIFF_PX } from './faceConstants'

// Saltglass SF3: no two faces may share a silhouette or be near copies. A
// face is compared cell by cell over the whole FACE_GRID_PX² grid.

const GRID_CELLS = FACE_GRID_PX * FACE_GRID_PX

interface Difference {
  /** Cells opaque in one face and transparent in the other. */
  silhouettePx: number
  /** Share of all GRID_CELLS whose key differs. */
  pixelRatio: number
}

function difference(a: FaceGrid, b: FaceGrid): Difference {
  const [cellsA, cellsB] = [a.rows.join(''), b.rows.join('')]
  let silhouettePx = 0
  let changed = 0
  for (let i = 0; i < GRID_CELLS; i++) {
    if ((cellsA[i] === TRANSPARENT) !== (cellsB[i] === TRANSPARENT)) silhouettePx++
    if (cellsA[i] !== cellsB[i]) changed++
  }
  return { silhouettePx, pixelRatio: changed / GRID_CELLS }
}

/** The rules a pair breaks; empty when the two faces are distinct. */
function problems(a: FaceGrid, b: FaceGrid): string[] {
  const { silhouettePx, pixelRatio } = difference(a, b)
  const out: string[] = []
  if (silhouettePx < MIN_SILHOUETTE_DIFF_PX) out.push('silhouette')
  if (pixelRatio < MIN_FACE_DIFF_RATIO) out.push('pixels')
  return out
}

/** Every opaque, non-ink key moved one step along the palette: same shape, other colours. */
function recoloured(face: FaceGrid): FaceGrid {
  const keys = Object.keys(FACE_PALETTE).filter(k => k !== INK)
  const next = (k: string) => (k === TRANSPARENT || k === INK ? k : keys[(keys.indexOf(k) + 1) % keys.length])
  return { ...face, rows: face.rows.map(row => [...row].map(next).join('')) }
}

/** The face with one transparent cell (the first found) made ink. */
function withStrayPixel(face: FaceGrid): FaceGrid {
  const y = face.rows.findIndex(row => row.includes(TRANSPARENT))
  const x = face.rows[y].indexOf(TRANSPARENT)
  const rows = face.rows.map((row, i) => (i === y ? row.slice(0, x) + INK + row.slice(x + 1) : row))
  return { ...face, rows }
}

describe('face distinctness', () => {
  const entries = Object.entries(FACES)
  const pairs = entries.flatMap(([idA, a], i) => entries.slice(i + 1).map(([idB, b]) => ({ idA, idB, a, b })))

  it('compares every pair of faces once', () => {
    expect(pairs).toHaveLength((entries.length * (entries.length - 1)) / 2)
  })

  for (const { idA, idB, a, b } of pairs) {
    it(`${idA} and ${idB} differ in silhouette and in pixels`, () => {
      expect(problems(a, b)).toEqual([])
    })
  }

  it('fails a clone with only its colours swapped, on silhouette alone', () => {
    const face = FACES.aurel
    expect(difference(face, recoloured(face)).silhouettePx).toBe(0)
    expect(problems(face, recoloured(face))).toEqual(['silhouette'])
  })

  it('fails a clone with one stray pixel, on silhouette and on pixels', () => {
    const face = FACES.aurel
    expect(difference(face, withStrayPixel(face))).toEqual({ silhouettePx: 1, pixelRatio: 1 / GRID_CELLS })
    expect(problems(face, withStrayPixel(face))).toEqual(['silhouette', 'pixels'])
  })
})
