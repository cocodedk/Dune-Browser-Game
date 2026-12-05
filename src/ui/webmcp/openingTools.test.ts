import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { EventBus } from '../../EventBus'
import { world, setWorld, createInitialState } from '../../game-engine/GameState'
import { buildPendingSettlement } from '../../game-engine/tithe/settlement'
import type { TroopGroup } from '../../game-engine/troops/types'
import { describePage } from './tools'
import {
  HARVEST_TASK, NOT_AT_A_PLACE, OPENING_TOOL_NAMES, PLANT_TASK, PROSPECT_TASK, TASK_NOT_OFFERED, depart, openingToolDefs, orderCrew, payTithe, pledge,
} from './openingTools'

const OK = { ok: true, reason: null }
const RED_WALL = 'terns_keel'
const CREW_ID = 'group_red_wall_wreck'

/** The player at the first clan with its loyalty set (centreGuidance.test.ts's fixture). */
function atRedWall(loyalty: number): void {
  world.player.location = RED_WALL
  world.wrecks = world.wrecks.map(s => (s.villageId === RED_WALL ? { ...s, loyalty } : s))
}

const idleCrew = (): TroopGroup => ({
  id: CREW_ID, homeWreckId: RED_WALL, locationId: RED_WALL, size: 24,
  skills: { glass: 30, prospect: 25, military: 20, ecology: 15 },
  morale: 60, task: 'idle', taskTargetId: null, changeoverDaysLeft: 0,
})

describe('WebMCP opening tools', () => {
  let emit: ReturnType<typeof vi.spyOn>
  beforeEach(() => {
    setWorld(createInitialState())
    emit = vi.spyOn(EventBus, 'emit')
  })
  afterEach(() => { emit.mockRestore() })

  it('depart takes the Depart step in a location and refuses anywhere else', () => {
    const apply = vi.fn()
    expect(depart({ mode: () => 'strategic', apply })).toEqual({ ok: false, reason: NOT_AT_A_PLACE })
    expect(apply).not.toHaveBeenCalled()
    expect(depart({ mode: () => 'location', apply })).toEqual(OK)
    expect(apply).toHaveBeenCalledWith({ kind: 'ascend' })
  })

  it('pledge sends player:pledge_wreck for the clan here, and refuses with the pledge words', () => {
    expect(pledge()).toEqual({ ok: false, reason: 'This place is not clan ground, so you cannot pledge it.' })
    atRedWall(60)
    expect(describePage(world, 'location').decision).toEqual({ kind: 'pledge', placeId: RED_WALL, name: "The Tern's Keel" })
    expect(pledge()).toEqual(OK)
    expect(emit).toHaveBeenCalledWith('player:pledge_wreck', { villageId: RED_WALL })
    expect(emit).toHaveBeenCalledTimes(1)
  })

  it('order_crew sends a harvest order for the ids describe offers, and refuses an unknown crew', () => {
    atRedWall(60)
    world.wrecks = world.wrecks.map(s => (s.villageId === RED_WALL ? { ...s, pledgedToPlayer: true } : s))
    world.troopGroups = [idleCrew()]
    const decision = describePage(world, 'location').decision
    if (decision?.kind !== 'first_harvest') throw new Error('no first harvest offered')
    expect(decision.crewId).toBe(CREW_ID)
    expect(orderCrew({ crewId: 'nobody', fieldId: decision.fieldId })).toEqual({ ok: false, reason: 'That crew no longer exists.' })
    expect(orderCrew({ crewId: CREW_ID, fieldId: decision.fieldId })).toEqual(OK)
    expect(emit).toHaveBeenCalledWith('player:assign_crew', { groupId: CREW_ID, task: HARVEST_TASK, targetId: decision.fieldId })
    expect(emit).toHaveBeenCalledTimes(1)
    // Walked away from the crew: order_crew would refuse, so describe offers nothing.
    world.player.location = world.villages.find(v => v.id !== RED_WALL)!.id
    expect(orderCrew({ crewId: CREW_ID, fieldId: decision.fieldId }).ok).toBe(false)
    expect(describePage(world, 'strategic').decision).toBeNull()
  })

  it('order_crew sends a crew with a skiff to prospect, and refuses one without or an unknown task', () => {
    atRedWall(60)
    world.troopGroups = [idleCrew()]
    expect(orderCrew({ crewId: CREW_ID, task: PROSPECT_TASK })).toMatchObject({ ok: false, reason: expect.stringMatching(/skiff/) })
    expect(orderCrew({ crewId: CREW_ID, task: 'raid' })).toEqual({ ok: false, reason: TASK_NOT_OFFERED })
    world.equipment = [{ id: 'eq_skiff_t', kind: 'skiff', locationId: null, groupId: CREW_ID, condition: 100 }]
    expect(orderCrew({ crewId: CREW_ID, task: PROSPECT_TASK })).toEqual(OK)
    expect(emit).toHaveBeenCalledWith('player:assign_crew', { groupId: CREW_ID, task: PROSPECT_TASK, targetId: null })
    expect(emit).toHaveBeenCalledTimes(1)
  })

  it('order_crew sends a crew to plant where it stands, as the plant button does, and only once', () => {
    atRedWall(60)
    world.troopGroups = [idleCrew()]
    expect(orderCrew({ crewId: CREW_ID, task: PLANT_TASK })).toEqual(OK)
    expect(emit).toHaveBeenCalledWith('player:assign_crew', { groupId: CREW_ID, task: PLANT_TASK, targetId: null })
    world.troopGroups = [{ ...idleCrew(), task: PLANT_TASK }]
    expect(orderCrew({ crewId: CREW_ID, task: PLANT_TASK })).toEqual({ ok: false, reason: 'They are already at that work.' })
    expect(emit).toHaveBeenCalledTimes(1)
  })

  it('pay_tithe sends player:settle_tribute for a legal amount only, and describe shows the decision', () => {
    expect(payTithe({ amount: 1 })).toEqual({ ok: false, reason: 'No tithe is waiting to be paid.' })
    world.pendingSettlement = buildPendingSettlement(world.tithe, world.player.glass)
    const pending = world.pendingSettlement
    expect(describePage(world, 'location').decision).toEqual({
      kind: 'tithe', due: pending.amountDue, stock: pending.stock,
      minimum: pending.minPartialPayment, maxPayable: pending.legalRange.max,
    })
    expect(payTithe({ amount: pending.legalRange.max + 1 })).toEqual({ ok: false, reason: 'You do not have that much saltglass to send.' })
    expect(payTithe({ amount: '5' })).toEqual({ ok: false, reason: 'The amount must be zero or more.' })
    expect(payTithe({ amount: pending.legalRange.max })).toEqual(OK)
    expect(emit).toHaveBeenCalledWith('player:settle_tribute', { amount: pending.legalRange.max })
    expect(emit).toHaveBeenCalledTimes(1)
  })

  it('declares one tool per name, none read-only, with its required fields', async () => {
    const defs = openingToolDefs({ mode: () => 'strategic', apply: vi.fn() })
    expect(defs.map(d => d.name)).toEqual(Object.values(OPENING_TOOL_NAMES))
    const required = Object.fromEntries(defs.map(d => [d.name, (d.inputSchema as { required: string[] }).required]))
    expect(required).toEqual({ depart: [], pledge: [], order_crew: ['crewId'], pay_tithe: ['amount'] })
    for (const def of defs) {
      expect(def.annotations.readOnlyHint).toBe(false)
      expect(Object.keys(await def.execute({}) as object).sort()).toEqual(['ok', 'reason'])
    }
  })
})
