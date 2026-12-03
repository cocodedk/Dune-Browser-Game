// src/game-engine/state/parityView.ts
// The browser/headless parity hash (docs/PRD/game-completion/
// 07-balance-playtest-and-release.md "Determinism and parity"; progress.md
// Round 16, WP04 chunk W4b). A SEPARATE view from state/canonical.ts's own
// save-format hash — canonical serialization (and therefore every existing
// save/reload fixture) is UNCHANGED by this module. `parityView` starts from
// the same `toCanonicalState`/`canonicalize` pair canonical.ts already uses
// for save fidelity, then excludes one more field that a save legitimately
// keeps but a cross-runtime hash cannot use, because it is provably not
// equal-if-and-only-if the campaigns are equal — it can differ under
// identical commands and identical days processed, purely from how the two
// runtimes schedule real frame time.
//
// `time`, `rng`, `speed`, `lastProcessedDay`, `flags`, and everything else in
// `WorldState` stay IN this view — 07's own protocol pins both sides to the
// exact same day/arrival quanta (sim/advance.ts's advanceToDay/
// advanceUntilArrival headless; debugSources.ts's advanceTo browser-side), so
// `time` matches BY CONSTRUCTION at every comparison point the harness takes
// one. Excluding it would hide a genuine divergence instead of dropping a
// presentation artifact — the opposite of what 07's hash clause asks for.
//
// EXCLUDED, with citation:
//
// - `events`: presentation only. Its only production readers are
//   ui/EventLog.tsx (renders the log) and ui/GoalOverlay.tsx (finds the
//   ending event for display text) — no rule reads world.events back (grep
//   confirms). `id` is `evt-N` from EventSystem.ts's `eventCounter`, a
//   MODULE-GLOBAL that is not itself part of WorldState/canonical state
//   (resynced from `world.events` on load, but its live value depends on
//   which frame nextEventId() happened to run on, not on campaign content).
//   `timestamp: world.time` is written at the exact instant a day-boundary
//   system calls pushEvent(), so it carries the batched-vs-sequential
//   day-processing gap (baseline/wp01-critic-verdict.md §5): a batched jump
//   pins each day to `day * DAY_SECONDS`, a browser frame adds its own delta.
//   07's own hash clause: "excludes transient render state" — the event log is exactly that, a player-facing
//   notification feed, not rule-relevant campaign content.
//
// `storms` (game-engine/grey/storms.ts) stays IN the view: storms move once
// per processed day from the day's seeded rng, never from frame time, so two
// runtimes that processed the same days hold the same storms.

import type { WorldState } from '../../types'
import { toCanonicalState, canonicalize } from './canonical'
import { fnv1a64 } from './hash'

/** `toCanonicalState(world)` minus the one field named in this module's own
 * header — see there for why it is excluded. Sorted-key JSON via the same
 * `canonicalize` state/canonical.ts uses for the save format, so this stays
 * insertion-order-independent the same way. */
export function parityView(world: WorldState): unknown {
  const canonical = toCanonicalState(world)
  const { events: _events, ...rest } = canonical
  void _events
  return canonicalize(rest)
}

/** FNV-1a over `parityView(world)`'s JSON — same format as state/hash.ts's
 * `hashState`, over the narrower view. Two states differing ONLY in `events`
 * hash equal here even though `hashState` (the full save
 * hash) tells them apart — that is the whole point of a separate view. */
export function parityHash(world: WorldState): string {
  return fnv1a64(JSON.stringify(parityView(world))).toString(16).padStart(16, '0')
}
