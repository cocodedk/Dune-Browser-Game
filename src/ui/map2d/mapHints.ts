// src/ui/map2d/mapHints.ts
// The one line the 2D map shows while the pointer is over a mark: what the
// mark is, then a dash and what it means for the player. Pure, and free of
// JSON imports so the e2e specs can import it; a place's line is in placeHint.ts.

import { fieldDisplayName } from '../../game-engine/troops/fieldDisplayName'
import type { Village } from '../../types'

/** Between what a mark is and what it means. */
export const DASH = ' — '
/** Said after a place's owner when the player stands there. */
export const HERE = ', and you are here'

export const STORM_HINT = `Grey storm${DASH}buries crews in its path and leaves a new glass field behind`
export const CREW_HINT = `Your crew${DASH}give it orders in the Crews list`
const FIELD_KIND = 'Glass field'
const FIELD_OPEN = 'send a crew here to cut glass'
const FIELD_EMPTY = 'no glass left'
const ROUTE_KIND = 'Route'
const ROUTE_FROM = 'you can travel between'
const TRAVELLER_KIND = 'You'
const UNKNOWN_TARGET = 'an unknown place'

/** A found glass field's name and whether glass is left in it. */
export function fieldHint(fieldId: string, exhausted: boolean): string {
  return `${FIELD_KIND}${DASH}${fieldDisplayName(fieldId)}: ${exhausted ? FIELD_EMPTY : FIELD_OPEN}`
}

/** A route between two known places. */
export function routeHint(from: string, to: string): string {
  return `${ROUTE_KIND}${DASH}${ROUTE_FROM} ${from} and ${to}`
}

/** The player on the way to a place, never naming one still undiscovered. */
export function travellerHint(target: Village): string {
  return `${TRAVELLER_KIND}${DASH}on the way to ${target.discovered ? target.name : UNKNOWN_TARGET}`
}
