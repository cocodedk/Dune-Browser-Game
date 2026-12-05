// src/data/faces/index.ts
// Every hand-drawn face, by character id (data/characters.ts).

import { aurel } from './aurel'
import { brannock } from './brannock'
import { brask } from './brask'
import { dessin } from './dessin'
import { dunmore } from './dunmore'
import { gorse } from './gorse'
import { harrow } from './harrow'
import { hesper } from './hesper'
import { isra } from './isra'
import { joss } from './joss'
import { marr } from './marr'
import { nima } from './nima'
import { ober } from './ober'
import { odile } from './odile'
import { rook } from './rook'
import { sorrel } from './sorrel'
import { varga } from './varga'
import { venn } from './venn'
import { wenna } from './wenna'
import { zurrah } from './zurrah'

/** One face: FACE_GRID_PX rows of FACE_GRID_PX palette keys, and the keys that are skin. */
export interface FaceGrid {
  /** The palette keys this face paints skin with (the craft rules check them for stray pixels). */
  skin: string
  rows: readonly string[]
}

export const FACES: Readonly<Record<string, FaceGrid>> = {
  aurel, wenna, varga, harrow, isra, joss, nima, ober, sorrel, odile, brannock, rook,
  venn, dunmore, dessin, marr, gorse, hesper, brask, zurrah,
}

/** The face drawn for character `id`, or undefined when none is drawn yet. */
export function faceFor(id: string): FaceGrid | undefined {
  return Object.prototype.hasOwnProperty.call(FACES, id) ? FACES[id] : undefined
}
