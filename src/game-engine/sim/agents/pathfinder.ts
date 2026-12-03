// src/game-engine/sim/agents/pathfinder.ts
// The `pathfinder` agent (S131): the one policy built to leave act 1, so the
// sweep can prove rules that only exist from act 2 on. Act 1 ends on three
// tithes paid in full and three pledged sietches (acts/transitions.ts); only
// two clan sietches start on the map, so the third must be found by a
// prospecting crew, and prospecting needs an ornithopter (troops/assign.ts).
//
// Each decision takes the first step that has something to do: pay the
// tithe in full, put idle crews to work, win and pledge the next clan
// sietch, visit a pledge that is slipping, and — with no clan sietch left
// to pledge — buy an ornithopter, hand it to a crew and send it prospecting.

import { GIFT_SPICE_COST, PLEDGE_THRESHOLD } from '../../sietch/loyalty'
import { MARKET_STOCK } from '../../market/market'
import { CYCLE_DAYS } from '../../quota/quota'
import { MIN_TASK_SIZE } from '../../troops/types'
import {
  canPledgeNow, canGiftNow, pledgeCapacityLeft, fullAvailable, travelToward, bestPledgeTarget,
  threatenedPledges,
} from './policyHelpers'
import type { Agent, AgentAction } from './types'
import type { VisibleCrew, VisibleState } from '../visibleTypes'

const SMUGGLER_DEN = 'ninefathom'
const THOPTER = 'thopter'
const THOPTER_PRICE = MARKET_STOCK.find(i => i.kind === THOPTER)!.price
/** Points above the unpledge line at which a pledged sietch gets a visit
 * (arriving resets its neglect clock). A policy choice, not a rule. */
const THREAT_MARGIN = 10
/** Buy the ornithopter only with at least half a tithe cycle still to run. */
const BUY_WINDOW_DAYS = CYCLE_DAYS / 2

/** Whether `cost` can be spent and the ledger still shows the next tithe paid in full. */
function canSpare(view: VisibleState, cost: number): boolean {
  return view.player.spice >= cost && view.projection.surplus >= cost
}

/** Crews big enough to take an order (troops/assign.ts refuses smaller ones). */
function ableCrews(view: VisibleState): VisibleCrew[] {
  return view.crews.filter(c => c.size >= MIN_TASK_SIZE)
}

function crewWithThopter(view: VisibleState): VisibleCrew | null {
  const issued = view.equipment.find(e => e.kind === THOPTER && e.groupId !== null)
  return issued ? view.crews.find(c => c.id === issued.groupId) ?? null : null
}

/** Order one crew: travel to it, then harvest its recommended field or prospect. */
function orderCrew(view: VisibleState, crew: VisibleCrew, toProspect: boolean): AgentAction | null {
  const travel = travelToward(view, crew.locationId)
  if (travel) return travel
  if (view.player.location !== crew.locationId) return null
  if (toProspect) return { kind: 'assign', groupId: crew.id, task: 'prospect', targetId: null }
  const fieldId = view.recommendedFieldId(crew.locationId)
  return fieldId ? { kind: 'assign', groupId: crew.id, task: 'harvest', targetId: fieldId } : null
}

/** Idle crews harvest; a prospector goes back to harvest once a sietch is found. */
function workCrews(view: VisibleState): AgentAction | null {
  const found = bestPledgeTarget(view) !== null
  const carrier = crewWithThopter(view)
  for (const crew of ableCrews(view)) {
    if (crew.task !== 'idle' && !(found && crew.task === 'prospect')) continue
    const order = orderCrew(view, crew, crew === carrier && !found)
    if (order) return order
  }
  return null
}

/** Travel to the best clan sietch, gift it up to the threshold, pledge it. */
function pledgeTarget(view: VisibleState): AgentAction | null {
  const target = bestPledgeTarget(view)
  if (!target || pledgeCapacityLeft(view) <= 0) return null
  const travel = travelToward(view, target.villageId)
  if (travel) return travel
  if (target.loyalty >= PLEDGE_THRESHOLD) {
    return canPledgeNow(view, target.villageId) ? { kind: 'pledge', villageId: target.villageId } : null
  }
  const affordable = canSpare(view, GIFT_SPICE_COST)
  return canGiftNow(view, target.villageId) && affordable ? { kind: 'gift', villageId: target.villageId } : null
}

/** Visit the weakest slipping pledge (arriving resets its neglect clock) and
 * gift it when the ledger allows. */
function keepPledges(view: VisibleState): AgentAction | null {
  const threatened = threatenedPledges(view, THREAT_MARGIN)
  if (threatened.length === 0) return null
  const weakest = threatened.reduce((a, b) => (b.loyalty < a.loyalty ? b : a))
  const travel = travelToward(view, weakest.villageId)
  if (travel) return travel
  const affordable = canSpare(view, GIFT_SPICE_COST)
  return canGiftNow(view, weakest.villageId) && affordable ? { kind: 'gift', villageId: weakest.villageId } : null
}

/** No clan sietch left to pledge: get an ornithopter onto a crew and prospect. */
function prospect(view: VisibleState): AgentAction | null {
  if (bestPledgeTarget(view)) return null
  const carrier = crewWithThopter(view)
  if (carrier) {
    const working = carrier.task === 'prospect' || carrier.size < MIN_TASK_SIZE
    return working ? null : orderCrew(view, carrier, true)
  }

  const stored = view.equipment.find(e => e.kind === THOPTER && e.groupId === null)
  if (stored) {
    const able = ableCrews(view)
    const crew = able[able.length - 1]
    return crew ? { kind: 'issue', equipmentId: stored.id, groupId: crew.id } : null
  }

  // Bought from stock on hand, early in a cycle: the crew that takes it stops
  // harvesting, so the ledger's projection would overstate what is left, and
  // a purchase just before a deadline leaves the next tithe unfunded.
  const earlyInCycle = view.quota.daysRemaining >= BUY_WINDOW_DAYS
  if (!earlyInCycle || view.player.spice < THOPTER_PRICE + view.quota.amountDue) return null
  const travel = travelToward(view, SMUGGLER_DEN)
  if (travel) return travel
  return view.player.location === SMUGGLER_DEN ? { kind: 'buy', equipmentKind: THOPTER } : null
}

const STEPS = [workCrews, pledgeTarget, keepPledges, prospect]

export const pathfinderAgent: Agent = {
  name: 'pathfinder',
  decide(view: VisibleState): AgentAction | null {
    if (view.pendingSettlement) {
      return { kind: 'settle', amount: fullAvailable(view.pendingSettlement) }
    }
    for (const step of STEPS) {
      const action = step(view)
      if (action) return action
    }
    return null
  },
}
