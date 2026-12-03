// src/ui/scene2d/conversationScene.ts
// The 2D conversation view: the location scene the player stands in, with the
// place's own sprite drawn large as a camp backdrop, all dimmed behind the
// DialoguePanel (which React draws on top).

import { drawLocationScene } from './locationScene'
import { drawSprite } from '../sprites/drawSprite'
import { SPRITE_FOR_KIND } from '../sprites/spriteIds'
import type { SceneModeId, WorldState } from '../../types'

const CONVERSATION_MODE: SceneModeId = 'conversation'
const TRAVELING_STATE = 'traveling'

/** How dark the veil over the scene is: 0 leaves it as is, 1 hides it. */
export const CONVERSATION_DIM_ALPHA = 0.55
const DIM_COLOUR = '0, 0, 0'
/** The backdrop sprite's radius, as a share of the canvas's shorter side. */
const BACKDROP_SHARE = 0.3
/** The backdrop's centre height, as a share of the canvas height. */
const BACKDROP_TOP_SHARE = 0.45

/**
 * Whether the dimmed scene shows: in conversation mode at a known place the
 * player has reached. Anywhere else the map stays up, so the veil never stacks
 * over a frame the location scene did not repaint.
 */
export function showsConversationScene(world: WorldState, mode: SceneModeId): boolean {
  return mode === CONVERSATION_MODE
    && world.player.state !== TRAVELING_STATE
    && world.villages.some(v => v.id === world.player.location)
}

/**
 * Draw the location scene and the place's backdrop sprite, then a dark veil
 * over both. The hotspots stay out: they take no clicks here, and the
 * dialogue box would cover the Speak spot.
 */
export function drawConversationScene(canvas: HTMLCanvasElement, world: WorldState): void {
  drawLocationScene(canvas, world, false)
  const ctx = canvas.getContext('2d')
  const here = world.villages.find(v => v.id === world.player.location)
  if (!ctx || !here) return
  const size = Math.min(canvas.width, canvas.height) * BACKDROP_SHARE
  drawSprite(ctx, SPRITE_FOR_KIND[here.kind], canvas.width / 2, canvas.height * BACKDROP_TOP_SHARE, size)
  ctx.fillStyle = `rgba(${DIM_COLOUR}, ${CONVERSATION_DIM_ALPHA})`
  ctx.fillRect(0, 0, canvas.width, canvas.height)
}
