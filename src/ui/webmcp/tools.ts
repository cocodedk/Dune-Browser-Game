// src/ui/webmcp/tools.ts
// What each WebMCP read tool answers, as pure functions of the world, the
// scene mode and the open dialogue node. registerTools.ts wires them to the
// page; nothing here touches the DOM or changes the world.

import { hotspotsFor } from '../../game-render/modes/location/locationDefs'
import { INITIAL_CHARACTERS } from '../../data/characters'
import type { DialogueNode, SceneModeId, WorldState } from '../../types'
import { ACTION_TOOL_NAMES } from './actionTools'

/** Every read tool the game page declares, by name. */
export const TOOL_NAMES = {
  describe: 'describe',
  places: 'map_places',
  hotspots: 'location_hotspots',
  options: 'conversation_options',
} as const

/** The mode each per-mode tool answers in; outside it the tool says it is not available. */
export const HOTSPOTS_MODE: SceneModeId = 'location'
export const OPTIONS_MODE: SceneModeId = 'conversation'

export interface PlaceRef { id: string; name: string }

export interface DescribeAnswer {
  page: string
  mode: SceneModeId
  playerLocation: PlaceRef | null
  traveling: boolean
  tools: string[]
}

export interface PlacesAnswer {
  places: { id: string; name: string; kind: string; here: boolean }[]
  undiscovered: number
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
  'Dune Browser Game: a strategy game drawn as a plain 2D map of Arrakis; the scene mode says what the player is looking at.'

function playerPlace(world: WorldState): PlaceRef | null {
  const here = world.villages.find(v => v.id === world.player.location)
  return here ? { id: here.id, name: here.name } : null
}

export function describePage(world: WorldState, mode: SceneModeId): DescribeAnswer {
  return {
    page: PAGE_SUMMARY,
    mode,
    playerLocation: playerPlace(world),
    traveling: world.player.state === 'traveling',
    tools: [...Object.values(TOOL_NAMES), ...Object.values(ACTION_TOOL_NAMES)],
  }
}

/** Discovered places by name; undiscovered ones only as a count, as the map hides their names. */
export function listPlaces(world: WorldState): PlacesAnswer {
  const known = world.villages.filter(v => v.discovered)
  return {
    places: known.map(v => ({ id: v.id, name: v.name, kind: v.kind, here: v.id === world.player.location })),
    undiscovered: world.villages.length - known.length,
  }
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
