// Saltglass SF3: shared by the specs that check the tile behind a face.

const HEX_CHANNELS = [1, 3, 5]
const HEX_PAIR = 2
const HEX_BASE = 16

/** '#7d6c4d' -> 'rgb(125, 108, 77)', the form getComputedStyle reports. */
export function cssRgb(hex: string): string {
  return `rgb(${HEX_CHANNELS.map(i => parseInt(hex.slice(i, i + HEX_PAIR), HEX_BASE)).join(', ')})`
}
