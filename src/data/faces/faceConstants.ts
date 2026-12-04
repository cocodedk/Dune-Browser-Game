// src/data/faces/faceConstants.ts
// The numbers the hand-drawn faces are held to. The craft rules in
// faces.test.ts read them, and the painter (ui/faces/drawFace.ts) and the
// dialogue panel draw at FACE_SCALE.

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
