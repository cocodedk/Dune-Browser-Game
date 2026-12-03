// src/ui/map2d/mapRoutes.ts
// The routes the 2D map draws: one between every two discovered places the
// player could walk between, by the engine's own travel rule (same or
// bordering region). Built from visible state only, so an undiscovered place
// never shows a route. Pure.

import { REGION_ADJACENCY } from '../../data/regionAdjacency'
import { regionsAdjacent } from '../../game-engine/travel/rules'
import type { Village } from '../../types'

export interface Route {
  from: string
  to: string
}

/** Every walkable pair of discovered places, each pair once, in list order. */
export function knownRoutes(villages: readonly Village[]): Route[] {
  const known = villages.filter(v => v.discovered)
  const routes: Route[] = []
  known.forEach((a, i) => {
    for (const b of known.slice(i + 1)) {
      if (regionsAdjacent(a.regionId, b.regionId, REGION_ADJACENCY)) routes.push({ from: a.id, to: b.id })
    }
  })
  return routes
}
