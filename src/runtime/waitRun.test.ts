import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { EventBus } from '../EventBus'
import { world, setWorld, createInitialState } from '../game-engine/GameState'
import { BRIEFING_COMPLETE_FLAG } from '../game-engine/acts/openingObjectives'
import { WAIT_SPEED } from '../game-engine/pause'
import { DAILY_DELIVERY_PREFIX } from '../game-engine/economy/harvestRun'
import { buildPendingSettlement } from '../game-engine/tithe/settlement'
import { wireCommands } from './CommandWiring'
import { isWaiting } from './waitRun'
import type { GameEvent, GameEventType } from '../types'

const PLAYER_SPEED = 2

function event(type: GameEventType, message: string): GameEvent {
  return { id: 'evt-test', type, message, timestamp: world.time }
}

function fire(type: GameEventType, message: string): void {
  EventBus.emit('event:fired', { event: event(type, message) })
}

describe('Wait until something happens', () => {
  let unwire: () => void

  beforeEach(() => {
    setWorld(createInitialState())
    world.flags[BRIEFING_COMPLETE_FLAG] = true
    world.speed = PLAYER_SPEED
    unwire = wireCommands()
  })
  afterEach(() => unwire())

  it('runs the clock at top speed, ending a manual pause', () => {
    world.paused = true
    EventBus.emit('game:wait', {})
    expect(isWaiting()).toBe(true)
    expect(world.speed).toBe(WAIT_SPEED)
    expect(world.paused).toBe(false)
  })

  it('drops back to the player speed on the next event', () => {
    EventBus.emit('game:wait', {})
    fire('travel_complete', 'Arrived at Port Lumen.')
    expect(isWaiting()).toBe(false)
    expect(world.speed).toBe(PLAYER_SPEED)
  })

  it('keeps waiting through the daily delivery', () => {
    EventBus.emit('game:wait', {})
    fire('glass_shipment_received', `${DAILY_DELIVERY_PREFIX} 9.0 saltglass.`)
    expect(isWaiting()).toBe(true)
    fire('glass_shipment_received', 'The glass at the field is used up. Your crew waits for new orders.')
    expect(isWaiting()).toBe(false)
  })

  it('drops back when a decision card holds the clock', () => {
    EventBus.emit('game:wait', {})
    world.pendingSettlement = buildPendingSettlement(world.tithe, world.player.glass)
    EventBus.emit('world:updated', { state: world })
    expect(isWaiting()).toBe(false)
    expect(world.speed).toBe(PLAYER_SPEED)
  })

  it('does not start while the clock is held', () => {
    world.pendingSettlement = buildPendingSettlement(world.tithe, world.player.glass)
    EventBus.emit('game:wait', {})
    expect(isWaiting()).toBe(false)
    expect(world.speed).toBe(PLAYER_SPEED)
  })

  it('a speed the player picks during the wait ends it and stays', () => {
    EventBus.emit('game:wait', {})
    EventBus.emit('game:speed', { speed: 1 })
    expect(isWaiting()).toBe(false)
    expect(world.speed).toBe(1)
  })

  it('a pause during the wait ends it with the player speed kept', () => {
    EventBus.emit('game:wait', {})
    EventBus.emit('game:pause', { paused: true })
    expect(isWaiting()).toBe(false)
    expect(world.paused).toBe(true)
    expect(world.speed).toBe(PLAYER_SPEED)
  })

  it('a new campaign drops the wait without touching the new world', () => {
    EventBus.emit('game:wait', {})
    const fresh = createInitialState()
    setWorld(fresh)
    EventBus.emit('world:updated', { state: fresh })
    expect(isWaiting()).toBe(false)
    expect(fresh.speed).toBe(createInitialState().speed)
  })
})
