// src/ui/sprites/spriteIds.ts
// Every game object the 2D map and scenes draw, by sprite id. drawSprite
// draws an id; until art exists (S20), each id has a procedural placeholder.
// 'unknown' is an undiscovered place: one shape for every kind, as on the 3D map.

import type { LocationKind } from '../../types'
import { GIFT_SPOT, LEAVE_SPOT, PLEDGE_SPOT, TALK_SPOT } from '../../scene/location/locationDefs'

export const SPRITE_IDS = [
  'wreck', 'pantown', 'city', 'unknown', 'skiff', 'player', 'storm', 'hotspot', 'portraitFrame',
  'spotGift', 'spotSpeak', 'spotDepart', 'spotPledge',
] as const

export type SpriteId = (typeof SPRITE_IDS)[number]

/**
 * Which sprite stands for each kind of place on the map. Provisional: it
 * follows the draft place table (wrecks become wrecks, the palace and the
 * fort cities, the rest pan towns) until that table is approved.
 */
export const SPRITE_FOR_KIND: Record<LocationKind, SpriteId> = {
  wreck: 'wreck',
  palace: 'city',
  fort: 'city',
  station: 'pantown',
  smuggler_den: 'pantown',
  field_camp: 'pantown',
}

/** Scene spots with their own icon (S160, S160b); every other spot draws the plain hotspot. */
const SPRITE_FOR_SPOT: Record<string, SpriteId> = {
  [GIFT_SPOT]: 'spotGift',
  [TALK_SPOT]: 'spotSpeak',
  [LEAVE_SPOT]: 'spotDepart',
  [PLEDGE_SPOT]: 'spotPledge',
}

/** The sprite a scene spot draws as. */
export function spriteForSpot(spotId: string): SpriteId {
  return SPRITE_FOR_SPOT[spotId] ?? 'hotspot'
}
