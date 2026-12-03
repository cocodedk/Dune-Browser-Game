// src/ui/crewCardHelpers.ts
// Pure display helpers for CrewCard.tsx, split out only to keep that file
// under the repository's 200-line cap (chunk W3d).

import { extractionTier } from '../game-engine/troops/types'
import { previewYieldRange, type YieldRange } from '../game-engine/troops/harvestRecommendation'
import type { TroopGroup, GlassField, Equipment } from '../game-engine/troops/types'
import { clanFindCountdown } from '../game-engine/troops/prospect'
import { DAY_SECONDS } from '../game-engine/TimeSystem'
import { durationLabel } from './dayWords'
import type { WorldState } from '../types'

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

/**
 * The prospecting crew's countdown to its clan find (S142), or null when no
 * countdown runs: the crew is not out prospecting yet, or no find is due.
 */
export function clanCountdownText(group: TroopGroup, world: WorldState): string | null {
  if (group.task !== 'prospect' || group.changeoverDaysLeft > 0) return null
  const days = clanFindCountdown(world)
  return days === null ? null : `Finds a clan in ${durationLabel(days * DAY_SECONDS)}`
}
