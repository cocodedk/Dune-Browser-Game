// src/data/faces/index.ts
// Every hand-drawn face, by character id (data/characters.ts).

import { aurel } from './aurel'
import { varga } from './varga'
import { wenna } from './wenna'

/** One face: FACE_GRID_PX rows of FACE_GRID_PX palette keys, and the keys that are skin. */
export interface FaceGrid {
  /** The palette keys this face paints skin with (the craft rules check them for stray pixels). */
  skin: string
  rows: readonly string[]
}

export const FACES: Readonly<Record<string, FaceGrid>> = { aurel, wenna, varga }

/** The face drawn for character `id`, or undefined when none is drawn yet. */
export function faceFor(id: string): FaceGrid | undefined {
  return Object.prototype.hasOwnProperty.call(FACES, id) ? FACES[id] : undefined
}
