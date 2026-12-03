import { describe, it, expect } from 'vitest'
import { placeCoachTag, intersects, COACH_TAG_GAP_PX } from './coachMarkPlacement'

const VIEW = { width: 1000, height: 800 }
const TAG = { width: 100, height: 20 }
const OUTLINE = { top: 300, left: 400, width: 200, height: 40 }

describe('placeCoachTag', () => {
  const LEFT = { top: 300, left: 400 - COACH_TAG_GAP_PX - 100 }
  const ABOVE = { top: 300 - COACH_TAG_GAP_PX - 20, left: 400 }
  const BELOW = { top: 340 + COACH_TAG_GAP_PX, left: 400 }
  const RIGHT = { top: 300, left: 600 + COACH_TAG_GAP_PX }
  const leftBox = { top: 300, left: 250, width: 150, height: 40 }
  const aboveBox = { top: 270, left: 400, width: 200, height: 30 }
  const belowBox = { top: 340, left: 400, width: 200, height: 30 }

  it('puts the tag left of the target, toward the scene, when nothing is in the way', () => {
    expect(placeCoachTag(OUTLINE, TAG, [], VIEW)).toEqual(LEFT)
  })

  it('tries above, then below, then right as each earlier side is taken', () => {
    expect(placeCoachTag(OUTLINE, TAG, [leftBox], VIEW)).toEqual(ABOVE)
    expect(placeCoachTag(OUTLINE, TAG, [leftBox, aboveBox], VIEW)).toEqual(BELOW)
    expect(placeCoachTag(OUTLINE, TAG, [leftBox, aboveBox, belowBox], VIEW)).toEqual(RIGHT)
  })

  it('skips a side that leaves the screen', () => {
    const atLeftEdge = { ...OUTLINE, left: 0 }
    expect(placeCoachTag(atLeftEdge, TAG, [], VIEW)).toEqual({ ...ABOVE, left: 0 })
  })

  it('keeps a left tag level with the visible part of a target scrolled past the top', () => {
    const scrolled = { ...OUTLINE, top: -10 }
    expect(placeCoachTag(scrolled, TAG, [], VIEW)).toEqual({ ...LEFT, top: 0 })
  })

  it('hides (null) when every side covers a control', () => {
    const wall = { top: 0, left: 0, width: 1000, height: 800 }
    expect(placeCoachTag(OUTLINE, TAG, [wall], VIEW)).toBeNull()
  })
})

describe('intersects', () => {
  it('does not count boxes that only touch', () => {
    const a = { top: 0, left: 0, width: 10, height: 10 }
    expect(intersects(a, { top: 10, left: 0, width: 10, height: 10 })).toBe(false)
    expect(intersects(a, { top: 9, left: 9, width: 10, height: 10 })).toBe(true)
  })
})
