import { describe, it, expect } from 'vitest'
import { LABEL_FILL, LABEL_HALO, SALT_WHITE } from './mapStyle'

/** WCAG's enhanced (AAA) contrast for normal text. */
const AAA_CONTRAST = 7
const HEX_RADIX = 16
const CHANNEL_MAX = 255

/** WCAG relative luminance of a #rrggbb colour. */
function luminance(hex: string): number {
  const channels = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), HEX_RADIX) / CHANNEL_MAX)
  const [r, g, b] = channels.map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

describe('2D map label colours', () => {
  it('label letters stand out from the sand and from their halo', () => {
    expect(contrast(LABEL_FILL, SALT_WHITE)).toBeGreaterThanOrEqual(AAA_CONTRAST)
    expect(contrast(LABEL_FILL, LABEL_HALO)).toBeGreaterThanOrEqual(AAA_CONTRAST)
  })
})
