// src/ui/map2d/modeView.ts
// Per-mode drawing and pointer picking for the 2D canvas. Each view (map,
// location, conversation) has one draw and one pick entry; viewFor chooses
// the view from the world and the scene mode.

import { dispatchPick } from '../../runtime/pickDispatch'
import type { EngineSignal } from '../../scene/SceneModes'
import type { SceneModeId, WorldState } from '../../types'
import { drawMap } from './drawMap'
import { markHint, placeAt } from './mapHover'
import { drawPlayerMarker } from './drawPlayerMarker'
import { activateHotspot, drawLocationScene, showsLocationScene, spotsAt } from '../scene2d/locationScene'
import { hotspotAtPoint } from '../scene2d/hotspotHit'
import { drawConversationScene, showsConversationScene } from '../scene2d/conversationScene'

type ViewId = 'map' | 'location' | 'conversation'

interface ModeView {
  draw(canvas: HTMLCanvasElement, world: WorldState): void
  pick(canvas: HTMLCanvasElement, world: WorldState, x: number, y: number, apply: (signal: EngineSignal) => void): void
}

const VIEWS: Record<ViewId, ModeView> = {
  map: {
    draw(canvas, world) {
      drawMap(canvas, world)
      drawPlayerMarker(canvas, world)
    },
    pick(canvas, world, x, y) {
      const place = placeAt(world.villages, { x, y }, canvas.width, canvas.height)
      if (place) dispatchPick(place.id)
    },
  },
  location: {
    draw: drawLocationScene,
    pick(canvas, world, x, y, apply) {
      const spot = hotspotAtPoint(spotsAt(world), x, y, canvas.width, canvas.height)
      if (spot) activateHotspot(spot.id, apply)
    },
  },
  // A conversation shows the location scene dimmed; its clicks go to the dialogue panel.
  conversation: {
    draw: drawConversationScene,
    pick() {},
  },
}

/** A location shows its own scene, a conversation that scene dimmed; other modes show the map. */
function viewFor(world: WorldState, mode: SceneModeId): ViewId {
  if (showsLocationScene(world, mode)) return 'location'
  if (showsConversationScene(world, mode)) return 'conversation'
  return 'map'
}

/** The map and its markers are hidden behind a location or conversation scene. */
export function mapHidden(world: WorldState, mode: SceneModeId): boolean {
  return viewFor(world, mode) !== 'map'
}

/** Draws the view the world and mode call for. */
export function paint(canvas: HTMLCanvasElement, world: WorldState, mode: SceneModeId): void {
  VIEWS[viewFor(world, mode)].draw(canvas, world)
}

/** The line shown while the pointer is over a mark on the map, else null. */
export function hoverHint(canvas: HTMLCanvasElement, world: WorldState, mode: SceneModeId, x: number, y: number): string | null {
  return mapHidden(world, mode) ? null : markHint(world, canvas.width, canvas.height, x, y)
}

/** Routes a click at canvas point (x, y) to the current view's pick. */
export function pick(
  canvas: HTMLCanvasElement,
  world: WorldState,
  mode: SceneModeId,
  x: number,
  y: number,
  apply: (signal: EngineSignal) => void,
): void {
  VIEWS[viewFor(world, mode)].pick(canvas, world, x, y, apply)
}
