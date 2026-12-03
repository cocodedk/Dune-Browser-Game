import { describe, it, expect } from 'vitest'
import { placeCoachTag, intersects, COACH_TAG_GAP_PX } from './coachMarkPlacement'

const VIEW = { width: 1000, height: 800 }
const TAG = { width: 100, height: 20 }
const OUTLINE = { top: 300, left: 400, width: 200, height: 40 }

describe('placeCoachTag', () => {
  it('puts the tag above the target when nothing is in the way', () => {
    expect(placeCoachTag(OUTLINE, TAG, [], VIEW)).toEqual({ top: 300 - COACH_TAG_GAP_PX - 20, left: 400 })
  })

  it('moves below when a control sits above', () => {
    const above = { top: 270, left: 400, width: 200, height: 30 }
    expect(placeCoachTag(OUTLINE, TAG, [above], VIEW)).toEqual({ top: 340 + COACH_TAG_GAP_PX, left: 400 })
  })

  it('tries right, then left, when above and below are taken', () => {
    const above = { top: 270, left: 400, width: 200, height: 30 }
    const below = { top: 340, left: 400, width: 200, height: 30 }
    expect(placeCoachTag(OUTLINE, TAG, [above, below], VIEW)).toEqual({ top: 300, left: 600 + COACH_TAG_GAP_PX })
    const right = { top: 300, left: 600, width: 300, height: 40 }
    expect(placeCoachTag(OUTLINE, TAG, [above, below, right], VIEW)).toEqual({ top: 300, left: 400 - COACH_TAG_GAP_PX - 100 })
  })

  it('skips a side that leaves the screen', () => {
    const atTop = { ...OUTLINE, top: 0 }
    expect(placeCoachTag(atTop, TAG, [], VIEW)).toEqual({ top: 40 + COACH_TAG_GAP_PX, left: 400 })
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
