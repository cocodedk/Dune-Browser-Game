// src/ui/scene2d/conversationScene.ts
// The 2D conversation view: the location scene the player stands in, dimmed,
// behind the DialoguePanel (which React draws on top, portrait unchanged).

import { drawLocationScene } from './locationScene'
import type { SceneModeId, WorldState } from '../../types'

const CONVERSATION_MODE: SceneModeId = 'conversation'
const TRAVELING_STATE = 'traveling'

/** How dark the veil over the scene is: 0 leaves it as is, 1 hides it. */
export const CONVERSATION_DIM_ALPHA = 0.55
const DIM_COLOUR = '0, 0, 0'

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

/** Draw the location scene, then a dark veil over it. */
export function drawConversationScene(canvas: HTMLCanvasElement, world: WorldState): void {
  drawLocationScene(canvas, world)
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.fillStyle = `rgba(${DIM_COLOUR}, ${CONVERSATION_DIM_ALPHA})`
  ctx.fillRect(0, 0, canvas.width, canvas.height)
}
