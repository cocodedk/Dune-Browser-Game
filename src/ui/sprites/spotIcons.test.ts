import { describe, it, expect } from 'vitest'
import { GIFT_SPOT, LEAVE_SPOT, PLEDGE_SPOT, TALK_SPOT, TRADE_SPOT } from '../../scene/location/locationDefs'
import { HOTSPOT_RADIUS_PX } from '../scene2d/hotspotHit'
import { palette } from '../theme'
import { iconScale } from './pixelIcon'
import { DEPART_ICON, GIFT_ICON, ICON_COLOURS, ICON_GRID_SIZE, PLEDGE_ICON, SPEAK_ICON } from './spotIconGrids'
import { spriteForSpot } from './spriteIds'

const GRIDS = { GIFT_ICON, SPEAK_ICON, DEPART_ICON, PLEDGE_ICON }
/** The icon at the scene's hotspot radius: 16 grid pixels at 3 canvas pixels each. */
const SCENE_SCALE = 3
/** The ring's line width (placeholders' HOTSPOT_RING_PX): painted pixels stay this far inside its centre line. */
const RING_PX = 2
const CORNERS: Array<[number, number]> = [[0, 0], [1, 0], [0, 1], [1, 1]]

describe('scene spot icons', () => {
  it('maps Gift, Speak, Depart and Pledge to their own sprites, every other spot to the hotspot', () => {
    expect(spriteForSpot(GIFT_SPOT)).toBe('spotGift')
    expect(spriteForSpot(TALK_SPOT)).toBe('spotSpeak')
    expect(spriteForSpot(LEAVE_SPOT)).toBe('spotDepart')
    expect(spriteForSpot(PLEDGE_SPOT)).toBe('spotPledge')
    expect(spriteForSpot(TRADE_SPOT)).toBe('hotspot')
  })

  it('draws every icon on a 16 x 16 grid of known characters', () => {
    for (const [name, grid] of Object.entries(GRIDS)) {
      expect(grid, name).toHaveLength(ICON_GRID_SIZE)
      for (const row of grid) {
        expect(row, name).toHaveLength(ICON_GRID_SIZE)
        for (const ch of row) expect(Object.keys(ICON_COLOURS), name).toContain(ch)
      }
    }
  })

  it('paints only game palette colours', () => {
    const colours: string[] = Object.values(palette)
    for (const colour of Object.values(ICON_COLOURS)) if (colour) expect(colours).toContain(colour)
  })

  it('scales by a whole number, and every painted pixel stays inside the ring', () => {
    const scale = iconScale(HOTSPOT_RADIUS_PX)
    expect(scale).toBe(SCENE_SCALE)
    const centre = ICON_GRID_SIZE / 2
    for (const [name, grid] of Object.entries(GRIDS)) {
      grid.forEach((row, r) => [...row].forEach((ch, c) => {
        if (!ICON_COLOURS[ch]) return
        const far = Math.max(...CORNERS.map(([dx, dy]) => Math.hypot(c + dx - centre, r + dy - centre)))
        expect(far * scale, `${name} row ${r} col ${c}`).toBeLessThanOrEqual(HOTSPOT_RADIUS_PX - RING_PX)
      }))
    }
  })
})
