// src/game-engine/wreck/pledgeRefusal.test.ts

import { describe, it, expect } from 'vitest'
import { pledgeChainRefusalMessage } from './pledgeRefusal'
import type { PledgeRefusal } from '../WreckSystem'

describe('pledgeChainRefusalMessage', () => {
  it('gives a distinct message per refusal code', () => {
    const reasons: PledgeRefusal[] = [
      'not-present', 'no-wreck', 'not-fremen',
      'already-pledged', 'not-loyal-enough', 'charisma-cap',
    ]
    const messages = reasons.map(pledgeChainRefusalMessage)
    expect(new Set(messages).size).toBe(reasons.length)
  })

  it('delegates the three loyalty-owned codes to loyalty.ts wording', () => {
    expect(pledgeChainRefusalMessage('not-loyal-enough')).toBe('They do not trust you enough yet.')
    expect(pledgeChainRefusalMessage('charisma-cap'))
      .toBe('Your name does not carry far enough to win another clan yet. ' +
        'Pay a tithe in full to gain 5 charisma; each clan that pledges adds 4. ' +
        'Every 10 charisma lets you hold one more clan.')
    expect(pledgeChainRefusalMessage('already-pledged')).toBe('They have already pledged to you.')
  })
})
