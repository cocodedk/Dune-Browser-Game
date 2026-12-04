// src/game-engine/economy/harvestRun.ts
// One day of glass extraction, and the Grey storms that bury crews and leave
// new glass.
//
// Split out of EconomySystem, which had grown past the repository's file
// limit. The pure maths lives in troops/harvest.ts;
// this is the mutation layer that applies it to `world`.

import { world } from '../GameState'
import { pushEvent } from '../EventSystem'
import { getDifficultyConfig } from '../difficulty'
import { harvestDay, resolveBurial } from '../troops/harvest'
import { extractionTier } from '../troops/types'
import { applyCasualty } from '../troops/casualty'
import { carriedKinds } from './carried'
import { currentDay } from '../TimeSystem'
import { fieldDisplayName } from '../troops/fieldDisplayName'
import { STORM_FIELD_DAYS, hasMapPlace, stormFieldsDay, underStorm } from '../grey/stormEffects'

/** Starts the daily delivery line, so a reader can tell it from a real event. */
export const DAILY_DELIVERY_PREFIX = 'Crews deliver'

/**
 * Run one day of harvesting for every assigned crew.
 * Glass accrues continuously to the player's stock — the shipment event is
 * kept as the player-facing notification. Storms are read where they stand
 * at the start of the day: grey/storms.ts moves them later in the day, along
 * the same path checked here. No dice: the storm's path decides.
 */
export function runHarvestDay(): void {
  let dayTotal = 0
  // Snapshot ids, not group objects: a storm casualty this same pass can
  // dissolve or merge a crew (troops/casualty.ts), which replaces
  // world.troopGroups with a new array — any `group` reference captured
  // before that call would go stale. Every group below is looked up fresh
  // by id, so a group a prior iteration already dissolved/merged away is
  // simply not found and skipped.
  const groupIds = world.troopGroups.map(g => g.id)

  for (const groupId of groupIds) {
    const group = world.troopGroups.find(g => g.id === groupId)
    if (!group) continue
    if (group.task !== 'harvest' || !group.taskTargetId) continue

    const fieldIndex = world.glassFields.findIndex(f => f.id === group.taskTargetId)
    if (fieldIndex < 0) continue

    const kinds = carriedKinds(group.id)
    const tier = extractionTier(kinds)
    const { extracted, field } = harvestDay(group, world.glassFields[fieldIndex], tier)

    if (extracted > 0) {
      world.glassFields[fieldIndex] = field
      dayTotal += extracted
    }

    // The Grey: a storm passing the field today buries the crew
    // (grey/stormEffects.ts decides the overlap, troops/harvest.ts the outcome).
    const hasHarvester = kinds.includes('harvester') || kinds.includes('heavy_harvester')
    const hasSkiff = kinds.includes('skiff') || kinds.includes('dragonfly')
    const hit = hasMapPlace(field.position) && underStorm(world.storms, field.position)
    const burial = resolveBurial(hasHarvester, hasSkiff, hit)

    if (burial.hit) {
      if (burial.casualtyFraction > 0) {
        const lost = Math.max(1, Math.round(group.size * burial.casualtyFraction))
        const result = applyCasualty(world.troopGroups, world.equipment, world.wrecks, group.id, lost)
        world.troopGroups = result.groups
        world.equipment = result.equipment
        world.wrecks = result.wrecks

        const lostText = `A Grey storm buried your crew at ${fieldDisplayName(field.id)}. ${lost} lost.`
        pushEvent('attack', result.outcome === 'shrunk' ? `${lostText} The rest wait for new orders.` : lostText)

        // A crew that has just dug itself out does not carry on working that
        // field — but only the surviving, still-standalone crew: a dissolved
        // crew has no task left to clear, and a merged crew keeps the
        // absorbing crew's own task rather than being force-idled into it.
        if (result.outcome === 'shrunk' && result.survivorId) {
          const survivorIndex = world.troopGroups.findIndex(g => g.id === result.survivorId)
          if (survivorIndex >= 0) {
            world.troopGroups[survivorIndex] = {
              ...world.troopGroups[survivorIndex], task: 'idle', taskTargetId: null,
            }
          }
        }
        continue
      } else {
        pushEvent('attack', `A Grey storm passed over ${fieldDisplayName(field.id)}. Your skiff carried the crew out in time, and they keep working.`)
      }
    }

    // A worked-out field releases its crew rather than silently idling them,
    // so the player is told to reassign instead of quietly earning nothing.
    if (field.remaining <= 0 && group.taskTargetId === field.id) {
      group.task = 'idle'
      group.taskTargetId = null
      pushEvent('glass_shipment_received', `The glass at ${fieldDisplayName(field.id)} is used up. Your crew waits for new orders.`)
    }
  }

  runStormFields()

  // Changeover ticks down after production, so the day a crew is reassigned
  // genuinely costs them a day.
  for (const group of world.troopGroups) {
    if (group.changeoverDaysLeft > 0) group.changeoverDaysLeft -= 1
  }

  if (dayTotal > 0) {
    const scaled = dayTotal * getDifficultyConfig(world.difficulty).playerGlassMultiplier
    world.player.glass += scaled
    pushEvent('glass_shipment_received', `${DAILY_DELIVERY_PREFIX} ${scaled.toFixed(1)} saltglass.`)
  }
}

/** Storm fields fade, and each storm crossing the middle of the map today leaves one. */
function runStormFields(): void {
  const { fields, added } = stormFieldsDay(world.glassFields, world.storms, world.villages, currentDay())
  world.glassFields = fields
  for (const field of added) {
    pushEvent('wreck_task_assigned', `A Grey storm left a new glass field: ${fieldDisplayName(field.id)}. It fades within ${STORM_FIELD_DAYS} days, so send a crew soon.`)
  }
}
