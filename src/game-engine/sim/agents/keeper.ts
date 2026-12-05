// src/game-engine/sim/agents/keeper.ts
// The `keeper` agent (SKEEP): the actTwo agent until the built game ends
// (acts/builtEnd.ts), then a player who keeps playing: each harvesting crew
// moves to the field with the most glass left that no other harvester
// holds, once that field has well over what its own field has. The SA8b
// probe's policy (#178), kept to the harvest move.

import { createActTwoAgent } from './actTwoPolicy'
import { keepPledges } from './pathfinder'
import { travelToward } from './policyHelpers'
import type { Agent, AgentAction } from './types'
import { MIN_TASK_SIZE, type TroopTask } from '../../troops/types'
import type { VisibleField, VisibleState } from '../visibleTypes'

/** A crew moves only when the better field holds this many times what its
 * own field has left: a move costs a changeover day. */
const MOVE_RATIO = 1.5
/** Crews put to the fields once the game is finished: the planter too, since
 * the water goal is already met, and a crew left idle (a storm burial idles
 * a shrunk crew, economy/harvestRun.ts). Only a harvester weighs MOVE_RATIO:
 * the others have no field to compare. */
const WORKERS: readonly TroopTask[] = ['harvest', 'ecology', 'idle']

/** The field with the most left among `fields`, or null. */
function fullest(fields: readonly VisibleField[]): VisibleField | null {
  return fields.reduce<VisibleField | null>((best, f) => (best && best.remaining >= f.remaining ? best : f), null)
}

/** Travel to a harvester and move it to a fuller field, if one is worth it. */
function moveToFullest(view: VisibleState): AgentAction | null {
  const left = (id: string | null) => view.fields.find(f => f.id === id)?.remaining ?? 0
  for (const crew of view.crews) {
    if (!WORKERS.includes(crew.task) || crew.changeoverDaysLeft > 0 || crew.size < MIN_TASK_SIZE) continue
    const held = new Set(view.crews.filter(c => c !== crew && c.task === 'harvest').map(c => c.taskTargetId))
    const best = fullest(view.fields.filter(f => !held.has(f.id)))
    if (!best || best.id === crew.taskTargetId) continue
    if (crew.task === 'harvest' && best.remaining <= left(crew.taskTargetId) * MOVE_RATIO) continue
    const travel = travelToward(view, crew.locationId)
    if (travel) return travel
    if (view.player.location !== crew.locationId) return null
    return { kind: 'assign', groupId: crew.id, task: 'harvest', targetId: best.id }
  }
  return null
}

/** Stateful like the actTwo agent it wraps: build one per run, or reuse
 * one, which starts fresh in act 1. */
export function createKeeperAgent(): Agent {
  const actTwo = createActTwoAgent()
  return {
    name: 'keeper',
    decide(view: VisibleState): AgentAction | null {
      if (view.pendingSettlement || !view.builtEnd) return actTwo.decide(view)
      return moveToFullest(view) ?? keepPledges(view)
    },
  }
}
