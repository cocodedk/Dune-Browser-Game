// src/ui/actOneObjective.ts
// Saltglass S143: once the opening is over, the banner names ONE concrete
// next action for Act 1, chosen from state. The owner played one crew only,
// paid the tithes in full while he could, then ran short, and the game
// never told him he needed a second clan. Measured: one crew on Normal pays
// tithe 1 and then falls short; two crews pay every tithe in full.
//
// Order: (0) at the charisma cap with a clan to win, pay a tithe in full
// (S145); (1) the crews will not cover the next tithe, so win another clan;
// (2) pay the tithes in full; (3) pledges toward three; (4) find a hidden
// clan. PURE: reads `world` only, so a fixture never needs the live game.

import type { WorldState } from '../types'
import type { WreckState } from '../game-engine/wreck/types'
import { DAY_SECONDS } from '../game-engine/TimeSystem'
import { daysRemaining, totalDue } from '../game-engine/tithe/tithe'
import { projectIncome } from '../game-engine/tithe/projection'
import { tithesPaidInFull } from '../game-engine/tithe/settlement'
import { pledgedCount } from '../game-engine/wreck/assignTask'
import { CHARISMA_PER_CLAN, PLEDGE_THRESHOLD, maxPledged } from '../game-engine/wreck/loyalty'
import { ACT1_PLEDGES, ACT1_FULL_TITHES } from '../game-engine/acts/transitions'

/** How far the player is toward finding a hidden clan: whether a skiff is
 * owned and whether it is already with a crew. */
export interface FindState { skiff: 'none' | 'unissued' | 'issued'; prospecting: boolean }

/** A clan the player could still win, nearest first. */
export interface ClanToWin { id: string; name: string; trusts: boolean }

export type ActOneStep =
  | { kind: 'short'; have: number; due: number; dueDay: number; clan: ClanToWin | null; find: FindState }
  | { kind: 'tithe'; due: number; dueDay: number; paid: number }
  | { kind: 'pledge'; clan: ClanToWin; pledged: number }
  | { kind: 'find'; find: FindState; pledged: number }
  | { kind: 'capped'; due: number; dueDay: number; pledged: number; charisma: number; need: number }

function distance(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

/** The nearest known clan not yet pledged to the player, or null. */
export function nearestClanToWin(world: WorldState): ClanToWin | null {
  const here = world.villages.find(v => v.id === world.player.location)?.position
  const wrecks = new Map<string, WreckState>(world.wrecks.map(w => [w.villageId, w]))
  const open = world.villages.filter(v =>
    v.discovered && v.owner === 'clans' && wrecks.has(v.id) && !wrecks.get(v.id)!.pledgedToPlayer)
  if (open.length === 0) return null
  const nearest = here
    ? open.reduce((best, v) => distance(here, v.position) < distance(here, best.position) ? v : best)
    : open[0]
  const trust = wrecks.get(nearest.id)!.loyalty ?? 0
  return { id: nearest.id, name: nearest.name, trusts: trust >= PLEDGE_THRESHOLD }
}

function skiffState(world: WorldState): FindState['skiff'] {
  const skiffs = world.equipment.filter(e => e.kind === 'skiff')
  if (skiffs.length === 0) return 'none'
  return skiffs.some(e => e.groupId !== null) ? 'issued' : 'unissued'
}

/**
 * The next Act 1 step, or null outside Act 1, while the tithe card is open
 * (paying is then the only action), or once both of its goals are met.
 */
export function actOneStep(world: WorldState): ActOneStep | null {
  if (world.act !== 'act1' || world.pendingSettlement !== null) return null
  const paid = tithesPaidInFull(world.flags)
  const pledged = pledgedCount(world.wrecks)
  if (paid >= ACT1_FULL_TITHES && pledged >= ACT1_PLEDGES) return null
  const day = Math.floor(world.time / DAY_SECONDS)
  const due = totalDue(world.tithe)
  const dueDay = world.tithe.nextDueDay
  const projection = projectIncome({
    groups: world.troopGroups,
    fields: world.glassFields,
    equipment: world.equipment,
    daysRemaining: daysRemaining(world.tithe, day),
    currentStock: world.player.glass,
    amountDue: due,
  })
  const clan = nearestClanToWin(world)
  const find: FindState = {
    skiff: skiffState(world),
    prospecting: world.troopGroups.some(g => g.task === 'prospect'),
  }
  // S145: at the charisma cap a known clan cannot pledge yet, so winning one
  // is not the next action: a tithe paid in full raises charisma.
  if (clan && pledged < ACT1_PLEDGES && pledged >= maxPledged(world.charisma)) {
    const need = (pledged + 1) * CHARISMA_PER_CLAN
    return { kind: 'capped', due, dueDay, pledged, charisma: world.charisma, need }
  }
  if (!projection.onTrack) return { kind: 'short', have: projection.projectedTotal, due, dueDay, clan, find }

  if (paid < ACT1_FULL_TITHES) return { kind: 'tithe', due, dueDay, paid }

  if (clan) return { kind: 'pledge', clan, pledged }
  return { kind: 'find', find, pledged }
}
