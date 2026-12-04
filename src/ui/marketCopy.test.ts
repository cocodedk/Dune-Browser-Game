import { describe, it, expect } from 'vitest'
import { buyLabel, marketTitle, shortOfTitheLine } from './marketCopy'

describe('market copy', () => {
  it('names the market after its place', () => {
    expect(marketTitle('Ninefathom')).toBe('Ninefathom market')
  })

  it('buy buttons read Buy (price)', () => {
    expect(buyLabel(80)).toBe('Buy (80)')
  })

  it('says how short a buy leaves you against the next tithe', () => {
    // The owner's case: 110 held, harvester 100, 90 due in 4 days.
    expect(shortOfTitheLine(90 - (110 - 100), 4)).toBe('Buying this leaves you 80 short of the tithe due in 4 days.')
    expect(shortOfTitheLine(0.2, 1)).toBe('Buying this leaves you 1 short of the tithe due in 1 day.')
    expect(shortOfTitheLine(5, 0)).toBe('Buying this leaves you 5 short of the tithe due today.')
  })

  it('says nothing when the glass left still covers the tithe', () => {
    expect(shortOfTitheLine(0, 4)).toBeNull()
    expect(shortOfTitheLine(-10, 4)).toBeNull()
  })
})
