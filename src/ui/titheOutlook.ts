// src/ui/titheOutlook.ts
// The next tithe as the objective banner sees it: what is due, on which day,
// and whether the crews at work now will bring in enough by then. Act 1's
// and act 2's step pickers both read it. PURE: reads `world` only.

import type { WorldState } from '../types'
import { DAY_SECONDS } from '../game-engine/TimeSystem'
import { daysRemaining, totalDue } from '../game-engine/tithe/tithe'
import { projectIncome } from '../game-engine/tithe/projection'

export interface TitheOutlook {
  due: number
  dueDay: number
  /** Saltglass held by the due day, stock plus the crews' projected income. */
  have: number
  onTrack: boolean
}

export function titheOutlook(world: WorldState): TitheOutlook {
  const day = Math.floor(world.time / DAY_SECONDS)
  const due = totalDue(world.tithe)
  const projection = projectIncome({
    groups: world.troopGroups,
    fields: world.glassFields,
    equipment: world.equipment,
    daysRemaining: daysRemaining(world.tithe, day),
    currentStock: world.player.glass,
    amountDue: due,
  })
  return { due, dueDay: world.tithe.nextDueDay, have: projection.projectedTotal, onTrack: projection.onTrack }
}
