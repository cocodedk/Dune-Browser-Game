// src/ui/sprites/atlas.ts
// Loads the optional sprite atlas: a PNG plus a JSON frame map in
// public/assets/sprites. When either is missing at build time, nothing is
// requested (no 404 on load) and drawSprite keeps drawing the procedural placeholders.

import { frameLookup, type AtlasFrame, type FrameMap } from './frameLookup'

/** Relative, like AudioManager's asset base, so the game works under any base path. */
const ATLAS_BASE = 'assets/sprites'
const ATLAS_JSON = `${ATLAS_BASE}/atlas.json`
const ATLAS_PNG = `${ATLAS_BASE}/atlas.png`

let map: FrameMap | null = null
let image: HTMLImageElement | null = null
let started = false

async function load(): Promise<void> {
  try {
    const response = await fetch(ATLAS_JSON)
    if (!response.ok) return
    const json = (await response.json()) as FrameMap
    if (!json || typeof json.frames !== 'object' || json.frames === null) return
    const img = new Image()
    img.src = ATLAS_PNG
    await img.decode()
    map = json
    image = img
  } catch {
    // No atlas, or a broken one: the placeholders stay.
  }
}

/** Start loading the atlas once; does nothing where there is no browser. */
export function ensureAtlas(): void {
  if (!__HAS_SPRITE_ATLAS__ || started || typeof Image === 'undefined' || typeof fetch === 'undefined') return
  started = true
  void load()
}

/** The loaded atlas image and the frame for `id`, or null to use the placeholder. */
export function atlasFrame(id: string, index: number): { image: HTMLImageElement; frame: AtlasFrame } | null {
  const frame = frameLookup(map, id, index)
  return image && frame ? { image, frame } : null
}
