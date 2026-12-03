// src/ui/coachMarkDom.ts
// The DOM reads behind a coach mark (S121): the target's box — none when the
// target is disabled, so a mark never points at a control the player cannot
// use — and the boxes of every interactive element the tag must not cover.

import { findCoachAnchor, COACH_OUTLINE_PAD_PX } from './coachAnchor'
import type { Rect, Size } from './coachMarkPlacement'

/** What counts as a control a coach mark's tag must leave uncovered. */
const INTERACTIVE = 'button, input, select, textarea, a[href], [role="button"]'
/** A target the player cannot use gets no mark. */
const DISABLED = ':disabled, [aria-disabled="true"]'

function boxOf(el: Element): Rect {
  const r = el.getBoundingClientRect()
  return { top: r.top, left: r.left, width: r.width, height: r.height }
}

/** The outline's box around the `data-coach` target, or null when it is
 * absent or disabled. */
export function measureOutline(key: string): Rect | null {
  const el = findCoachAnchor(key)
  if (!el || el.matches(DISABLED)) return null
  const r = boxOf(el)
  return {
    top: r.top - COACH_OUTLINE_PAD_PX,
    left: r.left - COACH_OUTLINE_PAD_PX,
    width: r.width + 2 * COACH_OUTLINE_PAD_PX,
    height: r.height + 2 * COACH_OUTLINE_PAD_PX,
  }
}

/** Every visible interactive element's box, except those inside `own`
 * (the mark itself). */
export function controlBoxes(own: Element | null): Rect[] {
  return [...document.querySelectorAll(INTERACTIVE)]
    .filter(el => !own?.contains(el))
    .map(boxOf)
    .filter(r => r.width > 0 && r.height > 0)
}

export function sizeOf(el: Element): Size {
  const r = el.getBoundingClientRect()
  return { width: r.width, height: r.height }
}

export function viewportSize(): Size {
  return { width: document.documentElement.clientWidth, height: document.documentElement.clientHeight }
}
