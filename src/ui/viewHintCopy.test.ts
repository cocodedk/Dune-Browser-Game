import { describe, it, expect } from 'vitest'
import { hintFor } from './viewHintCopy'
import type { SceneModeId } from '../types'

const MODES: SceneModeId[] = ['strategic', 'surface', 'location', 'flight', 'conversation']
const CONTROLS_MAP_LACKS = /drag|scroll/

describe('hintFor', () => {
  it('never offers drag or scroll', () => {
    for (const mode of MODES) expect(hintFor(mode, true)).not.toMatch(CONTROLS_MAP_LACKS)
  })

  it('drops Esc from a conversation that cannot be closed', () => {
    expect(hintFor('conversation', false)).not.toMatch(/Esc/)
    expect(hintFor('conversation', true)).toMatch(/Esc/)
  })
})
