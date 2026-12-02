// src/runtime/pickDispatch.ts
// Turns a village pick into its effect. The 3D scene's raycast and the debug
// handle both call this, and the 2D map will too, so a click means the same
// thing wherever it comes from. decideVisit decides; this only dispatches.

import { world } from '../game-engine/GameState'
import { startTravel } from '../game-engine/TravelSystem'
import { startDialogue } from '../game-engine/DialogueSystem'
import { pushEvent } from '../game-engine/EventSystem'
import { EventBus } from '../EventBus'
import { decideVisit } from './VisitPolicy'

/** Dispatch a pick on village `id`: travel, talk, or report, then announce it. */
export function dispatchPick(id: string): void {
  const action = decideVisit(world, id)
  if (action.kind === 'travel') startTravel(action.targetId)
  else if (action.kind === 'dialogue') startDialogue(action.treeId, action.villageId, action.nodeId)
  else if (action.kind === 'event') pushEvent('village_selected', action.message)
  if (action.kind !== 'none') EventBus.emit('village:selected', { villageId: id })
}
