// src/game-engine/economy/upkeepRun.ts
// The two quiet daily runs: the Return and drill.
//
// Neither produces glass. Both are the player choosing to spend crews on
// something other than income, which is the decision the whole middle game
// is built around.

import { world } from '../GameState'
import { pushEvent } from '../EventSystem'
import { trainDay } from '../combat/resolve'
import {
  returnDay, SETTLED_THRESHOLD, GREEN_THRESHOLD,
} from '../theReturn/theReturn'
import { carriedKinds } from './carried'

/** One day of the Return for every region with crews on Return work. */
export function runReturnDay(): void {
  world.returnState = world.returnState.map(region => {
    const crews = world.troopGroups.filter(
      g => g.task === 'ecology' &&
           g.changeoverDaysLeft === 0 &&
           (g.taskTargetId ?? g.locationId) === region.regionId,
    )

    const workers = crews.reduce((sum, g) => sum + g.size, 0)
    const skill = crews.length
      ? crews.reduce((sum, g) => sum + g.skills.ecology, 0) / crews.length
      : 0
    const hasBulbs = crews.some(g => carriedKinds(g.id).includes('bulb_cache'))

    const before = region.water
    const place = world.regions.find(r => r.id === region.regionId)?.name ?? region.regionId
    const after = returnDay(region, workers, skill, hasBulbs)

    // Announce the thresholds, since their effects are otherwise invisible.
    if (before < SETTLED_THRESHOLD && after.water >= SETTLED_THRESHOLD) {
      pushEvent('glass_shipment_received', `Water returns to ${place}.`)
    }
    if (before < GREEN_THRESHOLD && after.water >= GREEN_THRESHOLD) {
      pushEvent(
        'glass_shipment_received',
        `${place} holds water now. No glass will grow here again.`,
      )
    }
    return after
  })
}

/** One day of drill for every crew assigned to training. */
export function runTrainingDay(): void {
  const hasTutor = world.flags['recruited.rook'] === true

  for (const group of world.troopGroups) {
    if (group.task !== 'train' || group.changeoverDaysLeft > 0) continue

    const kinds = carriedKinds(group.id)
    const before = group.skills.military
    group.skills.military = trainDay(before, hasTutor, kinds.includes('sonic_disruptor'))

    // Drill is dull: morale slips unless the player has visited recently.
    if (group.skills.military > before) group.morale = Math.max(0, group.morale - 1)
  }
}
