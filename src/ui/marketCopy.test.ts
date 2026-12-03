import { describe, it, expect } from 'vitest'
import { buyLabel, marketTitle } from './marketCopy'

describe('market copy', () => {
  it('names the market after its place', () => {
    expect(marketTitle('Ninefathom')).toBe('Ninefathom market')
  })

  it('buy buttons read Buy (price)', () => {
    expect(buyLabel(80)).toBe('Buy (80)')
  })
})
