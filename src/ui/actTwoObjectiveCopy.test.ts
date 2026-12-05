import { describe, it, expect } from 'vitest'
import { ACT_TWO_WHY, actTwoBanner } from './actTwoObjectiveCopy'
import type { ActTwoStep, PlantCrew } from './actTwoObjective'

const AWAY: PlantCrew = { id: 'group_saint_ebba', placeId: 'saint_ebba', place: 'Saint Ebba', size: 40, here: false }
const HERE: PlantCrew = { ...AWAY, here: true }
/** About what one 12px banner line holds at the centre frame's width (actOneObjectiveCopy.test.ts). */
const ONE_LINE_CHARS = 72

const ACT_TWO_STEPS: ActTwoStep[] = [
  { kind: 'short', have: 90, due: 152, dueDay: 60, next: null },
  { kind: 'short', have: 90, due: 152, dueDay: 60, next: { kind: 'buy', glass: 16, price: 40 } },
  { kind: 'buy', glass: 16.2, price: 40 },
  { kind: 'give' },
  { kind: 'plant', crew: AWAY },
  { kind: 'plant', crew: HERE },
  { kind: 'water', water: 9.7, crew: HERE },
  { kind: 'charisma', charisma: 47, due: 45, dueDay: 36 },
  { kind: 'crew' },
  { kind: 'harvest', crew: AWAY, fieldId: 'field_saint_ebba_shallows' },
  { kind: 'harvest', crew: HERE, fieldId: 'field_saint_ebba_shallows' },
]

describe('the act 2 banner wording', () => {
  it('harvest names the prospecting crew and the free field, and points at the crew card', () => {
    const away = actTwoBanner(ACT_TWO_STEPS[9])
    expect(away.title).toBe('Set the crew at Saint Ebba to harvest')
    expect(away.substeps).toEqual([
      'Go to Saint Ebba, then press Saint Ebba Shallows on its crew card.',
      'No crew works Saint Ebba Shallows. Prospecting earns little saltglass.',
    ])
    expect(away.target).toEqual({ kind: 'location', id: 'saint_ebba' })
    expect(away.why).not.toContain('Act 2') // also shown once act 1 is finished
    const here = actTwoBanner(ACT_TWO_STEPS[10])
    expect(here.substeps?.[0]).toBe('In the Crews panel, press Saint Ebba Shallows on the prospecting crew.')
    expect(here.target).toEqual({ kind: 'panel', key: 'crew-panel' })
    expect(here.progress).toBeNull()
  })

  it('short names the shortfall, and the planting step it hides, if any', () => {
    const line = actTwoBanner(ACT_TWO_STEPS[0])
    expect(line.substeps).toEqual(['About 90 of 152 saltglass by day 60.', 'Keep your other crews harvesting, and pay what you can.'])
    expect(line.why).toContain('Paying less than 60% of a tithe costs')
    expect(actTwoBanner(ACT_TWO_STEPS[1]).substeps?.[1]).toBe('Still to do: Buy a bulb cache at Ninefathom.')
  })

  it('buy names the market, the price and the stock, and shows how far the stock is', () => {
    const line = actTwoBanner(ACT_TWO_STEPS[2])
    expect(line.title).toBe('Buy a bulb cache at Ninefathom')
    expect(line.substeps).toEqual(['Go to Ninefathom, press Trade and buy a Bulb cache.', 'It costs 40 saltglass. You have 16.'])
    expect(line.target).toEqual({ kind: 'location', id: 'ninefathom' })
    expect(line.progress).toEqual({ current: 16.2, target: 40 })
  })

  it('give says where the cache is handed out and to whom', () => {
    const line = actTwoBanner(ACT_TWO_STEPS[3])
    expect(line.title).toBe('Give the bulb cache to a crew of 20 or more')
    expect(line.substeps?.[0]).toContain('issue to crew')
    expect(line.target).toEqual({ kind: 'location', id: 'ninefathom' })
  })

  it('plant sends the player to the crew, or to its card once there', () => {
    const away = actTwoBanner(ACT_TWO_STEPS[4])
    expect(away.title).toBe('Set the crew at Saint Ebba to plant')
    expect(away.substeps?.[0]).toBe('Go to Saint Ebba, then press plant on its crew card.')
    expect(away.target).toEqual({ kind: 'location', id: 'saint_ebba' })
    const here = actTwoBanner(ACT_TWO_STEPS[5])
    expect(here.substeps?.[0]).toBe('In the Crews panel, press plant on the crew of 40 at Saint Ebba.')
    expect(here.target).toEqual({ kind: 'panel', key: 'crew-panel' })
  })

  it('water and charisma count toward their goals on the progress row', () => {
    const water = actTwoBanner(ACT_TWO_STEPS[6])
    expect(water.substeps?.[0]).toBe('Water 10 of 30. Keep the crew of 40 at Saint Ebba planting.')
    expect(water.progress).toEqual({ current: 9.7, target: 30 })
    const charisma = actTwoBanner(ACT_TWO_STEPS[7])
    expect(charisma.substeps).toEqual(['45 saltglass due on day 36. Paying it in full adds 5 charisma.', 'Charisma 47 of 50.'])
    expect(charisma.progress).toEqual({ current: 47, target: 50 })
    expect(charisma.target).toEqual({ kind: 'panel', key: 'tithe-ledger' })
  })

  it('with no crew big enough, the banner says how to get one and shows nothing', () => {
    const line = actTwoBanner(ACT_TWO_STEPS[8])
    expect(line.title).toBe('You need a crew of 20 or more to plant')
    expect(line.target).toBeNull()
  })

  it('why names both act 2 goals with their numbers', () => {
    expect(ACT_TWO_WHY).toContain('water 30')
    expect(ACT_TWO_WHY).toContain('charisma is 50')
  })

  it('every step fits the banner: a title, at most two lines, a why, no raw ids', () => {
    for (const step of ACT_TWO_STEPS) {
      const line = actTwoBanner(step)
      expect(line.title.length).toBeGreaterThan(0)
      expect(line.substeps?.length ?? 0).toBeLessThanOrEqual(2)
      expect(line.why.length).toBeGreaterThan(0)
      for (const s of line.substeps ?? []) expect(s.length).toBeLessThanOrEqual(ONE_LINE_CHARS)
      expect([line.title, ...(line.substeps ?? []), line.why].join(' ')).not.toMatch(/_/)
    }
  })
})
