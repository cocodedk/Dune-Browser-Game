// src/data/faces/palette.ts
// The one palette every hand-drawn face is painted from. Each key is one
// character in a face grid. The bible colours and ink come from ui/theme.ts;
// each bible colour has a ramp of at most two steps lighter and two darker.
// Darker steps lean towards red-brown, so shadows stay warm, and no colour
// is a pure grey. '.' is transparent.

import { palette as theme } from '../../ui/theme'

/** The key a grid uses for a transparent pixel. */
export const TRANSPARENT = '.'
/** The key for the outline and the darkest darks. */
export const INK = 'k'

/** A material is one ramp: a face may use only a few shades of each. */
export type FaceMaterial = 'ink' | 'salt' | 'rust' | 'teal' | 'amber'

export interface FaceColour {
  hex: string
  material: FaceMaterial
}

export const FACE_PALETTE: Readonly<Record<string, FaceColour>> = {
  [INK]: { hex: theme.ink, material: 'ink' },
  // Salt white: hair, beards, sailcloth, canvas.
  W: { hex: '#FAF4E6', material: 'salt' },
  w: { hex: theme.saltWhite, material: 'salt' },
  s: { hex: '#CBBC9F', material: 'salt' },
  S: { hex: '#9E8A6C', material: 'salt' },
  // Rust red: skin, from light to deep shadow.
  p: { hex: '#E8AE88', material: 'rust' },
  q: { hex: '#C77B57', material: 'rust' },
  r: { hex: theme.rustRed, material: 'rust' },
  R: { hex: '#6B2618', material: 'rust' },
  d: { hex: '#3E140B', material: 'rust' },
  // Teal dusk: house cloth, eyes, scarves.
  t: { hex: '#7FAE9E', material: 'teal' },
  u: { hex: '#3F7A76', material: 'teal' },
  T: { hex: theme.tealDusk, material: 'teal' },
  v: { hex: '#163A3C', material: 'teal' },
  x: { hex: '#0F2526', material: 'teal' },
  // Amber glass: gold, ochre cloth.
  y: { hex: '#FCE6A8', material: 'amber' },
  a: { hex: '#F3C466', material: 'amber' },
  A: { hex: theme.amberGlass, material: 'amber' },
  b: { hex: '#B87428', material: 'amber' },
  B: { hex: '#7A461A', material: 'amber' },
}
