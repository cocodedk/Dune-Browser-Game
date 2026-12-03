// src/ui/CoachMark.tsx
// The single guidance overlay (03-opening-experience.md "Guidance
// behavior", all five rules):
//
// 1. Targets exactly one control, never blocks the rest of the screen —
//    the outline and tag are `pointerEvents: 'none'`, no backdrop; only the
//    small ✕ takes clicks.
// 2. Disappears when the player performs the action, not a timer — the
//    mark is DERIVED from `activeOpeningObjective(world)` every render, so
//    the instant the objective advances (the real signal) the key changes
//    or disappears with it. No setTimeout anywhere in this file.
// 3. Dismissable per mark, stored in localSettings — the × calls
//    dismissMark(key); isMarkDismissed(key) hides it on every render after.
// 4. Re-enabling guidance resumes at the current unmet step — localSettings'
//    setGuidanceEnabled(true) clears every dismissal; this component just
//    reads that state fresh each render, no cache of its own to invalidate.
// 5. Always carries a text label (coachMarkCopy.ts) — never color/animation
//    alone.
//
// Positions a pulse outline over whatever DOM node currently owns
// `data-coach="<key>"`, found fresh rather than held onto: the target can
// unmount (a destination row disappears once you're standing there) or move
// (the command column scrolls independently — theme.ts's COMMAND_COLUMN_WIDTH
// panel). No canvas marker anywhere (03: "No guidance relies only on...a
// canvas marker") — this is a plain positioned DOM overlay.
//
// Where the tag sits is coachMarkPlacement.ts's one rule (S121): beside the
// target where it covers no control, else the whole mark hides. A disabled
// target gets no mark at all (coachMarkDom.ts).

import { useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react'
import { useGameStore } from './store'
import { activeOpeningObjective } from '../game-engine/acts/openingObjectives'
import { coachMarkKey } from './coachMarkTarget'
import { coachMarkLabel } from './coachMarkCopy'
import { getGuidanceEnabled, isMarkDismissed, dismissMark } from './settings/localSettings'
import { placeCoachTag, type Rect, type Point } from './coachMarkPlacement'
import { measureOutline, controlBoxes, sizeOf, viewportSize } from './coachMarkDom'
import { palette } from './theme'

/** The outline's box, and the tag's spot (null: no clear side, so hidden). */
interface View { outline: Rect; tag: Point | null }

function viewsEqual(a: View | null, b: View | null): boolean {
  if (a === b) return true
  if (!a || !b) return false
  const o = a.outline, p = b.outline
  return o.top === p.top && o.left === p.left && o.width === p.width && o.height === p.height &&
    a.tag?.top === b.tag?.top && a.tag?.left === b.tag?.left
}

export default function CoachMark() {
  // NOT `useGameStore(s => s.world)`. GameDriver.ts's throttled broadcast
  // re-emits the SAME mutable `world` object every tick (GameState.ts's
  // singleton, mutated in place, never cloned) — a selector keyed on that
  // reference is Object.is-equal forever, so zustand would never re-render
  // this component past its first mount (measured: a mark froze on a stale
  // step and kept showing after the dialogue it should have been suppressed
  // by had opened). Destructuring the whole store is the pattern every
  // other panel here already uses (DestinationList.tsx, QuotaLedger.tsx,
  // ObjectivePanel.tsx, ...) for exactly this reason.
  const { world } = useGameStore()
  const [view, setView] = useState<View | null>(null)
  const [, reflow] = useReducer((n: number) => n + 1, 0)
  const rootRef = useRef<HTMLDivElement>(null)
  const tagRef = useRef<HTMLDivElement>(null)

  const active = getGuidanceEnabled() ? activeOpeningObjective(world) : null
  const rawKey = coachMarkKey(active, world)
  const key = rawKey && !isMarkDismissed(rawKey) ? rawKey : null

  // Remeasure after every render, not a dependency array naming `world` —
  // that reference never changes (see above), so an effect keyed on it
  // would never re-run either. Guarded against an infinite loop: setView
  // only fires when the measured view actually differs from what is
  // already shown, so a render that measures the same view is a no-op. The
  // tag renders hidden first, so its size is known before it is placed.
  useLayoutEffect(() => {
    const outline = key ? measureOutline(key) : null
    const tag = outline && tagRef.current
      ? placeCoachTag(outline, sizeOf(tagRef.current), controlBoxes(rootRef.current), viewportSize())
      : null
    const next = outline ? { outline, tag } : null
    setView(prev => (viewsEqual(prev, next) ? prev : next))
  })

  // Resize/scroll are real DOM events, not store ticks — kept in their own
  // effect, scoped to `key` alone, so listeners are not torn down and
  // rebuilt on every render. `true` (capture) catches scroll from the
  // command column's own nested `overflow-y: auto`, which does not bubble
  // to window in the bubble phase.
  useEffect(() => {
    if (!key) return
    window.addEventListener('resize', reflow)
    window.addEventListener('scroll', reflow, true)
    return () => {
      window.removeEventListener('resize', reflow)
      window.removeEventListener('scroll', reflow, true)
    }
  }, [key])

  if (!key || !view) return null
  const { outline, tag } = view
  const visibility = tag ? 'visible' as const : 'hidden' as const

  return (
    <div ref={rootRef}>
      <div style={{ ...styles.layer, ...styles.outline, ...outline, visibility }} />
      <div
        ref={tagRef}
        data-coach-tag={key}
        style={{ ...styles.layer, ...styles.tag, top: (tag ?? outline).top, left: (tag ?? outline).left, visibility }}
      >
        <span style={styles.label}>{coachMarkLabel(key)}</span>
        {/* U+2715 (✕), not DialoguePanel.tsx's U+00D7 (×): e2e/helpers.ts's
            clickButton('×') matches raw textContent app-wide, and a real
            dialogue can be open at the same moment a mark is dismissable
            elsewhere on screen — a shared glyph would make that helper pick
            whichever button happens to render first in the DOM. */}
        <button style={styles.dismiss} aria-label="Dismiss guidance" onClick={() => dismissMark(key)}>
          ✕
        </button>
      </div>
    </div>
  )
}

const styles = {
  layer: {
    position: 'fixed' as const,
    // Above SettlementModal's overlay (150), below ConfirmModal's (200)
    // — a mark must be visible even while the pending-settlement modal
    // is open (it can target 'settle-button', inside that modal), but a
    // confirm step is never itself interrupted.
    zIndex: 160,
  },
  outline: {
    pointerEvents: 'none' as const,
    boxSizing: 'border-box' as const,
    border: `2px solid ${palette.amberGlass}`,
    borderRadius: 4,
    boxShadow: `0 0 0 3px ${palette.amberGlass}40`,
  },
  tag: {
    display: 'flex',
    alignItems: 'center',
    gap: 4,
    // The tag can sit over the map canvas: only its ✕ takes clicks.
    pointerEvents: 'none' as const,
  },
  label: {
    background: palette.ink,
    color: palette.amberGlass,
    fontSize: 10,
    fontWeight: 700 as const,
    letterSpacing: '0.04em',
    padding: '2px 6px',
    borderRadius: 2,
    border: `1px solid ${palette.amberGlass}`,
    whiteSpace: 'nowrap' as const,
  },
  dismiss: {
    background: palette.ink,
    color: palette.textDim,
    border: `1px solid ${palette.line}`,
    borderRadius: 2,
    fontSize: 10,
    lineHeight: 1,
    padding: '2px 5px',
    cursor: 'pointer' as const,
    pointerEvents: 'auto' as const,
  },
}
