// src/ui/webmcp/openingTools.ts
// The WebMCP action tools for the rest of the opening: leave a place,
// pledge the clan here, send a crew to a field and pay the tribute. Each
// sends the same command its button does and, like actionTools.ts, reads a
// refusal first from the same check the command runs, with the game's words.

import { EventBus } from '../../EventBus'
import { world } from '../../game-engine/GameState'
import { checkPledgeChain } from '../../game-engine/SietchSystem'
import { pledgeChainRefusalMessage } from '../../game-engine/sietch/pledgeRefusal'
import { checkAssignCrew } from '../../game-engine/commands/assignCrewCommand'
import { assignCrewRefusalMessage } from '../../game-engine/troops/assignCrewRefusal'
import { validateSettleAmount } from '../../game-engine/quota/settlement'
import { settleRefusalMessage } from '../../game-engine/quota/settlementRefusal'
import { LEAVE_SPOT } from '../../scene/location/locationDefs'
import { activateHotspot } from '../scene2d/locationScene'
import type { EngineSignal } from '../../game-render/core/SceneModes'
import type { SceneModeId } from '../../types'
import type { ToolDef } from './registerTools'
import { OK, actionTool, field, refused, str, text, type ActionAnswer } from './actionTools'

/** The opening's action tools, by name. */
export const OPENING_TOOL_NAMES = {
  depart: 'depart',
  pledge: 'pledge',
  orderCrew: 'order_crew',
  payTithe: 'pay_tithe',
} as const

/** The only task order_crew gives: the opening's first order is a harvest. */
export const HARVEST_TASK = 'harvest'
/** The scene mode Depart leaves. */
export const DEPART_MODE: SceneModeId = 'location'
export const NOT_AT_A_PLACE = 'Depart works only when you are inside a place.'

/** What the tools need from the 2D host: the scene mode now, and the mode step the Depart spot takes. */
export interface OpeningHost {
  mode: () => SceneModeId
  apply: (signal: EngineSignal) => void
}

/** Leaves the place, as the Depart spot does. */
export function depart(host: OpeningHost): ActionAnswer {
  if (host.mode() !== DEPART_MODE) return refused(NOT_AT_A_PLACE)
  activateHotspot(LEAVE_SPOT, host.apply)
  return OK
}

/** Pledges the clan where the player stands, as the pledge button does. */
export function pledge(): ActionAnswer {
  const villageId = world.player.location
  const check = checkPledgeChain(villageId)
  if (!check.ok) return refused(pledgeChainRefusalMessage(check.reason))
  EventBus.emit('player:pledge_sietch', { villageId })
  return OK
}

/** Sends a crew to harvest a field, as the crew card's order does. */
export function orderCrew(input: unknown): ActionAnswer {
  const groupId = text(input, 'crewId')
  const targetId = text(input, 'fieldId')
  const refusal = checkAssignCrew(groupId, HARVEST_TASK, targetId)
  if (refusal) return refused(assignCrewRefusalMessage(refusal))
  EventBus.emit('player:assign_crew', { groupId, task: HARVEST_TASK, targetId })
  return OK
}

/** Pays the waiting tribute, as the Settle button does. */
export function payTithe(input: unknown): ActionAnswer {
  const pending = world.pendingSettlement
  if (!pending) return refused(settleRefusalMessage('no-pending-settlement'))
  const raw = field(input, 'amount')
  const amount = typeof raw === 'number' ? raw : Number.NaN
  const refusal = validateSettleAmount(amount, pending)
  if (refusal) return refused(settleRefusalMessage(refusal))
  EventBus.emit('player:settle_tribute', { amount })
  return OK
}

/** The opening's action tools, ready for registerTools.ts. */
export function openingToolDefs(host: OpeningHost): ToolDef[] {
  return [
    actionTool(OPENING_TOOL_NAMES.depart,
      'Leaves the place the player is inside and goes back to the map, as the Depart spot does.',
      {}, () => depart(host)),
    actionTool(OPENING_TOOL_NAMES.pledge,
      'Asks the clan where the player stands to pledge to them, as the pledge button does. describe shows when a pledge is ready.',
      {}, pledge),
    actionTool(OPENING_TOOL_NAMES.orderCrew,
      'Sends one crew to harvest one spice field, as the crew card does. describe gives the ids when a first harvest is ready.',
      { crewId: str('A crew id from describe.'), fieldId: str('A spice field id from describe.') },
      orderCrew, ['crewId', 'fieldId']),
    actionTool(OPENING_TOOL_NAMES.payTithe,
      'Pays the waiting tribute, as the Settle button does. describe shows the decision and the most you can pay.',
      { amount: { type: 'number', description: 'Spice to pay, from 0 up to maxPayable in describe.' } },
      payTithe, ['amount']),
  ]
}
