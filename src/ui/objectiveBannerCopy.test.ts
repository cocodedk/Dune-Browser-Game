import { describe, it, expect } from 'vitest'
import { bannerCopy } from './objectiveBannerCopy'
import { OBJECTIVE_COPY, TRUST_MET_COPY } from './objectiveCopy'
import { PLEDGE_THRESHOLD } from '../game-engine/sietch/loyalty'
import type { ObjectiveRecord } from '../game-engine/acts/openingObjectives'
import type { WorldState } from '../types'

const KEEL = 'terns_keel'
const EARN: ObjectiveRecord = {
  id: 'act1.earn_trust', complete: false, progress: null, targetHint: { kind: 'location', id: KEEL },
}

function worldWith(loyalty: number): WorldState {
  return { sietches: [{ villageId: KEEL, pledgedToPlayer: false, fremenWorkers: 0, loyalty }] } as unknown as WorldState
}

describe('bannerCopy', () => {
  it('asks for trust while the clan is below the pledge threshold', () => {
    expect(bannerCopy(EARN, worldWith(PLEDGE_THRESHOLD - 1))).toBe(OBJECTIVE_COPY['act1.earn_trust'])
  })

  it('moves on to the pledge once trust reaches the threshold', () => {
    expect(bannerCopy(EARN, worldWith(PLEDGE_THRESHOLD))).toBe(TRUST_MET_COPY)
  })

  it('leaves every other step on its own wording', () => {
    const ledger: ObjectiveRecord = { ...EARN, id: 'act1.read_ledger', targetHint: { kind: 'panel', key: 'quota-ledger' } }
    expect(bannerCopy(ledger, worldWith(PLEDGE_THRESHOLD))).toBe(OBJECTIVE_COPY['act1.read_ledger'])
  })
})
