import { describe, it, expect } from 'vitest'
import { hintFor } from './viewHintCopy'
import { is2DView } from './viewFlag'
import type { SceneModeId } from '../types'

const MODES: SceneModeId[] = ['strategic', 'surface', 'location', 'flight', 'conversation']
const CONTROLS_2D_LACKS = /drag|scroll/

describe('hintFor', () => {
  it('never offers drag or scroll in the 2D view', () => {
    for (const mode of MODES) expect(hintFor(mode, true, true)).not.toMatch(CONTROLS_2D_LACKS)
  })

  it('keeps the 3D map hint naming drag and scroll', () => {
    expect(hintFor('strategic', false, true)).toMatch(CONTROLS_2D_LACKS)
  })

  it('drops Esc from a conversation that cannot be closed, in both views', () => {
    expect(hintFor('conversation', true, false)).not.toMatch(/Esc/)
    expect(hintFor('conversation', false, false)).not.toMatch(/Esc/)
    expect(hintFor('conversation', true, true)).toMatch(/Esc/)
  })
})

describe('is2DView', () => {
  it('is the default; only ?view=3d opens the 3D view', () => {
    expect(is2DView('')).toBe(true)
    expect(is2DView('?view=2d')).toBe(true)
    expect(is2DView('?seed=4')).toBe(true)
    expect(is2DView('?view=3d')).toBe(false)
    expect(is2DView('?seed=4&view=3d')).toBe(false)
  })
})
