import { describe, it, expect } from 'vitest'
import { actOneBanner } from './actOneObjectiveCopy'
import type { ActOneStep, ClanToWin } from './actOneObjective'

const CLAN: ClanToWin = { id: 'saint_ebba', name: 'Saint Ebba', trusts: false }
const NO_SKIFF = { skiff: 'none', prospecting: false } as const
/** About what one 12px banner line holds at the centre frame's width. */
const ONE_LINE_CHARS = 72

const STEPS: ActOneStep[] = [
  { kind: 'short', have: 78, due: 100, dueDay: 20, clan: CLAN, find: NO_SKIFF },
  { kind: 'short', have: 78, due: 100, dueDay: 20, clan: null, find: NO_SKIFF },
  { kind: 'tithe', due: 100, dueDay: 20, paid: 1 },
  { kind: 'pledge', clan: { ...CLAN, trusts: true }, pledged: 2 },
  { kind: 'find', find: { skiff: 'issued', prospecting: true }, pledged: 2 },
  { kind: 'find', find: { skiff: 'issued', prospecting: false }, pledged: 0 },
  { kind: 'capped', due: 100, dueDay: 20, pledged: 2, charisma: 28, need: 30 },
]

describe('the Act 1 banner wording', () => {
  it('the one-crew short case names the shortfall and the clan to win', () => {
    const line = actOneBanner(STEPS[0])
    expect(line.substeps?.[0]).toContain('About 78 of 100 saltglass by day 20')
    expect(line.substeps?.[1]).toContain('Go to Saint Ebba')
    expect(line.target).toEqual({ kind: 'location', id: 'saint_ebba' })
  })

  it('short with no clan to win points at finding one, not winning one', () => {
    const line = actOneBanner(STEPS[1])
    expect(line.substeps?.[0]).toContain('Find another clan.')
    expect(line.substeps?.[1]).toContain('Buy a skiff')
  })

  it('an issued skiff is not offered again', () => {
    expect(actOneBanner(STEPS[5]).substeps?.[0]).toBe('Send the crew that has your skiff to prospect.')
  })

  it('a trusting clan is told to pledge, and a prospecting crew to wait', () => {
    expect(actOneBanner(STEPS[3]).substeps?.[0]).toContain('Pledge the clan')
    expect(actOneBanner(STEPS[4]).substeps?.[0]).toContain('Wait until something happens')
    expect(actOneBanner(STEPS[4]).target).toBeNull()
  })

  it('at the charisma cap the banner names the tithe as the way to a third clan', () => {
    const line = actOneBanner(STEPS[6])
    expect(line.title).toBe('Pay the next tithe in full to win a third clan')
    expect(line.substeps).toEqual([
      '100 saltglass due on day 20. Paying it in full adds 5 charisma.',
      'Charisma 28 of 30: at 30, a third clan can pledge.',
    ])
    expect(line.target).toEqual({ kind: 'panel', key: 'tithe-ledger' })
    const far = actOneBanner({ kind: 'capped', due: 100, dueDay: 20, pledged: 2, charisma: 20, need: 30 })
    expect(far.title).toBe('Pay the tithes in full to win a third clan')
  })

  it('every step fits the banner: a title, at most two lines, a why, no raw ids', () => {
    for (const step of STEPS) {
      const line = actOneBanner(step)
      expect(line.title.length).toBeGreaterThan(0)
      expect(line.substeps?.length ?? 0).toBeLessThanOrEqual(2)
      expect(line.why.length).toBeGreaterThan(0)
      for (const s of line.substeps ?? []) expect(s.length).toBeLessThanOrEqual(ONE_LINE_CHARS)
      expect([line.title, ...(line.substeps ?? []), line.why].join(' ')).not.toMatch(/_/)
    }
  })
})
