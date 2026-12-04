import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { EventBus } from '../../EventBus'
import { world, setWorld, createInitialState } from '../../game-engine/GameState'
import { GIFT_GLASS_COST, GIFT_PER_VISIT_CAP } from '../../game-engine/wreck/loyalty'
import { giftRefusalMessage } from '../../game-engine/wreck/giftRefusal'
import { issueRefusalMessage } from '../../game-engine/troops/equipmentRefusal'
import { GEAR_TOOL_NAMES, gearToolDefs, gift, issueEquipment } from './gearTools'

const keys = (o: object): string[] => Object.keys(o).sort()
const OK = { ok: true, reason: null }
const CLAN = 'saint_ebba'
const SKIFF_ID = 'eq_skiff_t'

describe('WebMCP gear tools', () => {
  let emit: ReturnType<typeof vi.spyOn>
  beforeEach(() => {
    setWorld(createInitialState())
    emit = vi.spyOn(EventBus, 'emit')
  })
  afterEach(() => { emit.mockRestore() })

  it('gift sends player:gift_wreck at a clan and refuses in the game\'s words', () => {
    world.player.location = 'nowhere'
    expect(gift()).toEqual({ ok: false, reason: giftRefusalMessage('no-wreck') })
    world.player.location = 'port_lumen' // has a wreck record, but is no clan's
    expect(gift()).toEqual({ ok: false, reason: giftRefusalMessage('no-wreck') })
    world.player.location = CLAN
    world.player.state = 'traveling'
    expect(gift()).toEqual({ ok: false, reason: giftRefusalMessage('not-present') })
    world.player.state = 'idle'
    world.player.glass = GIFT_GLASS_COST - 1
    expect(gift()).toEqual({ ok: false, reason: giftRefusalMessage('insufficient-glass') })
    world.wrecks = world.wrecks.map(s => (s.villageId === CLAN ? { ...s, giftedThisVisit: GIFT_PER_VISIT_CAP } : s))
    world.player.glass = GIFT_GLASS_COST
    expect(gift()).toEqual({ ok: false, reason: giftRefusalMessage('gift-cap-reached') })
    expect(emit).not.toHaveBeenCalled()
    world.wrecks = world.wrecks.map(s => (s.villageId === CLAN ? { ...s, giftedThisVisit: 0 } : s))
    expect(gift()).toEqual(OK)
    expect(emit).toHaveBeenCalledWith('player:gift_wreck', { villageId: CLAN })
  })

  it('issue_equipment with no input lists gear and crews in a closed shape and sends nothing', () => {
    world.equipment = [{ id: SKIFF_ID, kind: 'skiff', locationId: 'ninefathom', groupId: null, condition: 100 }]
    const answer = issueEquipment(undefined)
    expect(keys(answer)).toEqual(['crews', 'gear', 'ok', 'reason'])
    expect(answer.gear).toEqual([{ id: SKIFF_ID, kind: 'skiff', crewId: null }])
    expect(answer.crews).toHaveLength(world.troopGroups.length)
    for (const crew of answer.crews) expect(keys(crew)).toEqual(['id', 'placeId', 'size', 'task'])
    expect(emit).not.toHaveBeenCalled()
  })

  it('issue_equipment hands stored gear to a crew and refuses a bad pick', () => {
    const crewId = 'crew_t'
    world.troopGroups = [{
      id: crewId, homeWreckId: CLAN, locationId: CLAN, size: 24,
      skills: { glass: 30, prospect: 25, military: 20, ecology: 15 },
      morale: 60, task: 'idle', taskTargetId: null, changeoverDaysLeft: 0,
    }]
    world.equipment = [{ id: SKIFF_ID, kind: 'skiff', locationId: 'ninefathom', groupId: null, condition: 100 }]
    expect(issueEquipment({ equipmentId: 'none', crewId })).toMatchObject({ ok: false, reason: issueRefusalMessage('unknown-equipment') })
    expect(issueEquipment({ equipmentId: SKIFF_ID })).toMatchObject({ ok: false, reason: issueRefusalMessage('no-target') })
    expect(issueEquipment({ equipmentId: SKIFF_ID, crewId: 'nobody' })).toMatchObject({ ok: false, reason: issueRefusalMessage('unknown-crew') })
    expect(emit).not.toHaveBeenCalled()
    expect(issueEquipment({ equipmentId: SKIFF_ID, crewId }).ok).toBe(true)
    expect(emit).toHaveBeenCalledWith('player:issue_equipment', { equipmentId: SKIFF_ID, groupId: crewId })
  })

  it('declares two action tools, neither with a required field', () => {
    const defs = gearToolDefs()
    expect(defs.map(d => d.name)).toEqual(Object.values(GEAR_TOOL_NAMES))
    for (const def of defs) {
      expect(def.annotations.readOnlyHint).toBe(false)
      expect((def.inputSchema as { required: string[] }).required).toEqual([])
    }
  })
})
