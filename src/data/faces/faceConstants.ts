// src/data/faces/faceConstants.ts
// The numbers the hand-drawn faces are held to. The craft rules in
// faces.test.ts read them, and the painter (ui/faces/drawFace.ts) and the
// dialogue panel draw at FACE_SCALE.

import { palette as theme } from '../../ui/theme'

/** Each face is a square grid of this many pixels a side. */
export const FACE_GRID_PX = 32
/** The dialogue panel shows a face at exactly this whole-number scale. */
export const FACE_SCALE = 2
/** The most palette colours the whole face palette may hold. */
export const MAX_PALETTE_COLOURS = 24
/** The most colours one face may use, ink included. */
export const MAX_FACE_COLOURS = 13
/** The most shades of one material (one bible colour's ramp) a face may use. */
export const MAX_SHADES_PER_MATERIAL = 3
/** A colour counts as light when its luma (0 to 1) is at least this. */
export const LIGHT_LUMA = 0.45
/** The smallest share of a face's opaque pixels that must be light: no near-black faces. */
export const MIN_LIGHT_SHARE = 0.3
/**
 * The tile drawn behind a face at FACE_SCALE (dialogue panel and contact
 * sheet): the 1px ink outline is nearly the panel's own colour (contrast
 * 1.01:1) and vanished; on this tile it reads at 3.9:1, salt-white hair at
 * 4.1:1. Chosen over a lighter outline key in SF3's side-by-side trial.
 */
export const FACE_TILE_COLOUR = theme.textFaint
/** The tile shows this many CSS pixels around the face on every side. */
export const FACE_TILE_PAD_PX = 4
/**
 * Two faces must differ in at least this many opaque-or-not cells (the XOR
 * of their opaque masks). The three approved faces differ by 54 to 114.
 */
export const MIN_SILHOUETTE_DIFF_PX = 24
/**
 * Two faces must differ in at least this share of all FACE_GRID_PX² cells
 * (any key change counts). The three approved faces differ by 0.561 to 0.563.
 */
export const MIN_FACE_DIFF_RATIO = 0.25
