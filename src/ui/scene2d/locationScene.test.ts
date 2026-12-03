import { describe, it, expect, vi, afterEach } from 'vitest'
import { EventBus } from '../../EventBus'
import { createInitialState, setWorld, world as liveWorld } from '../../game-engine/GameState'
import { GIFT_GLASS_COST, PLEDGE_THRESHOLD } from '../../game-engine/wreck/loyalty'
import { GIFT_SPOT, LEAVE_SPOT, PLEDGE_SPOT, TALK_SPOT, TRADE_SPOT } from '../../scene/location/locationDefs'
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

  it('pledge opens the pledge confirm, and gift gives to the clan where the player stands', () => {
    const emit = vi.spyOn(EventBus, 'emit')
    const apply = vi.fn()
    activateHotspot(PLEDGE_SPOT, apply)
    expect(emit).toHaveBeenCalledWith('scene:open_pledge')
    activateHotspot(GIFT_SPOT, apply)
    expect(emit).toHaveBeenCalledWith('player:gift_wreck', { villageId: liveWorld.player.location })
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

describe('spotsAt pledge and gift', () => {
  const CLAN = 'terns_keel'
  /** The live world at the first clan, with its trust and the player's glass set (pledge reads the live world). */
  function atClan(loyalty: number, glass: number): string[] {
    setWorld(createInitialState())
    liveWorld.player.location = CLAN
    liveWorld.player.glass = glass
    liveWorld.wrecks = liveWorld.wrecks.map(w => (w.villageId === CLAN ? { ...w, loyalty } : w))
    return spotsAt(liveWorld).map(s => s.id)
  }

  it('shows Pledge only once the clan trusts the player enough', () => {
    expect(atClan(PLEDGE_THRESHOLD - 1, 0)).not.toContain(PLEDGE_SPOT)
    expect(atClan(PLEDGE_THRESHOLD, 0)).toContain(PLEDGE_SPOT)
  })

  it('shows Gift only while the player can afford one', () => {
    expect(atClan(0, GIFT_GLASS_COST - 1)).not.toContain(GIFT_SPOT)
    expect(atClan(0, GIFT_GLASS_COST)).toContain(GIFT_SPOT)
  })

  it('shows neither away from a clan', () => {
    setWorld(createInitialState())
    const ids = spotsAt(liveWorld).map(s => s.id)
    expect(ids).not.toContain(PLEDGE_SPOT)
    expect(ids).not.toContain(GIFT_SPOT)
  })
})
