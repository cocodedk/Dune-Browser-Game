// src/ui/map2d/mapLabels.ts
// Which name, if any, the 2D map writes under a place. Pure.
// Same art rule as the 3D map: undiscovered places keep their marker but get no name.

import type { Village } from '../../types'

/** The line shown when the pointer is over an undiscovered place. */
export const UNKNOWN_PLACE_HINT = 'Unknown place. Send a crew prospecting to find it.'

/** The label to draw under a place, or null while it is undiscovered. */
export function mapLabel(village: Pick<Village, 'name' | 'discovered'>): string | null {
  return village.discovered ? village.name : null
}
