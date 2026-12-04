// src/runtime/waitRun.ts
// "Wait until something happens" (Saltglass S143): the clock runs at top
// speed and drops back to the player's own speed on the next event, the
// next decision card (a conversation, the tithe), or the run's end.
//
// Runtime, not UI: CommandWiring's rule is that only this layer writes
// world.speed. The wait is tied to the world it started in, so New or Load
// mid-wait never carries a remembered speed onto a different campaign.

import { EventBus } from '../EventBus'
import { world } from '../game-engine/GameState'
import { WAIT_SPEED, clockHeld } from '../game-engine/pause'
import { DAILY_DELIVERY_PREFIX } from '../game-engine/economy/harvestRun'
import type { GameEvent, WorldState } from '../types'

interface Wait { world: WorldState; playerSpeed: number }

let wait: Wait | null = null

/** Whether a wait is running in the current campaign. */
export function isWaiting(): boolean {
  return wait !== null && wait.world === world
}

/** The daily delivery fires every day a crew works; it is not news. */
export function isRoutineEvent(event: GameEvent): boolean {
  return event.type === 'glass_shipment_received' && event.message.startsWith(DAILY_DELIVERY_PREFIX)
}

function publish(): void {
  EventBus.emit('world:updated', { state: world })
}

/** Starts a wait, unless one runs already or the clock is held. */
export function onWait(): void {
  if (isWaiting() || clockHeld(world)) return
  wait = { world, playerSpeed: world.speed }
  world.speed = WAIT_SPEED
  world.paused = false
  publish()
}

/** Ends the wait; `restore` puts the player's own speed back. */
function endWait(restore: boolean): void {
  const ended = wait
  if (!ended) return
  wait = null
  if (restore && ended.world === world) world.speed = ended.playerSpeed
  publish()
}

const onEvent = ({ event }: { event: GameEvent }): void => {
  if (isWaiting() && !isRoutineEvent(event)) endWait(true)
}

const onUpdate = (): void => {
  if (wait && wait.world !== world) wait = null
  else if (isWaiting() && clockHeld(world)) endWait(true)
}

// The player's own choice ends the wait: a new speed stays as chosen, and
// a pause keeps the speed the player had before the wait.
const onPlayerSpeed = (): void => { wait = null }
const onPlayerPause = (): void => endWait(true)

/** Registers the wait's command and its stop conditions. Returns the unsubscribe. */
export function wireWait(): () => void {
  EventBus.on('game:wait', onWait)
  EventBus.on('event:fired', onEvent)
  EventBus.on('world:updated', onUpdate)
  EventBus.on('game:speed', onPlayerSpeed)
  EventBus.on('game:pause', onPlayerPause)
  return () => {
    EventBus.off('game:wait', onWait)
    EventBus.off('event:fired', onEvent)
    EventBus.off('world:updated', onUpdate)
    EventBus.off('game:speed', onPlayerSpeed)
    EventBus.off('game:pause', onPlayerPause)
    wait = null
  }
}
