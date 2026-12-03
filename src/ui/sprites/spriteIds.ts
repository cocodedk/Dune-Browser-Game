// src/ui/sprites/spriteIds.ts
// Every game object the 2D map and scenes draw, by sprite id. drawSprite
// draws an id; until art exists (S20), each id has a procedural placeholder.
// 'unknown' is an undiscovered place: one shape for every kind, as on the 3D map.

import type { LocationKind } from '../../types'

export const SPRITE_IDS = [
  'wreck', 'pantown', 'city', 'unknown', 'skiff', 'player', 'storm', 'hotspot', 'portraitFrame',
] as const

export type SpriteId = (typeof SPRITE_IDS)[number]

/**
 * Which sprite stands for each kind of place on the map. Provisional: it
 * follows the draft place table (sietches become wrecks, the palace and the
 * fort cities, the rest pan towns) until that table is approved.
 */
export const SPRITE_FOR_KIND: Record<LocationKind, SpriteId> = {
  sietch: 'wreck',
  palace: 'city',
  fort: 'city',
  station: 'pantown',
  smuggler_den: 'pantown',
  field_camp: 'pantown',
}
