// src/ui/coachMarkPlacement.ts
// Saltglass S121: the one placement rule every coach mark follows. The
// mark's tag (label + dismiss) goes beside its target, at the first side
// where it overlaps no interactive element and stays on screen; when no
// side is clear the mark hides. Pure, so the rule is unit-testable without
// a DOM — coachMarkDom.ts does the measuring.

export interface Rect { top: number; left: number; width: number; height: number }
export interface Size { width: number; height: number }
export interface Point { top: number; left: number }

/** Space between the outline's edge and the tag. */
export const COACH_TAG_GAP_PX = 2

type Side = (outline: Rect, tag: Size) => Point

/** The sides tried, in order: left, above, below, right. Left comes first
 * (S129): every target sits in the packed command column or a modal, and
 * above or below there the tag landed on a neighbour's plain text (the
 * difficulty readout, a place heading at the window's bottom edge). To the
 * left is the open scene. */
const SIDES: readonly Side[] = [
  // Beside the outline's visible part: a column scrolled down past the
  // target's top keeps the tag at the window's top, still level with it.
  (o, t) => ({ top: Math.min(Math.max(o.top, 0), o.top + o.height - t.height), left: o.left - COACH_TAG_GAP_PX - t.width }),
  (o, t) => ({ top: o.top - COACH_TAG_GAP_PX - t.height, left: o.left }),
  (o) => ({ top: o.top + o.height + COACH_TAG_GAP_PX, left: o.left }),
  (o) => ({ top: o.top, left: o.left + o.width + COACH_TAG_GAP_PX }),
]

/** True when the two boxes share any area (touching edges do not count). */
export function intersects(a: Rect, b: Rect): boolean {
  return a.left < b.left + b.width && b.left < a.left + a.width &&
    a.top < b.top + b.height && b.top < a.top + a.height
}

function onScreen(box: Rect, viewport: Size): boolean {
  return box.left >= 0 && box.top >= 0 &&
    box.left + box.width <= viewport.width && box.top + box.height <= viewport.height
}

/** Where the tag goes beside `outline`, or null when every side covers a
 * control in `obstacles` or leaves the viewport. */
export function placeCoachTag(outline: Rect, tag: Size, obstacles: readonly Rect[], viewport: Size): Point | null {
  for (const side of SIDES) {
    const at = side(outline, tag)
    const box = { ...at, ...tag }
    if (onScreen(box, viewport) && !obstacles.some(o => intersects(box, o))) return at
  }
  return null
}
