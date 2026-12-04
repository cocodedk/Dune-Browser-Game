import { describe, it, expect } from 'vitest'
import { markHint } from './mapHover'
import { CREW_HINT, STORM_HINT, fieldHint, routeHint, travellerHint } from './mapHints'
import { placeHint } from './placeHint'
import { UNKNOWN_PLACE_HINT } from './mapLabels'
import { positionToCanvas, type Point } from './positionToCanvas'
import { crewPoint } from './drawWorld'
import { travelMarker } from './travelMarker'
import { knownRoutes } from './mapRoutes'
import { createInitialState } from '../../game-engine/GameState'
import type { Village, WorldState } from '../../types'

const WIDTH = 1600
const HEIGHT = 900
const HOME = 'port_lumen'
const TARGET = 'morrow'
const UNKNOWN = 'pale_cistern'
/** A source-space spot with no place, field or route near it (between the west places and Port Lumen). */
const OPEN_SAND: Point = { x: 260, y: 20 }
const HALF = 0.5

function bare(): WorldState {
  const world = createInitialState()
  world.troopGroups = []
  world.storms = []
  return world
}

const village = (world: WorldState, id: string): Village => world.villages.find(v => v.id === id)!
const hint = (world: WorldState, p: Point) => markHint(world, WIDTH, HEIGHT, p.x, p.y)
const canvasAt = (p: Point) => positionToCanvas(p, WIDTH, HEIGHT)

describe('markHint', () => {
  it('names a known place, says where you are, and keeps an unknown place unnamed', () => {
    const world = bare()
    const morrow = village(world, TARGET)
    expect(hint(world, canvasAt(morrow.position))).toBe(placeHint(morrow, false))
    expect(hint(world, canvasAt(village(world, HOME).position))).toBe(placeHint(village(world, HOME), true))
    expect(hint(world, canvasAt(village(world, UNKNOWN).position))).toBe(UNKNOWN_PLACE_HINT)
  })

  it('names a found glass field over the place it sits near, and says when it is worked out', () => {
    const world = bare()
    const field = world.glassFields.find(f => f.discovered)!
    expect(hint(world, canvasAt(field.position))).toBe(fieldHint(field.id, false))
    field.remaining = 0
    expect(hint(world, canvasAt(field.position))).toBe(fieldHint(field.id, true))
  })

  it('names a crew at the dot the map draws for it', () => {
    const world = bare()
    world.troopGroups = [{
      id: 'crew_a', homeWreckId: HOME, locationId: HOME, size: 30,
      skills: { glass: 30, prospect: 25, military: 20, ecology: 15 },
      morale: 60, task: 'idle', taskTargetId: null, changeoverDaysLeft: 0,
    }]
    const dot = crewPoint({ id: 'crew_a', ...village(world, HOME).position, slot: 0 }, WIDTH, HEIGHT)
    expect(hint(world, dot)).toBe(CREW_HINT)
  })

  it('names the traveller mid-trip, never naming an undiscovered target', () => {
    const world = bare()
    world.player.state = 'traveling'
    world.player.travelTarget = TARGET
    world.player.arrivalTime = world.time + 100
    const marker = canvasAt(travelMarker(world)!)
    expect(hint(world, marker)).toBe(travellerHint(village(world, TARGET)))
    world.player.travelTarget = UNKNOWN
    expect(hint(world, canvasAt(travelMarker(world)!))).toContain('an unknown place')
    expect(hint(world, canvasAt(travelMarker(world)!))).not.toContain(village(world, UNKNOWN).name)
  })

  it('names a route along its line between two known places', () => {
    const world = bare()
    const route = knownRoutes(world.villages)[0]
    const a = village(world, route.from)
    const b = village(world, route.to)
    const mid = { x: (a.position.x + b.position.x) * HALF, y: (a.position.y + b.position.y) * HALF }
    expect(hint(world, canvasAt(mid))).toBe(routeHint(a.name, b.name))
  })

  it('names a Grey storm anywhere in its patch, under the marks drawn over it', () => {
    const world = bare()
    expect(hint(world, canvasAt(OPEN_SAND))).toBeNull()
    world.storms = [{ id: 'storm_1', ...OPEN_SAND, heading: 0 }]
    expect(hint(world, canvasAt(OPEN_SAND))).toBe(STORM_HINT)
    const morrow = village(world, TARGET)
    world.storms = [{ id: 'storm_2', ...morrow.position, heading: 0 }]
    expect(hint(world, canvasAt(morrow.position))).toBe(placeHint(morrow, false))
  })
})

describe('placeHint', () => {
  it('says yours, neutral, or the holding house', () => {
    const world = bare()
    const morrow = village(world, TARGET)
    expect(placeHint(morrow, false)).toBe('The Morrow — held by House Orrin')
    expect(placeHint({ ...morrow, owner: 'pantowns' }, false)).toBe('The Morrow — neutral')
    expect(placeHint({ ...morrow, owner: 'player' }, true)).toBe('The Morrow — yours, and you are here')
  })
})
