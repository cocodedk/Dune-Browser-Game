// src/ui/webmcp/registerTools.ts
// Declares the game page's WebMCP read and action tools (document.modelContext), so an
// agent in the visitor's browser can read the map, the location and the
// conversation without scraping the canvas. Silent where the API is missing.
// The read tools never change the world; the action tools (actionTools.ts)
// change it only through the commands the buttons send.

import { EventBus } from '../../EventBus'
import { world } from '../../game-engine/GameState'
import { currentNode } from '../../game-engine/DialogueSystem'
import { INITIAL_MODE_2D } from '../map2d/modeState'
import type { SceneModeId } from '../../types'
import type { EngineSignal } from '../../scene/SceneModes'
import { TOOL_NAMES, describePage, listHotspots, listOptions, listPeople, listPlaces, listStorms } from './tools'
import { actionToolDefs } from './actionTools'
import { openingToolDefs } from './openingTools'
import { tradeToolDef } from './tradeTool'
import { gearToolDefs } from './gearTools'

export interface ToolDef {
  name: string
  description: string
  inputSchema: object
  annotations: { readOnlyHint: boolean }
  execute: (input?: unknown) => Promise<unknown>
}

interface ModelContext {
  registerTool(tool: ToolDef, options: { signal: AbortSignal }): Promise<void>
}

const NO_INPUT = { type: 'object', properties: {} }
const READ_ONLY = { readOnlyHint: true }
const STORMS_DESCRIPTION =
  'Lists the storms on the map, each with its id, position and heading. Position is in map units: x runs from 0 (west edge) to 800 (east edge), y from 0 (top) to 500 (bottom). Heading is the direction of travel in radians from due east; a positive value points south. Storms move east once a day; the list is empty when no storm is on the map.'

function readTool(name: string, description: string, answer: () => unknown): ToolDef {
  return { name, description, inputSchema: NO_INPUT, annotations: READ_ONLY, execute: async () => answer() }
}

/**
 * Registers every tool; the returned function withdraws them. A no-op where
 * the page has no document.modelContext (nearly every visitor today).
 * `apply` steps the 2D scene mode, as the Depart spot does.
 */
export function registerWebMcpTools(apply: (signal: EngineSignal) => void): () => void {
  const registry = (globalThis.document as { modelContext?: ModelContext } | undefined)?.modelContext
  if (!registry) return () => {}

  let mode: SceneModeId = INITIAL_MODE_2D.current
  const onMode = (event: { mode: SceneModeId }): void => { mode = event.mode }
  EventBus.on('scene:mode', onMode)
  const controller = new AbortController()

  const defs = [
    readTool(TOOL_NAMES.describe,
      'Says what the game page shows: the scene mode, the story act (act1 to act4), where the player is, whether they are travelling, the decision waiting on the player (the tribute, a pledge or a first harvest, with the ids to act on it), and the tool names.',
      () => describePage(world, mode)),
    readTool(TOOL_NAMES.places,
      'Lists the discovered places on the map with id, name, kind and whether the player is there, the routes the map draws between them (from and to place ids), plus how many places are still undiscovered.',
      () => listPlaces(world)),
    readTool(TOOL_NAMES.hotspots,
      'In location mode, lists the spots the player can use where they stand (Pledge and Gift only while the game allows them); in any other mode answers available false with an empty list.',
      () => listHotspots(world, mode)),
    readTool(TOOL_NAMES.options,
      'In conversation mode, gives the speaker, their line and the replies the player can pick; in any other mode answers available false.',
      () => listOptions(currentNode(), mode)),
    readTool(TOOL_NAMES.people,
      'Lists the people at the place where the player stands, with the id speak takes and their name; empty while travelling.',
      () => listPeople(world)),
    readTool(TOOL_NAMES.storms,
      STORMS_DESCRIPTION,
      () => listStorms(world)),
    ...actionToolDefs(),
    ...openingToolDefs({ mode: () => mode, apply }),
    tradeToolDef(),
    ...gearToolDefs(),
  ]
  for (const def of defs) {
    // One refusal must not stop the rest, and must never reach the page.
    try {
      registry.registerTool(def, { signal: controller.signal }).catch(() => {})
    } catch {
      // ignored: see above
    }
  }

  return () => {
    controller.abort()
    EventBus.off('scene:mode', onMode)
  }
}
