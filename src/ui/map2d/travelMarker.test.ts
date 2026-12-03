import { describe, it, expect } from 'vitest'
import { travelMarker } from './travelMarker'
import { createInitialState } from '../../game-engine/GameState'
import { travelDurationFor } from '../../game-engine/travel/rules'
import type { TravelMode } from '../../game-engine/travel/rules'
import type { Village, WorldState } from '../../types'

const ORIGIN_ID = 'port_lumen'
const TARGET_ID = 'morrow'
const START_TIME = 100
const HALF = 0.5
const THOPTER: TravelMode = 'thopter'
const FULL_CONDITION = 100
/** Moves the destination off its authored spot, so a read of the global world shows. */
const DETACHED_SHIFT = 300

function village(world: WorldState, id: string): Village {
  const found = world.villages.find(v => v.id === id)
  if (!found) throw new Error(`village ${id} missing`)
  return found
}

/** A world mid-trip from ORIGIN_ID to TARGET_ID, at `fraction` of the way, timed as startTravel does. */
function travelling(fraction: number, mode: TravelMode = 'foot', world = createInitialState()): WorldState {
  if (mode !== 'foot') {
    world.equipment.push({ id: 'test_vehicle', kind: mode, locationId: null, groupId: null, condition: FULL_CONDITION })
  }
  const duration = travelDurationFor(village(world, ORIGIN_ID), village(world, TARGET_ID), mode)
  world.player.location = ORIGIN_ID
  world.player.state = 'traveling'
  world.player.travelTarget = TARGET_ID
  world.player.arrivalTime = START_TIME + duration
  world.time = START_TIME + duration * fraction
  return world
}

function midpoint(world: WorldState) {
  const from = village(world, ORIGIN_ID).position
  const to = village(world, TARGET_ID).position
  return { x: (from.x + to.x) * HALF, y: (from.y + to.y) * HALF }
}

describe('travelMarker', () => {
  it('sits on the origin at progress 0', () => {
    const world = travelling(0)
    expect(travelMarker(world)).toEqual(village(world, ORIGIN_ID).position)
  })

  it('sits halfway along the route at half progress', () => {
    const world = travelling(HALF)
    const point = travelMarker(world)
    expect(point?.x).toBeCloseTo(midpoint(world).x)
    expect(point?.y).toBeCloseTo(midpoint(world).y)
  })

  it('sits on the destination at progress 1', () => {
    const world = travelling(1)
    expect(travelMarker(world)).toEqual(village(world, TARGET_ID).position)
  })

  it('sits halfway on a thopter trip too, timed at thopter speed', () => {
    const world = travelling(HALF, THOPTER)
    const point = travelMarker(world)
    expect(point?.x).toBeCloseTo(midpoint(world).x)
    expect(point?.y).toBeCloseTo(midpoint(world).y)
  })

  it('reads only the world it is given', () => {
    const detached = createInitialState()
    village(detached, TARGET_ID).position.x += DETACHED_SHIFT
    const world = travelling(HALF, 'foot', detached)
    expect(travelMarker(world)?.x).toBeCloseTo(midpoint(world).x)
  })

  it('sits on the current place when idle', () => {
    const world = createInitialState()
    expect(travelMarker(world)).toEqual(village(world, world.player.location).position)
  })
})
