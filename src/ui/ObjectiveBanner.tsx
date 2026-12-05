// src/ui/ObjectiveBanner.tsx
// The ACTIVE objective, where the player is actually looking.
//
// This block was ObjectivePanel.tsx's — top-left corner, fontSize 13 — and
// the owner's verdict on the M1 build was "I have no idea how to harvest or
// collect glass", against his earlier standing note: "my focus is on the
// center of the screen and I don't read the sidebar". So the one line naming
// the next action MOVED here; the corner panel keeps only the completed-✓
// history.
//
// MOVED, never duplicated. Six e2e assertions use bare `text=…` locators,
// which Playwright resolves strictly — rendering the objective title in both
// the corner and the centre is an instant strict-mode violation in all of
// them. Net text on screen is unchanged.
//
// Viewport-centred and capped at CenterFrame's width (Saltglass S140), on
// the same line as every box and message. The vertical budget that keeps
// it clear of the messages is centreBand.ts's, not a literal here.
//
// Rules this surface must keep (each pinned by an existing spec):
//  - ACTIVE step only, never a preview — game.spec.ts:196 asserts `Stilgar`
//    is not visible during the briefing, and act1.earn_trust's title names
//    him. `activeOpeningObjective` already returns only the first incomplete
//    step; no look-ahead is added here. (S129's bannerCopy only rewords that
//    active step once its trust goal is met; it never shows a later step.)
//  - No raw ids — opening6.spec.ts:20 asserts `saint_ebba` count 0, hence
//    the `replace(/_/g, ' ')` treatment on a location target's label.
//
// Past the opening, Saltglass S143's actOneStep chooses the one next action
// for Act 1 from state, and SA6's actTwoStep the one for act 2; when neither
// has one, placeholderFor picks the line by
// act, so acts 2 to 4 never show Act 1's goals (Saltglass SA1), and once
// the built game has ended it says so (Saltglass SEND).

import { useState } from 'react'
import { useGameStore } from './store'
import { EventBus } from '../EventBus'
import { activeOpeningObjective } from '../game-engine/acts/openingObjectives'
import type { ObjectiveTargetHint } from '../game-engine/acts/openingObjectives'
import type { WorldState } from '../types'
import { PANEL_LABELS, placeholderFor } from './objectiveCopy'
import { builtEndReached } from '../game-engine/acts/builtEnd'
import { bannerCopy } from './objectiveBannerCopy'
import { actOneStep } from './actOneObjective'
import { actOneBanner } from './actOneObjectiveCopy'
import { actTwoStep } from './actTwoObjective'
import { actTwoBanner, type ActTwoBanner } from './actTwoObjectiveCopy'
import { findCoachAnchor } from './coachAnchor'
import { palette } from './theme'
import { styles } from './ObjectiveBanner.styles'

const FLASH_MS = 900

/** Brief outline/glow on whatever `data-coach="<key>"` currently owns —
 * plain imperative style mutation, reverted after FLASH_MS, so a panel that
 * is not mounted right now (its objective step not yet reachable on
 * screen) is a silent no-op rather than a broken promise (evidence
 * finding F4: "a button that lies is worse than an absent one"). */
function flashPanel(key: string): void {
  const el = findCoachAnchor(key)
  if (!el) return
  const prevOutline = el.style.outline
  const prevShadow = el.style.boxShadow
  el.style.outline = `2px solid ${palette.amberGlass}`
  el.style.boxShadow = `0 0 0 4px ${palette.amberGlass}59`
  window.setTimeout(() => {
    el.style.outline = prevOutline
    el.style.boxShadow = prevShadow
  }, FLASH_MS)
}

function showTarget(hint: ObjectiveTargetHint): void {
  if (hint.kind === 'location') EventBus.emit('village:selected', { villageId: hint.id })
  else flashPanel(hint.key)
}

function targetLabel(hint: ObjectiveTargetHint, villages: { id: string; name: string }[]): string {
  if (hint.kind === 'location') return villages.find(v => v.id === hint.id)?.name ?? hint.id.replace(/_/g, ' ')
  return PANEL_LABELS[hint.key] ?? hint.key
}

/** What the banner shows: a title, up to two lines, why, an optional Show target and progress. */
type BannerLine = ActTwoBanner

/** Past the opening: act 1's next step, else act 2's (Saltglass SA6), else none. */
function stepLine(world: WorldState): BannerLine | null {
  const one = actOneStep(world)
  if (one) return { ...actOneBanner(one), progress: null }
  const two = actTwoStep(world)
  return two ? actTwoBanner(two) : null
}

export default function ObjectiveBanner() {
  // NOT `useGameStore(s => s.world)` — GameDriver re-emits the SAME mutable
  // object every tick, so a selector keyed on it never re-renders (the bug
  // CoachMark.tsx:52-61 documents at length).
  const { world } = useGameStore()
  const [showWhy, setShowWhy] = useState(false)

  const active = activeOpeningObjective(world)
  // `opening.complete` never appears as the active line — once every real
  // step is done there is nothing left to surface here (03: "At no point
  // may the only current goal be ... a raw flag name").
  const displayActive = active && active.id !== 'opening.complete' ? active : null
  const pastOpening = active === null

  if (!displayActive && !pastOpening) return null

  const copy = displayActive ? bannerCopy(displayActive, world) : undefined
  const line: BannerLine | null = displayActive && copy
    ? { ...copy, target: displayActive.targetHint, progress: displayActive.progress }
    : pastOpening ? stepLine(world) : null

  return (
    <div style={styles.layer}>
      <div style={styles.block} data-objective-banner="">
        {!line && <div data-testid="objective-title" style={styles.title}>{placeholderFor(world.act, builtEndReached(world.flags))}</div>}
        {line && (
          <>
            <div data-testid="objective-title" style={styles.title}>{line.title}</div>
            {/* Substeps step aside while Why is open rather than stacking
                under it: centreBand.ts budgets this block a fixed height,
                and the explanation supersedes the summary it explains. */}
            {!showWhy && line.substeps?.map(s => (
              <div key={s} style={styles.substep}>· {s}</div>
            ))}
            {showWhy && <p style={styles.why}>{line.why}</p>}
            {line.progress && (
              <div style={styles.progress}>
                {line.progress.current.toFixed(0)} / {line.progress.target.toFixed(0)}
              </div>
            )}
            <div style={styles.actions}>
              {line.target && (
                <button style={styles.link} onClick={() => showTarget(line.target!)}>
                  Show — {targetLabel(line.target, world.villages)}
                </button>
              )}
              <button style={styles.link} onClick={() => setShowWhy(w => !w)}>
                {showWhy ? 'Hide why' : 'Why?'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
