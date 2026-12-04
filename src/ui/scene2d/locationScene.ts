// src/ui/scene2d/locationScene.ts
// The 2D location scene: a placeholder backdrop in the place's mood colours
// (locationDefs' dioramaFor) and one round target per hotspot. Drawing and
// hit-testing share hotspotToCanvas, so a click lands where a spot is drawn.
// Talk asks the engine over the bus, trade opens the market (MarketPanel.tsx),
// pledge opens the pledge confirm (ScenePledgeConfirm.tsx), gift gives as the
// side panel's button does; leave steps the scene mode back out.

import { EventBus } from '../../EventBus'
import { INITIAL_CHARACTERS } from '../../data/characters'
import { world as liveWorld } from '../../game-engine/GameState'
import { checkPledgeChain } from '../../game-engine/WreckSystem'
import {
  dioramaFor, hotspotsFor, GIFT_SPOT, LEAVE_SPOT, PLEDGE_SPOT, TALK_SPOT, TRADE_SPOT,
} from '../../scene/location/locationDefs'
import type { Hotspot } from '../../scene/location/locationDefs'
import type { EngineSignal } from '../../scene/SceneModes'
import { HOTSPOT_RADIUS_PX, hotspotToCanvas } from './hotspotHit'
import type { SceneModeId, WorldState } from '../../types'
import { palette } from '../theme'
import { drawSprite } from '../sprites/drawSprite'
import { spriteForSpot } from '../sprites/spriteIds'
import { giftButtonVisible } from '../giftButtonVisibility'

const LOCATION_MODE: SceneModeId = 'location'
const TRAVELING_STATE = 'traveling'

/** The floor's height, as a share of the canvas height. */
const FLOOR_SHARE = 0.22
/** One side wall's width at full enclosure, as a share of the canvas width. */
const WALL_SHARE = 0.25
const TITLE_FONT = '600 22px system-ui, sans-serif'
const TITLE_TOP_PX = 36
const LABEL_FONT = '600 14px system-ui, sans-serif'
const LABEL_GAP_PX = 8

/**
 * Whether the location scene shows. A skipped flight enters location mode
 * while the engine is still travelling (skip is view-only), so the map stays
 * up until the player has really arrived.
 */
export function showsLocationScene(world: WorldState, mode: SceneModeId): boolean {
  return mode === LOCATION_MODE && world.player.state !== TRAVELING_STATE
}

/**
 * The hotspots where the player stands; empty when they are nowhere known.
 * Pledge and Gift use the side panel's own rules: checkPledgeChain (which
 * reads the live world, as the panel does) and giftButtonVisible.
 */
export function spotsAt(world: WorldState): Hotspot[] {
  const here = world.villages.find(v => v.id === world.player.location)
  if (!here) return []
  const hasSpeaker = INITIAL_CHARACTERS.some(c => c.locationId === here.id)
  const wreck = world.wrecks.find(w => w.villageId === here.id) ?? null
  return hotspotsFor(here.kind, hasSpeaker, {
    pledge: checkPledgeChain(here.id).ok,
    gift: giftButtonVisible({ villageOwner: here.owner, wreck, playerIsHere: true, playerGlass: world.player.glass }),
  })
}

/** What a hotspot does: talk asks the engine, trade opens the market, pledge opens its confirm, gift gives, leave steps out. */
export function activateHotspot(id: string, apply: (signal: EngineSignal) => void): void {
  if (id === TALK_SPOT) EventBus.emit('player:talk', {})
  else if (id === TRADE_SPOT) EventBus.emit('scene:open_market')
  else if (id === PLEDGE_SPOT) EventBus.emit('scene:open_pledge')
  else if (id === GIFT_SPOT) EventBus.emit('player:gift_wreck', { villageId: liveWorld.player.location })
  else if (id === LEAVE_SPOT) apply({ kind: 'ascend' })
}

/**
 * Draw the scene for the place the player stands in. `withHotspots` false
 * leaves the targets out, for the conversation view, where they do nothing.
 */
export function drawLocationScene(canvas: HTMLCanvasElement, world: WorldState, withHotspots = true): void {
  const ctx = canvas.getContext('2d')
  const here = world.villages.find(v => v.id === world.player.location)
  if (!ctx || !here) return
  const { width, height } = canvas
  const def = dioramaFor(here.kind)

  const sky = ctx.createLinearGradient(0, 0, 0, height)
  sky.addColorStop(0, def.skyTop)
  sky.addColorStop(1, def.skyBottom)
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, width, height)

  // Walls close in as the place is more enclosed; the floor is always there.
  const wall = width * WALL_SHARE * def.enclosure
  ctx.fillStyle = def.massing
  ctx.fillRect(0, 0, wall, height)
  ctx.fillRect(width - wall, 0, wall, height)
  ctx.fillRect(0, height * (1 - FLOOR_SHARE), width, height * FLOOR_SHARE)

  ctx.textAlign = 'center'
  ctx.textBaseline = 'top'
  ctx.font = TITLE_FONT
  ctx.fillStyle = palette.text
  ctx.fillText(here.name, width / 2, TITLE_TOP_PX)

  if (!withHotspots) return
  ctx.font = LABEL_FONT
  for (const spot of spotsAt(world)) {
    const p = hotspotToCanvas(spot, width, height)
    drawSprite(ctx, spriteForSpot(spot.id), p.x, p.y, HOTSPOT_RADIUS_PX)
    ctx.fillStyle = palette.text
    ctx.fillText(spot.label, p.x, p.y + HOTSPOT_RADIUS_PX + LABEL_GAP_PX)
  }
}
