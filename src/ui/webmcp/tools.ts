// src/ui/webmcp/tools.ts
// What each WebMCP read tool answers, from the world, the scene mode and
// the open dialogue node (describe's pledge check reads the live world). registerTools.ts wires them to the
// page; nothing here touches the DOM or changes the world.

import { hotspotsFor } from '../../scene/location/locationDefs'
import { INITIAL_CHARACTERS } from '../../data/characters'
import { residentsAt } from '../../game-engine/dialogue/residents'
import type { DialogueNode, SceneModeId, WorldState } from '../../types'
import { livePrompt } from '../centreGuidance'
import { checkAssignCrew } from '../../game-engine/commands/assignCrewCommand'
import { HARVEST_TASK } from './openingTools'
import { ACTION_TOOL_NAMES } from './actionTools'
import { OPENING_TOOL_NAMES } from './openingTools'
import { knownRoutes, type Route } from '../map2d/mapRoutes'

/** Every read tool the game page declares, by name. */
export const TOOL_NAMES = {
  describe: 'describe',
  places: 'map_places',
  hotspots: 'location_hotspots',
  options: 'conversation_options',
  people: 'people_here',
  storms: 'map_storms',
} as const

/** The mode each per-mode tool answers in; outside it the tool says it is not available. */
export const HOTSPOTS_MODE: SceneModeId = 'location'
export const OPTIONS_MODE: SceneModeId = 'conversation'

export interface PlaceRef { id: string; name: string }

/**
 * The decision waiting on the player: the tribute (it holds the clock until
 * paid), else the pledge or first harvest the centre card offers, else null.
 */
export type Decision =
  | { kind: 'tithe'; due: number; stock: number; minimum: number; maxPayable: number }
  | { kind: 'pledge'; placeId: string; name: string }
  | { kind: 'first_harvest'; crewId: string; fieldId: string; fieldName: string }

export interface DescribeAnswer {
  page: string
  mode: SceneModeId
  playerLocation: PlaceRef | null
  traveling: boolean
  decision: Decision | null
  tools: string[]
}

export interface PeopleAnswer {
  location: PlaceRef | null
  people: { id: string; name: string }[]
}

export interface PlacesAnswer {
  places: { id: string; name: string; kind: string; here: boolean }[]
  /** The routes the map draws between discovered places (mapRoutes.ts). */
  routes: Route[]
  undiscovered: number
}

export interface StormsAnswer {
  storms: { id: string; x: number; y: number; heading: number }[]
}

export interface HotspotsAnswer {
  available: boolean
  mode: SceneModeId
  location: PlaceRef | null
  hotspots: { id: string; label: string }[]
}

export interface OptionsAnswer {
  available: boolean
  mode: SceneModeId
  speaker: string | null
  text: string | null
  options: { id: string; text: string }[]
}

/** One line on what the page is, for the describe tool. */
export const PAGE_SUMMARY =
  'Dune Browser Game: a strategy game drawn as a plain 2D map of the salt flats; the scene mode says what the player is looking at.'

function playerPlace(world: WorldState): PlaceRef | null {
  const here = world.villages.find(v => v.id === world.player.location)
  return here ? { id: here.id, name: here.name } : null
}

/**
 * The waiting decision; livePrompt is the same answer the centre card shows.
 * A first harvest is offered only when order_crew would accept it (the card
 * also shows a crew the player has walked away from). The pledge check reads
 * the live world singleton, as centreGuidance.ts notes, not the argument.
 */
export function pendingDecision(world: WorldState): Decision | null {
  const tithe = world.pendingSettlement
  if (tithe) {
    return {
      kind: 'tithe', due: tithe.amountDue, stock: tithe.stock,
      minimum: tithe.minPartialPayment, maxPayable: tithe.legalRange.max,
    }
  }
  const prompt = livePrompt(world)
  if (!prompt) return null
  if (prompt.kind === 'pledge') return { kind: 'pledge', placeId: prompt.villageId, name: prompt.name }
  if (checkAssignCrew(prompt.groupId, HARVEST_TASK, prompt.fieldId)) return null
  return { kind: 'first_harvest', crewId: prompt.groupId, fieldId: prompt.fieldId, fieldName: prompt.fieldName }
}

export function describePage(world: WorldState, mode: SceneModeId): DescribeAnswer {
  return {
    page: PAGE_SUMMARY,
    mode,
    playerLocation: playerPlace(world),
    traveling: world.player.state === 'traveling',
    decision: pendingDecision(world),
    tools: [...Object.values(TOOL_NAMES), ...Object.values(ACTION_TOOL_NAMES), ...Object.values(OPENING_TOOL_NAMES)],
  }
}

/** Who the player can speak to where they stand, by id; nobody while under way. */
export function listPeople(world: WorldState): PeopleAnswer {
  const here = playerPlace(world)
  if (!here || world.player.state === 'traveling') return { location: null, people: [] }
  return { location: here, people: residentsAt(INITIAL_CHARACTERS, here.id).map(c => ({ id: c.id, name: c.name })) }
}

/** Discovered places by name and the routes between them; undiscovered ones only as a count, as the map hides their names. */
export function listPlaces(world: WorldState): PlacesAnswer {
  const known = world.villages.filter(v => v.discovered)
  return {
    places: known.map(v => ({ id: v.id, name: v.name, kind: v.kind, here: v.id === world.player.location })),
    routes: knownRoutes(world.villages),
    undiscovered: world.villages.length - known.length,
  }
}

/** Every Grey storm on the map: id, map position and heading, as the map draws them. */
export function listStorms(world: WorldState): StormsAnswer {
  return { storms: world.storms.map(s => ({ id: s.id, x: s.x, y: s.y, heading: s.heading })) }
}

/** The spots offered where the player stands, the same list the 3D location scene shows. */
export function listHotspots(world: WorldState, mode: SceneModeId): HotspotsAnswer {
  const here = world.villages.find(v => v.id === world.player.location)
  if (mode !== HOTSPOTS_MODE || !here) {
    return { available: false, mode, location: null, hotspots: [] }
  }
  const hasSpeaker = INITIAL_CHARACTERS.some(c => c.locationId === here.id)
  return {
    available: true,
    mode,
    location: { id: here.id, name: here.name },
    hotspots: hotspotsFor(here.kind, hasSpeaker).map(s => ({ id: s.id, label: s.label })),
  }
}

/** The open conversation line and the replies the player can pick. */
export function listOptions(node: DialogueNode | null, mode: SceneModeId): OptionsAnswer {
  if (mode !== OPTIONS_MODE || !node) {
    return { available: false, mode, speaker: null, text: null, options: [] }
  }
  return {
    available: true,
    mode,
    speaker: node.speaker,
    text: node.text,
    options: node.choices.map(c => ({ id: c.id, text: c.text })),
  }
}
