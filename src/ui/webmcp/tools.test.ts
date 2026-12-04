import { describe, it, expect, vi, afterEach } from 'vitest'
import { createInitialState } from '../../game-engine/GameState'
import type { DialogueNode } from '../../types'
import { TOOL_NAMES, describePage, listHotspots, listOptions, listPeople, listPlaces, listStorms } from './tools'
import { registerWebMcpTools } from './registerTools'
import { ACTION_TOOL_NAMES } from './actionTools'
import { OPENING_TOOL_NAMES } from './openingTools'
import { TRADE_TOOL_NAME } from './tradeTool'
import { GEAR_TOOL_NAMES } from './gearTools'
import { INITIAL_CHARACTERS } from '../../data/characters'

const keys = (o: object): string[] => Object.keys(o).sort()

const NODE: DialogueNode = {
  id: 'n1', speaker: 'Lord Aurel Orrin', text: 'Sit.',
  choices: [{ id: 'c1', text: 'I will.', nextId: null }],
}

describe('WebMCP tool answers', () => {
  it('describe answers its closed shape', () => {
    const world = createInitialState()
    const answer = describePage(world, 'strategic')
    expect(keys(answer)).toEqual(['act', 'decision', 'mode', 'page', 'playerLocation', 'tools', 'traveling'])
    expect(answer.decision).toBeNull()
    expect(answer.act).toBe('act1')
    expect(answer.mode).toBe('strategic')
    expect(answer.playerLocation?.id).toBe(world.player.location)
    expect(keys(answer.playerLocation!)).toEqual(['id', 'name'])
    expect(answer.tools).toEqual([
      ...Object.values(TOOL_NAMES), ...Object.values(ACTION_TOOL_NAMES), ...Object.values(OPENING_TOOL_NAMES), TRADE_TOOL_NAME,
      ...Object.values(GEAR_TOOL_NAMES),
    ])
  })

  it('people_here lists the ids and names where the player stands, and nobody while under way', () => {
    const world = createInitialState()
    const here = world.villages.find(v => v.id === world.player.location)!
    const people = INITIAL_CHARACTERS.filter(c => c.locationId === here.id).map(c => ({ id: c.id, name: c.name }))
    expect(people.length).toBeGreaterThan(0)
    expect(listPeople(world)).toEqual({ location: { id: here.id, name: here.name }, people })
    world.player.state = 'traveling'
    expect(listPeople(world)).toEqual({ location: null, people: [] })
  })

  it('map_storms lists each storm with id, position and heading, and nothing on a calm map', () => {
    const world = createInitialState()
    expect(listStorms(world)).toEqual({ storms: [] })
    world.storms = [{ id: 'storm_9', x: 133, y: 217, heading: -0.2 }]
    const answer = listStorms(world)
    expect(answer).toEqual({ storms: [{ id: 'storm_9', x: 133, y: 217, heading: -0.2 }] })
    expect(answer.storms[0]).not.toBe(world.storms[0])
  })

  it('map_places lists discovered places only and counts the rest', () => {
    const world = createInitialState()
    const answer = listPlaces(world)
    expect(keys(answer)).toEqual(['places', 'routes', 'undiscovered'])
    const discovered = world.villages.filter(v => v.discovered).length
    expect(answer.places).toHaveLength(discovered)
    expect(answer.undiscovered).toBe(world.villages.length - discovered)
    for (const place of answer.places) expect(keys(place)).toEqual(['here', 'id', 'kind', 'name'])
    expect(answer.places.filter(p => p.here).map(p => p.id)).toEqual([world.player.location])
    const known = new Set(answer.places.map(p => p.id))
    expect(answer.routes.length).toBeGreaterThan(0)
    for (const route of answer.routes) expect(known.has(route.from) && known.has(route.to)).toBe(true)
  })

  it('location_hotspots answers the spots in location mode and nothing elsewhere', () => {
    const world = createInitialState()
    const den = world.villages.find(v => v.kind === 'smuggler_den')!
    world.player.location = den.id
    const answer = listHotspots(world, 'location')
    expect(keys(answer)).toEqual(['available', 'hotspots', 'location', 'mode'])
    expect(answer.available).toBe(true)
    expect(answer.location).toEqual({ id: den.id, name: den.name })
    expect(answer.hotspots.map(h => h.id)).toContain('trade')
    for (const spot of answer.hotspots) expect(keys(spot)).toEqual(['id', 'label'])
    expect(listHotspots(world, 'strategic')).toEqual({ available: false, mode: 'strategic', location: null, hotspots: [] })
  })

  it('conversation_options answers the open line in conversation mode and nothing elsewhere', () => {
    const answer = listOptions(NODE, 'conversation')
    expect(answer).toEqual({
      available: true, mode: 'conversation', speaker: 'Lord Aurel Orrin', text: 'Sit.',
      options: [{ id: 'c1', text: 'I will.' }],
    })
    const closed = { available: false, mode: 'strategic', speaker: null, text: null, options: [] }
    expect(listOptions(NODE, 'strategic')).toEqual(closed)
    expect(listOptions(null, 'conversation')).toEqual({ ...closed, mode: 'conversation' })
  })
})

describe('registerWebMcpTools', () => {
  afterEach(() => { vi.unstubAllGlobals() })

  it('does nothing without document.modelContext', () => {
    vi.stubGlobal('document', {})
    expect(() => registerWebMcpTools(vi.fn())()).not.toThrow()
  })

  it('registers every tool, read tools read-only, even when some are refused, and withdraws them', async () => {
    type Tool = { name: string; annotations: { readOnlyHint: boolean }; execute: () => Promise<unknown> }
    const tools: Tool[] = []
    const signals: AbortSignal[] = []
    // One refusal throws synchronously, one rejects; neither may stop the rest or escape.
    const registerTool = vi.fn((tool: Tool, options: { signal: AbortSignal }): Promise<void> => {
      if (tool.name === TOOL_NAMES.describe) throw new Error('refused')
      if (tool.name === TOOL_NAMES.places) return Promise.reject(new Error('refused'))
      tools.push(tool)
      signals.push(options.signal)
      return Promise.resolve()
    })
    vi.stubGlobal('document', { modelContext: { registerTool } })
    const withdraw = registerWebMcpTools(vi.fn())
    await Promise.resolve()
    const actions: string[] = [
      ...Object.values(ACTION_TOOL_NAMES), ...Object.values(OPENING_TOOL_NAMES), TRADE_TOOL_NAME, ...Object.values(GEAR_TOOL_NAMES),
    ]
    expect(registerTool).toHaveBeenCalledTimes(Object.values(TOOL_NAMES).length + actions.length)
    expect(tools.map(t => t.name)).toEqual([TOOL_NAMES.hotspots, TOOL_NAMES.options, TOOL_NAMES.people, TOOL_NAMES.storms, ...actions])
    for (const [tool] of registerTool.mock.calls) {
      if (actions.includes(tool.name)) continue // executing them would change the world
      expect(tool.annotations.readOnlyHint).toBe(true)
      expect(await tool.execute()).toBeTypeOf('object')
    }
    withdraw()
    expect(signals.every(s => s.aborted)).toBe(true)
  })
})
