// src/ui/webmcp/gearTools.ts
// The WebMCP gift and issue_equipment tools (Saltglass S148), so a play
// script can win a clan and arm a crew without clicking. Each sends the
// command its button sends and reads a refusal first from the same check
// that command runs, in the game's own words. issue_equipment also answers
// the gear and the crews, so the ids it takes come from a tool.

import { EventBus } from '../../EventBus'
import { world } from '../../game-engine/GameState'
import { checkGift } from '../../game-engine/WreckVisitSystem'
import { giftRefusalMessage } from '../../game-engine/wreck/giftRefusal'
import { checkIssue } from '../../game-engine/troops/equipment'
import { issueRefusalMessage } from '../../game-engine/troops/equipmentRefusal'
import type { EquipmentKind, TroopTask } from '../../game-engine/troops/types'
import type { ToolDef } from './registerTools'
import { OK, actionTool, refused, str, text, type ActionAnswer } from './actionTools'

/** The gear tools, by name. */
export const GEAR_TOOL_NAMES = {
  gift: 'gift',
  issue: 'issue_equipment',
} as const

/** One piece of gear the player owns; crewId is null while it sits in store. */
export interface GearItem { id: string; kind: EquipmentKind; crewId: string | null }

/** One crew: where it stands, how many hands, and what it is doing. */
export interface CrewItem { id: string; placeId: string; size: number; task: TroopTask }

/** issue_equipment's answer: ok or refused, plus the gear and the crews. */
export interface IssueAnswer extends ActionAnswer { gear: GearItem[]; crews: CrewItem[] }

/** The owner of a clan's place, the only kind the Gift spot shows at (giftButtonVisibility.ts). */
const CLAN_OWNER = 'clans'
const TRAVELING = 'traveling'

/** Gives one gift of saltglass to the clan where the player stands, as the Gift spot does; never under way or at a place that is not a clan's. */
export function gift(): ActionAnswer {
  const villageId = world.player.location
  if (world.player.state === TRAVELING) return refused(giftRefusalMessage('not-present'))
  if (world.villages.find(v => v.id === villageId)?.owner !== CLAN_OWNER) return refused(giftRefusalMessage('no-wreck'))
  const refusal = checkGift(villageId)
  if (refusal) return refused(giftRefusalMessage(refusal))
  EventBus.emit('player:gift_wreck', { villageId })
  return OK
}

function inventory(): Pick<IssueAnswer, 'gear' | 'crews'> {
  return {
    gear: world.equipment.map(e => ({ id: e.id, kind: e.kind, crewId: e.groupId })),
    crews: world.troopGroups.map(g => ({ id: g.id, placeId: g.locationId, size: g.size, task: g.task })),
  }
}

/** Lists gear and crews; given an equipmentId and a crewId, hands that gear to that crew, as the market's Issue button does. */
export function issueEquipment(input: unknown): IssueAnswer {
  const equipmentId = text(input, 'equipmentId')
  if (equipmentId === '') return { ...OK, ...inventory() }
  const crewId = text(input, 'crewId')
  const item = world.equipment.find(e => e.id === equipmentId)
  const group = world.troopGroups.find(g => g.id === crewId)
  const check = checkIssue(item, crewId === '' ? null : crewId, group)
  if (!check.ok) return { ...refused(issueRefusalMessage(check.reason)), ...inventory() }
  EventBus.emit('player:issue_equipment', { equipmentId, groupId: crewId })
  return { ...OK, ...inventory() }
}

/** The gear tools, ready for registerTools.ts. */
export function gearToolDefs(): ToolDef[] {
  return [
    actionTool(GEAR_TOOL_NAMES.gift,
      'Gives the clan where the player stands one gift of saltglass for more trust, as the Gift spot does. A clan takes only so much per visit; describe shows the pledge once its trust is high enough.',
      {}, gift),
    actionTool(GEAR_TOOL_NAMES.issue,
      'Lists your gear (with the crew carrying each piece, or null in store) and your crews (place, size, task). Given an equipmentId and a crewId, also hands that gear to that crew, as the Issue button does.',
      { equipmentId: str('Optional id of gear in store, from this tool.'), crewId: str('The crew to receive it, from this tool.') },
      issueEquipment),
  ]
}
