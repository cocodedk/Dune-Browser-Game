// src/ui/webmcp/actionTools.ts
// The game page's WebMCP action tools, so a play script can play without
// clicking the canvas. Each one sends the same runtime command its button
// does (a pick through dispatchPick, the rest as EventBus commands that
// CommandWiring routes) and answers { ok, reason }. The command handlers
// return nothing, so a refusal is read first from the same decider the
// command consults, with the player-facing text the game already shows.

import { EventBus } from '../../EventBus'
import { world } from '../../game-engine/GameState'
import { currentNode } from '../../game-engine/DialogueSystem'
import { travelCheckTo } from '../../game-engine/TravelSystem'
import { rejectionMessage } from '../../game-engine/travel/rules'
import { dispatchPick } from '../../runtime/pickDispatch'
import { decideSpeakTo, decideVisit } from '../../runtime/VisitPolicy'
import { visitRefusalMessage } from '../../runtime/visitRefusal'
import { GAME_SPEEDS, clockHeld } from '../../game-engine/pause'
import type { ToolDef } from './registerTools'

/** Every action tool the game page declares, by name. */
export const ACTION_TOOL_NAMES = {
  selectPlace: 'select_place',
  travel: 'travel',
  speak: 'speak',
  choose: 'choose_option',
  speed: 'set_speed',
  pause: 'pause',
  wait: 'wait_for_event',
} as const


/** Refusals no existing command has words for. */
export const NO_CONVERSATION = 'You are not in a conversation.'
export const NO_SUCH_REPLY = 'That reply is not one of the choices.'
export const SPEED_NOT_OFFERED = 'Choose a speed of 1, 2 or 5.'
export const TITHE_HOLDS_CLOCK = 'Time is stopped until you pay the tribute. Pay it with pay_tithe, then set the speed.'
export const CLOCK_HELD = 'Time is stopped right now. Finish the conversation or pay the tithe first.'

/** Every action tool's answer: ok, or refused with the reason the player would read. */
export interface ActionAnswer { ok: boolean; reason: string | null }

export const OK: ActionAnswer = { ok: true, reason: null }
export const refused = (reason: string): ActionAnswer => ({ ok: false, reason })

/** Agent input is unchecked: any non-object becomes {}, any non-string field ''. */
export function field(input: unknown, key: string): unknown {
  return input && typeof input === 'object' && !Array.isArray(input) ? (input as Record<string, unknown>)[key] : undefined
}
export const text = (input: unknown, key: string): string => {
  const value = field(input, key)
  return typeof value === 'string' ? value : ''
}

export function selectPlace(input: unknown): ActionAnswer {
  const id = text(input, 'placeId')
  const action = decideVisit(world, id)
  if (action.kind === 'none') return refused(visitRefusalMessage(action.reason))
  if (action.kind === 'travel') {
    const check = travelCheckTo(id)
    if (!check.ok) return refused(rejectionMessage(check.reason))
  }
  dispatchPick(id)
  return OK
}

export function travel(input: unknown): ActionAnswer {
  const id = text(input, 'placeId')
  const check = travelCheckTo(id)
  if (!check.ok) return refused(rejectionMessage(check.reason))
  EventBus.emit('player:travel', { targetVillageId: id })
  return OK
}

/** Without a personId, speaks to whoever is here, as the Talk spot does. */
export function speak(input: unknown): ActionAnswer {
  if (field(input, 'personId') === undefined) {
    const action = decideVisit(world, world.player.location)
    if (action.kind === 'none') return refused(visitRefusalMessage(action.reason))
    // In the player's own territory Talk only says so; no conversation opens.
    if (action.kind === 'event') return refused(action.message)
    EventBus.emit('player:talk', {})
    return OK
  }
  const characterId = text(input, 'personId')
  const action = decideSpeakTo(world, characterId)
  if (action.kind === 'none') return refused(visitRefusalMessage(action.reason))
  EventBus.emit('player:speak_to', { characterId })
  return OK
}

export function chooseOption(input: unknown): ActionAnswer {
  const node = currentNode()
  if (!node) return refused(NO_CONVERSATION)
  const choiceId = text(input, 'optionId')
  if (!node.choices.some(c => c.id === choiceId)) return refused(NO_SUCH_REPLY)
  EventBus.emit('player:choose', { choiceId })
  return OK
}

/** Sets how fast time runs; like the speed buttons, it also ends a pause. Refused while the tribute decision holds the clock. */
export function setSpeed(input: unknown): ActionAnswer {
  const speed = field(input, 'speed')
  if (typeof speed !== 'number' || !GAME_SPEEDS.includes(speed)) return refused(SPEED_NOT_OFFERED)
  if (world.pendingSettlement !== null) return refused(TITHE_HOLDS_CLOCK)
  EventBus.emit('game:speed', { speed })
  return OK
}

export function pause(): ActionAnswer {
  EventBus.emit('game:pause', { paused: true })
  return OK
}

/** Runs time at top speed until the next event or decision, as the Wait button does. */
export function waitForEvent(): ActionAnswer {
  if (clockHeld(world)) return refused(CLOCK_HELD)
  EventBus.emit('game:wait', {})
  return OK
}

const ACTS = { readOnlyHint: false }
export const str = (description: string) => ({ type: 'string', description })

/** One action tool; `required` names the input fields it cannot do without. */
export function actionTool(
  name: string, description: string, properties: object, run: (input: unknown) => ActionAnswer, required: string[] = [],
): ToolDef {
  const inputSchema = { type: 'object', properties, required }
  return { name, description, inputSchema, annotations: ACTS, execute: async input => run(input) }
}

/** The action tools, ready for registerTools.ts to register beside the read tools. */
export function actionToolDefs(): ToolDef[] {
  return [
    actionTool(ACTION_TOOL_NAMES.selectPlace,
      'Picks a place on the map as a click would: travels there, or, if the player is already there, does what a click there does (usually opens a conversation).',
      { placeId: str('A place id from map_places.') }, selectPlace, ['placeId']),
    actionTool(ACTION_TOOL_NAMES.travel,
      'Starts the journey to a place, as the travel button does.',
      { placeId: str('A place id from map_places.') }, travel, ['placeId']),
    actionTool(ACTION_TOOL_NAMES.speak,
      'Opens a conversation where the player stands, with one person by id or, without an id, with whoever is here.',
      { personId: str('Optional id of a person at this place, from people_here.') }, speak),
    actionTool(ACTION_TOOL_NAMES.choose,
      'Picks one reply in the open conversation, as clicking it does.',
      { optionId: str('An option id from conversation_options.') }, chooseOption, ['optionId']),
    actionTool(ACTION_TOOL_NAMES.speed,
      'Lets game time run at speed 1, 2 or 5, as the speed buttons do; this also ends a pause. Refused while the tribute decision holds the clock.',
      { speed: { type: 'number', enum: GAME_SPEEDS } }, setSpeed, ['speed']),
    actionTool(ACTION_TOOL_NAMES.pause,
      'Pauses game time, as the 0x button does; set_speed resumes it.',
      {}, pause),
    actionTool(ACTION_TOOL_NAMES.wait,
      'Runs game time at top speed until the next event or decision, then back at the speed before, as the Wait button does. Refused while time is stopped for a conversation or the tithe.',
      {}, waitForEvent),
  ]
}
