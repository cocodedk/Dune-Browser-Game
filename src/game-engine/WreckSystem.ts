// src/game-engine/WreckSystem.ts
// Handler module: mutates world.wrecks in response to player commands
// and emits game events. Analogous to TravelSystem.ts.
//
// assignPlayerWreckTask/stopPlayerWreckTask (the legacy threshold task
// system's WreckSystem wrappers) were removed in WP02e — see
// legacy-authority-inventory.md category 2. Crews (the assign-crew command,
// commands/assignCrewCommand.ts) are the sole production authority now.

import { world } from './GameState'
import { CHARISMA_PER_PLEDGE, checkPledge, type PledgeRefusal as LoyaltyRefusal } from './wreck/loyalty'
import { readLoyaltyState } from './wreck/loyaltyState'
import { pushEvent } from './EventSystem'
import { pledgedCount } from './wreck/assignTask'
import { groupsForPledgedWreck } from '../data/troopGroups'
import { ok, fail, type CommandOutcome } from './commands/outcome'
import type { VillageId } from '../types'

/**
 * Every reason the atomic five-step pledge chain refuses
 * (docs/PRD/game-completion/02-runtime-consolidation.md "Wrecks and
 * loyalty"). 'not-present'/'no-wreck'/'not-fremen' come from this chain's
 * own steps 1-2; 'already-pledged'/'not-loyal-enough'/'charisma-cap' are
 * wreck/loyalty.ts's checkPledge, run wholesale as step 3's authored rule
 * rather than reimplemented here.
 */
export type PledgeRefusal =
  | 'not-present' | 'no-wreck' | 'not-fremen' | LoyaltyRefusal

/**
 * Read-only precondition check for the five-step pledge chain, against live
 * `world` state. Steps run in the chain's literal order and stop at the
 * first failure: step 1 (presence) is checked before step 2 even asks
 * whether a wreck record exists at villageId, so a villageId that fails
 * both reports 'not-present' — you cannot be "present" somewhere with no
 * wreck either. Nothing permits a remote pledge (02's step 1, "never a
 * remote pledge").
 */
export function checkPledgeChain(villageId: VillageId): CommandOutcome<'ok', PledgeRefusal> {
  // Step 1: physically present.
  if (world.player.location !== villageId) return fail('not-present')

  // Step 2: Fremen wreck, not already pledged.
  const wreck = world.wrecks.find(s => s.villageId === villageId)
  if (!wreck) return fail('no-wreck')
  const village = world.villages.find(v => v.id === villageId)
  if (!village || village.owner !== 'clans') return fail('not-fremen')
  if (wreck.pledgedToPlayer) return fail('already-pledged')

  // Step 3: loyalty, charisma capacity, current pledge count — the authored
  // rule (wreck/loyalty.ts's checkPledge), unmodified.
  const check = checkPledge(readLoyaltyState(wreck), world.charisma, pledgedCount(world.wrecks))
  if (!check.ok) return fail(check.reason)

  return ok('ok')
}

/**
 * Run the atomic five-step pledge chain for villageId (02 "Wrecks and
 * loyalty", steps 4-5). A refusal (checkPledgeChain) mutates nothing. A
 * success: marks the wreck pledged, awards CHARISMA_PER_PLEDGE exactly
 * once, creates exactly one crew sized from the wreck's fremenWorkers
 * (data/troopGroups.ts's groupsForPledgedWreck) with a stable id derived
 * from villageId — never a counter — attaches that id to wreck.crewIds,
 * and publishes ONE event.
 *
 * Win-back: a wreck that decayed out of its pledge (wreck/loyalty.ts's
 * decayLoyalty, wired at the day boundary) can be re-pledged once its
 * loyalty recovers. Because the crew id is deterministic
 * (`group_<villageId>`), a second pledge of the same wreck would otherwise
 * manufacture a second crew — exactly what 02's "Crew lifecycle" forbids
 * ("population or page reload cannot silently manufacture one"). The crew
 * is created only when no crew with that id exists yet; a surviving one is
 * re-attached to wreck.crewIds instead.
 */
export function pledgePlayerWreck(villageId: VillageId): void {
  if (!checkPledgeChain(villageId).ok) return

  const wreckIndex = world.wrecks.findIndex(s => s.villageId === villageId)
  const wreck = world.wrecks[wreckIndex]
  const village = world.villages.find(v => v.id === villageId)!

  const existingCrew = world.troopGroups.find(g => g.id === `group_${villageId}`)
  const crew = existingCrew ?? groupsForPledgedWreck(villageId, wreck.fremenWorkers)
  if (!existingCrew) {
    world.troopGroups = [...world.troopGroups, crew]
  }

  world.wrecks = world.wrecks.map((s, i) =>
    i === wreckIndex
      ? { ...s, pledgedToPlayer: true, crewIds: [...new Set([...(s.crewIds ?? []), crew.id])] }
      : s,
  )

  world.charisma += CHARISMA_PER_PLEDGE
  pushEvent(
    'wreck_pledged',
    `The clan at ${village.name} pledges its loyalty to you.`,
  )
}
