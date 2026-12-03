// src/ui/crewCardHelpers.ts
// Pure display helpers for CrewCard.tsx, split out only to keep that file
// under the repository's 200-line cap (chunk W3d).

import { extractionTier } from '../game-engine/troops/types'
import { previewYieldRange, type YieldRange } from '../game-engine/troops/harvestRecommendation'
import type { TroopGroup, GlassField, Equipment } from '../game-engine/troops/types'

export function tierFor(group: TroopGroup, equipment: Equipment[]) {
  return extractionTier(equipment.filter(e => e.groupId === group.id).map(e => e.kind))
}

/** previewYieldRange, pre-filled from a group + candidate field pair. */
export function rangeFor(group: TroopGroup, field: GlassField, equipment: Equipment[]): YieldRange {
  return previewYieldRange({
    tier: tierFor(group, equipment),
    size: group.size,
    glassSkill: group.skills.glass,
    morale: group.morale,
    remainingFraction: field.remaining / Math.max(1, field.capacity),
  })
}
