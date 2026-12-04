// src/game-engine/sim/agents/actTwoPolicy.ts
// The `actTwo` agent (SA2): the pathfinder's act 1, then a scripted act 2
// that works toward act 3's three conditions (acts/transitions.ts): raids
// repelled, water in a region, and charisma. In act 2 it arms every crew
// with cutlasses, keeps one crew harvesting, drills the rest while the
// ledger still shows the next tithe paid, and once the market sells a bulb
// cache, buys one and sends one crew to plant with it. Anything it has no
// use for falls to keeping pledges; the pathfinder's prospecting stops,
// so its skiff crew takes a role like any other.
//
// A pure policy over VisibleState: it never sees crew skill, water or raid
// counts, so it acts on tasks, gear and the ledger alone.

import { availableStock } from '../../market/market'
import { TEAM_SIZE } from '../../theReturn/theReturn'
import { MIN_TASK_SIZE, type EquipmentKind, type TroopTask } from '../../troops/types'
import { pathfinderAgent, keepPledges } from './pathfinder'
import { fullAvailable, travelToward } from './policyHelpers'
import type { Agent, AgentAction } from './types'
import type { VisibleCrew, VisibleState } from '../visibleTypes'

const ACT_TWO = 'act2'
const SMUGGLER_DEN = 'ninefathom'
const CUTLASSES: EquipmentKind = 'krys'
const BULB_CACHE: EquipmentKind = 'bulb_cache'
/** Glass the ledger must show beyond the next tithe before another crew
 * stops harvesting to drill. A policy choice, not a rule. */
const DRILL_SURPLUS = 40

/** The price of `kind` in the stock the market panel lists, or null while it
 * is not on sale. Standing is not on screen; it only gates act-3 stock, and
 * this policy buys in act 2 alone. */
function priceOf(view: VisibleState, kind: EquipmentKind): number | null {
  const stock = availableStock({ glass: view.player.glass, standing: 0, act: view.act })
  return stock.find(i => i.kind === kind)?.price ?? null
}

/** Whether `cost` can be spent from stock and still leave the next tithe in hand. */
function canSpare(view: VisibleState, cost: number): boolean {
  return view.player.glass >= cost + view.tithe.amountDue
}

function carries(view: VisibleState, crew: VisibleCrew, kind: EquipmentKind): boolean {
  return view.equipment.some(e => e.kind === kind && e.groupId === crew.id)
}

function stored(view: VisibleState, kind: EquipmentKind): string | null {
  return view.equipment.find(e => e.kind === kind && e.groupId === null)?.id ?? null
}

/** Crews big enough to take an order (troops/assign.ts refuses smaller ones). */
function roleCrews(view: VisibleState): VisibleCrew[] {
  return view.crews.filter(c => c.size >= MIN_TASK_SIZE)
}

/** Big enough to work the Return as a team (theReturn.ts counts whole teams). */
function canPlant(crew: VisibleCrew): boolean {
  return crew.size >= TEAM_SIZE
}

/** The crew that plants: one big enough holding a bulb cache, else the last one big enough. */
function planter(view: VisibleState): VisibleCrew | null {
  const crews = roleCrews(view).filter(canPlant)
  return crews.find(c => carries(view, c, BULB_CACHE)) ?? crews[crews.length - 1] ?? null
}

/** A bulb cache someone can still plant with: in stores, or held by a crew
 * big enough. One held by a crew that raids cut down is lost to the policy,
 * since no command takes gear back. */
function hasUsableBulbs(view: VisibleState): boolean {
  return view.equipment.some(e => e.kind === BULB_CACHE &&
    (e.groupId === null || view.crews.some(c => c.id === e.groupId && canPlant(c))))
}

/** Travel to `crew`, then give it `task` (harvest takes the recommended field). */
function order(view: VisibleState, crew: VisibleCrew, task: TroopTask): AgentAction | null {
  const travel = travelToward(view, crew.locationId)
  if (travel) return travel
  if (view.player.location !== crew.locationId) return null
  if (task !== 'harvest') return { kind: 'assign', groupId: crew.id, task, targetId: null }
  const fieldId = view.recommendedFieldId(crew.locationId)
  return fieldId ? { kind: 'assign', groupId: crew.id, task, targetId: fieldId } : null
}

/** Hand stored cutlasses to an unarmed crew and a stored bulb cache to the planter. */
function issueGear(view: VisibleState): AgentAction | null {
  const cutlasses = stored(view, CUTLASSES)
  const unarmed = view.crews.find(c => !carries(view, c, CUTLASSES))
  if (cutlasses && unarmed) return { kind: 'issue', equipmentId: cutlasses, groupId: unarmed.id }
  const bulbs = stored(view, BULB_CACHE)
  const crew = planter(view)
  if (bulbs && crew && !carries(view, crew, BULB_CACHE)) {
    return { kind: 'issue', equipmentId: bulbs, groupId: crew.id }
  }
  return null
}

/** Go to the den and buy `kind` when the ledger can spare its price. */
function buy(view: VisibleState, kind: EquipmentKind): AgentAction | null {
  const price = priceOf(view, kind)
  if (price === null || !canSpare(view, price)) return null
  const travel = travelToward(view, SMUGGLER_DEN)
  if (travel) return travel
  return view.player.location === SMUGGLER_DEN ? { kind: 'buy', equipmentKind: kind } : null
}

/** A bulb cache, once the market sells one, whenever none is usable. */
function buyBulbs(view: VisibleState): AgentAction | null {
  return hasUsableBulbs(view) ? null : buy(view, BULB_CACHE)
}

/** Cutlasses until every crew carries a set. */
function buyCutlasses(view: VisibleState): AgentAction | null {
  const unarmed = view.crews.filter(c => !carries(view, c, CUTLASSES)).length
  const spare = view.equipment.filter(e => e.kind === CUTLASSES && e.groupId === null).length
  return unarmed > spare ? buy(view, CUTLASSES) : null
}

/** The task a role crew should hold: the planter plants once it holds a bulb
 * cache, the first other crew harvests, the rest drill while the ledger allows. */
function wantedTask(view: VisibleState, crew: VisibleCrew, sower: VisibleCrew | null, earner: VisibleCrew | undefined): TroopTask {
  if (crew === sower) return 'ecology'
  if (crew === earner) return 'harvest'
  const { surplus } = view.projection
  const drilling = crew.task === 'train'
  return (drilling && surplus >= 0) || surplus >= DRILL_SURPLUS ? 'train' : 'harvest'
}

/** Give one role crew its wanted task; a crew mid-changeover is left alone. */
function assignRoles(view: VisibleState): AgentAction | null {
  const crews = roleCrews(view)
  const candidate = planter(view)
  const sower = candidate && carries(view, candidate, BULB_CACHE) ? candidate : null
  const earner = crews.find(c => c !== sower)
  for (const crew of crews) {
    if (crew.changeoverDaysLeft > 0) continue
    const task = wantedTask(view, crew, sower, earner)
    if (crew.task === task) continue
    const action = order(view, crew, task)
    if (action) return action
  }
  return null
}

const ACT_TWO_STEPS = [issueGear, buyBulbs, buyCutlasses, assignRoles, keepPledges]

export const actTwoAgent: Agent = {
  name: 'actTwo',
  decide(view: VisibleState): AgentAction | null {
    if (view.pendingSettlement) {
      return { kind: 'settle', amount: fullAvailable(view.pendingSettlement) }
    }
    if (view.act !== ACT_TWO) return pathfinderAgent.decide(view)
    for (const step of ACT_TWO_STEPS) {
      const action = step(view)
      if (action) return action
    }
    return null
  },
}
