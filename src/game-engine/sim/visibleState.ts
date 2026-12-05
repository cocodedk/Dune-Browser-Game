// src/game-engine/sim/visibleState.ts
// The runner's player-visible read surface (07-balance-playtest-and-release
// .md "Runtime-faithful simulator": the runner "may... Read the same
// projections exposed to the player" and "may not... Read hidden future
// random outcomes when selecting a command").
//
// Every field here is something a real UI panel already renders or a real
// player already sees — see each field's own citation in visibleTypes.ts —
// never a raw `world` read. `world.rng` is deliberately absent: the seed is config, not
// policy input, and no panel shows the RNG cursor. A caller that genuinely
// needs to instrument `world` directly (this module's own test suite, the
// determinism guard) imports GameState itself, the same way every other
// engine-level test in this codebase already does — visibleState() is the
// boundary for a *policy*, not a ban on `world` for test code.

import { world } from '../GameState'
import { currentDay } from '../TimeSystem'
import { totalDue, daysRemaining } from '../tithe/tithe'
import { projectIncome } from '../tithe/projection'
import { travelCheckTo } from '../TravelSystem'
import { currentNode } from '../DialogueSystem'
import { activeOpeningObjective } from '../acts/openingObjectives'
import { recommendedField } from '../troops/harvestRecommendation'
import { builtEndReached } from '../acts/builtEnd'
import type { VisibleState, VisibleDialogue } from './visibleTypes'

/** The player-visible view of the live singleton `world` — see module header. */
export function visibleState(): VisibleState {
  const due = totalDue(world.tithe)
  const day = currentDay()

  return {
    day,
    act: world.act,
    player: {
      location: world.player.location,
      state: world.player.state,
      glass: world.player.glass,
      charisma: world.charisma,
    },
    activeObjective: activeOpeningObjective(world),
    pendingSettlement: world.pendingSettlement,
    projection: projectIncome({
      groups: world.troopGroups,
      fields: world.glassFields,
      equipment: world.equipment,
      daysRemaining: daysRemaining(world.tithe, day),
      currentStock: world.player.glass,
      amountDue: due,
    }),
    tithe: {
      patience: world.tithe.patience,
      arrears: world.tithe.arrears,
      amountDue: due,
      daysRemaining: daysRemaining(world.tithe, day),
    },
    equipment: world.equipment.map(e => ({ id: e.id, kind: e.kind, groupId: e.groupId })),
    crews: world.troopGroups.map(g => ({
      id: g.id,
      homeWreckId: g.homeWreckId,
      locationId: g.locationId,
      size: g.size,
      task: g.task,
      taskTargetId: g.taskTargetId,
      morale: g.morale,
      changeoverDaysLeft: g.changeoverDaysLeft,
    })),
    wrecks: world.wrecks.map(s => ({
      villageId: s.villageId,
      owner: world.villages.find(v => v.id === s.villageId)?.owner ?? 'pantowns',
      pledgedToPlayer: s.pledgedToPlayer,
      // wreck/loyaltyState.ts's own default for an unmigrated/fixture
      // WreckState with no loyalty field yet.
      loyalty: s.loyalty ?? 0,
      giftedThisVisit: s.giftedThisVisit ?? 0,
    })),
    dialogue: visibleDialogue(),
    travelCheck: travelCheckTo,
    discoveredVillageIds: world.villages.filter(v => v.discovered).map(v => v.id),
    recommendedFieldId: locationId => {
      const village = world.villages.find(v => v.id === locationId)
      if (!village) return null
      return recommendedField(village.position, world.glassFields)?.id ?? null
    },
    fields: world.glassFields.filter(f => f.discovered && f.remaining > 0).map(f => ({ id: f.id, remaining: f.remaining })),
    builtEnd: builtEndReached(world.flags),
  }
}

function visibleDialogue(): VisibleDialogue | null {
  if (!world.dialogue) return null
  const node = currentNode()
  if (!node) return null
  return {
    treeId: world.dialogue.treeId,
    speaker: node.speaker,
    text: node.text,
    choices: node.choices.map(c => ({ id: c.id, text: c.text })),
  }
}
