import { describe, it, expect, vi, afterEach } from 'vitest'
import { EventBus } from '../../EventBus'
import { createInitialState } from '../../game-engine/GameState'
import { LEAVE_SPOT, TALK_SPOT, TRADE_SPOT } from '../../scene/location/locationDefs'
import type { Hotspot } from '../../scene/location/locationDefs'
import { activateHotspot, showsLocationScene, spotsAt } from './locationScene'
import { HOTSPOT_RADIUS_PX, hotspotAtPoint, hotspotToCanvas } from './hotspotHit'

// A wide canvas, so a mix-up between width and height shows.
const WIDTH = 1000
const HEIGHT = 500
const TALK: Hotspot = { id: TALK_SPOT, label: 'Speak', x: 0.5, y: 0.75 }
const LEAVE: Hotspot = { id: LEAVE_SPOT, label: 'Depart', x: 0.5, y: 0.1 }
const SPOTS = [TALK, LEAVE]

afterEach(() => vi.restoreAllMocks())

describe('2D location hotspot hit-test', () => {
  it('returns the hotspot under a point', () => {
    const talk = hotspotToCanvas(TALK, WIDTH, HEIGHT)
    expect(talk).toEqual({ x: 500, y: 125 })
    expect(hotspotAtPoint(SPOTS, talk.x, talk.y, WIDTH, HEIGHT)).toBe(TALK)
    const leave = hotspotToCanvas(LEAVE, WIDTH, HEIGHT)
    expect(hotspotAtPoint(SPOTS, leave.x + HOTSPOT_RADIUS_PX - 1, leave.y, WIDTH, HEIGHT)).toBe(LEAVE)
  })

  it('returns null outside every hotspot', () => {
    const talk = hotspotToCanvas(TALK, WIDTH, HEIGHT)
    expect(hotspotAtPoint(SPOTS, talk.x + HOTSPOT_RADIUS_PX + 1, talk.y, WIDTH, HEIGHT)).toBeNull()
    // Hotspot y counts from the bottom: the mirrored point must miss.
    expect(hotspotAtPoint(SPOTS, talk.x, HEIGHT - talk.y, WIDTH, HEIGHT)).toBeNull()
    expect(hotspotAtPoint([], talk.x, talk.y, WIDTH, HEIGHT)).toBeNull()
  })
})

describe('2D location hotspot actions', () => {
  it('talk asks the engine over the bus', () => {
    const emit = vi.spyOn(EventBus, 'emit')
    const apply = vi.fn()
    activateHotspot(TALK_SPOT, apply)
    expect(emit).toHaveBeenCalledWith('player:talk', {})
    expect(apply).not.toHaveBeenCalled()
  })

  it('leave steps the scene back out', () => {
    const emit = vi.spyOn(EventBus, 'emit')
    const apply = vi.fn()
    activateHotspot(LEAVE_SPOT, apply)
    expect(apply).toHaveBeenCalledWith({ kind: 'ascend' })
    expect(emit).not.toHaveBeenCalled()
  })

  it('trade opens the market', () => {
    const emit = vi.spyOn(EventBus, 'emit')
    const apply = vi.fn()
    activateHotspot(TRADE_SPOT, apply)
    expect(emit).toHaveBeenCalledWith('scene:open_market')
    expect(apply).not.toHaveBeenCalled()
  })

  it('any other spot does nothing', () => {
    const emit = vi.spyOn(EventBus, 'emit')
    const apply = vi.fn()
    activateHotspot('unknown', apply)
    expect(emit).not.toHaveBeenCalled()
    expect(apply).not.toHaveBeenCalled()
  })
})

describe('showsLocationScene', () => {
  it('shows in location mode once the player has arrived', () => {
    const world = createInitialState()
    expect(showsLocationScene(world, 'location')).toBe(true)
    expect(showsLocationScene(world, 'strategic')).toBe(false)
  })

  it('keeps the map up while a skipped flight is still travelling', () => {
    const world = createInitialState()
    world.player.state = 'traveling'
    expect(showsLocationScene(world, 'location')).toBe(false)
  })
})

describe('spotsAt', () => {
  it('offers the spots for where the player stands, ending with leave', () => {
    const world = createInitialState()
    const ids = spotsAt(world).map(s => s.id)
    expect(ids[ids.length - 1]).toBe(LEAVE_SPOT)
  })

  it('offers nothing when the player is nowhere known', () => {
    const world = createInitialState()
    world.player.location = 'nowhere'
    expect(spotsAt(world)).toEqual([])
  })
})
