// src/game-engine/sim/agents/pathfinder.test.ts
// S131: the pathfinder agent leaves act 1 on a fixed seed. Seed 23 is one of
// the published sweep seeds where its prospecting crew finds the third clan
// sietch in time; a change to the order of seeded draws can move that find,
// so a failure here may mean picking a new seed from the sweep report.

import { describe, it, expect } from 'vitest'
import { runAgentCampaign } from './harness'
import { pathfinderAgent } from './pathfinder'
import { CAMPAIGN_THROUGH_DAY } from '../sweep/runOne'

const SEED = 23
const TITHES_TO_LEAVE_ACT_1 = 3

describe('pathfinder agent', () => {
  it('pays three tithes in full, pledges three sietches and reaches act 2', () => {
    let pledgedAtActTwo = 0
    const result = runAgentCampaign(pathfinderAgent, SEED, 'normal', {
      throughDay: CAMPAIGN_THROUGH_DAY,
      onStep: view => {
        if (view.act === 'act2' && pledgedAtActTwo === 0) {
          pledgedAtActTwo = view.sietches.filter(s => s.pledgedToPlayer).length
        }
      },
    })

    expect(result.finalAct).toBe('act2')
    expect(result.settlements.filter(s => s.band === 'full').length).toBeGreaterThanOrEqual(TITHES_TO_LEAVE_ACT_1)
    expect(pledgedAtActTwo).toBeGreaterThanOrEqual(3)
    expect(result.actionCounts.buy).toBe(1)
  })
})
