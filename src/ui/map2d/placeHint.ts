// src/ui/map2d/placeHint.ts
// A place's hover line on the 2D map: its name and who holds it. Apart from
// mapHints.ts because the faction names come from JSON. Pure.

import { FACTION_NAMES } from '../../data/factionNames'
import type { Village } from '../../types'
import { UNKNOWN_PLACE_HINT } from './mapLabels'
import { DASH, HERE } from './mapHints'

const YOURS = 'yours'
const NEUTRAL = 'neutral'
const HELD_BY = 'held by'
/** Owner ids that are not a faction in factions.json. */
const PLAYER_OWNER = 'player'
const NEUTRAL_OWNER = 'pantowns'

/** A place's name and who holds it; an undiscovered place gives only the prospecting line. */
export function placeHint(place: Village, here: boolean): string {
  if (!place.discovered) return UNKNOWN_PLACE_HINT
  const owner = place.owner === PLAYER_OWNER ? YOURS
    : place.owner === NEUTRAL_OWNER ? NEUTRAL
      : `${HELD_BY} ${FACTION_NAMES[place.owner]}`
  return `${place.name}${DASH}${owner}${here ? HERE : ''}`
}
