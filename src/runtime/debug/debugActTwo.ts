// src/runtime/debug/debugActTwo.ts
// Saltglass SA6: window.__DUNE__.startActTwo puts a fresh campaign where a
// real one stands on the day act 2 begins, so the act-2 play spec can follow
// the banner without first playing act 1 (about six minutes). The numbers are
// the actTwo agent's on normal, seed 1 (sim/agents/actTwoReach.test.ts):
// act 2 on day 29, three clans pledged with crews of 40, three tithes paid
// in full, charisma 47, 16 saltglass, the fourth tithe due on day 36.

import { world } from '../../game-engine/GameState'
import { DAY_SECONDS } from '../../game-engine/TimeSystem'
import {
  BRIEFING_COMPLETE_FLAG, LEDGER_READ_FLAG, TRAVEL_TERNS_KEEL_FLAG, EARNED_TRUST_FLAG,
  FIRST_HARVEST_FLAG, OPENING_COMPLETE_FLAG,
} from '../../game-engine/acts/openingObjectives'
import { PAID_IN_FULL_FLAG, TITHE_CYCLE_FLAG } from '../../game-engine/tithe/settlement'
import { BASE_AMOUNTS, CYCLE_DAYS, FIRST_DEADLINE_DAY, baseAmountForCycle } from '../../game-engine/tithe/tithe'
import { ACT1_FULL_TITHES, actNumber } from '../../game-engine/acts/transitions'
import { groupsForPledgedWreck } from '../../data/troopGroups'
import { PLEDGE_THRESHOLD } from '../../game-engine/wreck/loyalty'

const ACT_TWO_DAY = 29
const ACT_TWO_CHARISMA = 47
const ACT_TWO_GLASS = 16
/** The clans the sim has pledged by act 2, each crew on the field it harvests. */
const CLANS: Record<string, string> = {
  terns_keel: 'field_terns_keel_pan',
  saint_ebba: 'field_saint_ebba_shallows',
  old_ballast: 'field_saint_ebba_shallows',
}
/** Found in act 1 on the way: the smuggler's den (the skiff) and the third clan. */
const DISCOVERED = ['ninefathom', 'old_ballast']

/** The opening's objective flags, all done. */
export const OPENING_FLAGS = [BRIEFING_COMPLETE_FLAG, LEDGER_READ_FLAG, TRAVEL_TERNS_KEEL_FLAG,
  EARNED_TRUST_FLAG, FIRST_HARVEST_FLAG, OPENING_COMPLETE_FLAG]

export function startActTwo(): void {
  for (const flag of OPENING_FLAGS) world.flags[flag] = true
  world.flags[TITHE_CYCLE_FLAG] = ACT1_FULL_TITHES
  world.flags[PAID_IN_FULL_FLAG] = ACT1_FULL_TITHES
  world.act = 'act2'
  world.flags['act'] = actNumber('act2')
  world.time = ACT_TWO_DAY * DAY_SECONDS
  world.lastProcessedDay = ACT_TWO_DAY
  world.charisma = ACT_TWO_CHARISMA
  world.player.glass = ACT_TWO_GLASS
  // The campaign's own difficulty, read off the first tithe it set.
  const scale = world.tithe.amount / BASE_AMOUNTS[0]
  world.tithe = {
    ...world.tithe,
    cycleIndex: ACT1_FULL_TITHES,
    nextDueDay: FIRST_DEADLINE_DAY + ACT1_FULL_TITHES * CYCLE_DAYS,
    amount: Math.round(baseAmountForCycle(ACT1_FULL_TITHES) * scale),
  }
  for (const v of world.villages) if (DISCOVERED.includes(v.id)) v.discovered = true
  world.wrecks = world.wrecks.map(w => w.villageId in CLANS
    ? { ...w, pledgedToPlayer: true, loyalty: PLEDGE_THRESHOLD, lastVisitedDay: ACT_TWO_DAY, crewIds: [`group_${w.villageId}`] } : w)
  world.troopGroups = Object.entries(CLANS).map(([id, fieldId]) =>
    ({ ...groupsForPledgedWreck(id, 0), task: 'harvest', taskTargetId: fieldId }))
}
