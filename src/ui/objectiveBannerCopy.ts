// src/ui/objectiveBannerCopy.ts
// Saltglass S129: which wording the objective banner shows for the active
// step. One refinement over OBJECTIVE_COPY: act1.earn_trust stays the active
// step until the pledge is taken (openingObjectives.ts's EARNED_TRUST_FLAG),
// but once the clan's trust reaches PLEDGE_THRESHOLD the goal it names is
// met, so the banner moves on to the pledge itself.

import type { ObjectiveRecord } from '../game-engine/acts/openingObjectives'
import { PLEDGE_THRESHOLD } from '../game-engine/sietch/loyalty'
import type { WorldState } from '../types'
import { OBJECTIVE_COPY, TRUST_MET_COPY, type ObjectiveCopy } from './objectiveCopy'

function trustMet(record: ObjectiveRecord, world: WorldState): boolean {
  const hint = record.targetHint
  if (hint.kind !== 'location') return false
  const loyalty = world.sietches.find(s => s.villageId === hint.id)?.loyalty ?? 0
  return loyalty >= PLEDGE_THRESHOLD
}

/** The banner's wording for `record`, or undefined when none is authored. */
export function bannerCopy(record: ObjectiveRecord, world: WorldState): ObjectiveCopy | undefined {
  if (record.id === 'act1.earn_trust' && trustMet(record, world)) return TRUST_MET_COPY
  return OBJECTIVE_COPY[record.id]
}
