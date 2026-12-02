import { describe, it, expect } from 'vitest'
import { travelMarker } from './travelMarker'
import { createInitialState } from '../../game-engine/GameState'
import { travelDuration } from '../../game-engine/TravelSystem'
import type { WorldState } from '../../types'

const ORIGIN_ID = 'arrakeen'
const TARGET_ID = 'hagg'
const START_TIME = 100
const HALF = 0.5

function position(world: WorldState, id: string) {
  const village = world.villages.find(v => v.id === id)
  if (!village) throw new Error(`village ${id} missing`)
  return village.position
}

/** A world mid-trip from ORIGIN_ID to TARGET_ID, at `fraction` of the way. */
function travelling(fraction: number): WorldState {
  const world = createInitialState()
  const duration = travelDuration(ORIGIN_ID, TARGET_ID)
  world.player.location = ORIGIN_ID
  world.player.state = 'traveling'
  world.player.travelTarget = TARGET_ID
  world.player.arrivalTime = START_TIME + duration
  world.time = START_TIME + duration * fraction
  return world
}

describe('travelMarker', () => {
  it('sits on the origin at progress 0', () => {
    const world = travelling(0)
    expect(travelMarker(world)).toEqual(position(world, ORIGIN_ID))
  })

  it('sits halfway along the route at half progress', () => {
    const world = travelling(HALF)
    const from = position(world, ORIGIN_ID)
    const to = position(world, TARGET_ID)
    const point = travelMarker(world)
    expect(point?.x).toBeCloseTo((from.x + to.x) * HALF)
    expect(point?.y).toBeCloseTo((from.y + to.y) * HALF)
  })

  it('sits on the destination at progress 1', () => {
    const world = travelling(1)
    expect(travelMarker(world)).toEqual(position(world, TARGET_ID))
  })

  it('sits on the current place when idle', () => {
    const world = createInitialState()
    expect(travelMarker(world)).toEqual(position(world, world.player.location))
  })
})
