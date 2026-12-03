# CLAUDE.md — Dune Browser Game

**Read [`CODEX.md`](./CODEX.md) first.** It is the canonical agent guide: stack, layout,
architecture, working rules, build and test commands, bundle budgets, enforced
safeguards, and the completion checklist. This file names only what you must not get
wrong even if you read nothing else.

## Non-negotiables

- Simulation logic in `src/game-engine/` — pure, no three.js.
- 2D rendering in `src/ui/map2d/` and `src/ui/scene2d/` — never mutates world state.
  `src/scene/` and `src/audio/` are render-neutral. Nothing under `src/` imports three.
- React UI in `src/ui/`; `EventBus` is the renderer↔React boundary.
- **200 lines max** per source-like file. `.githooks/pre-commit` checks file length
  *before* the npm commands — lint, typecheck, build, and both test suites can all
  pass and the commit still be rejected. Check line counts yourself.
- Explicit `import { describe, it, expect } from 'vitest'` — no globals. Unit tests
  have no WebGL or DOM: anything touching `document` or a canvas goes behind a guard.
- Never `--no-verify`.

## Communication

Plain language per **ISO 24495-1:2023**: reader's need first, short sentences,
everyday words, explain unfamiliar terms, main point findable at a glance.

## Where the work is tracked

**Saltglass (current):** [`docs/PRD/saltglass/02-stage-index.md`](./docs/PRD/saltglass/02-stage-index.md)
is the live status board; the world bible and the slice plan sit beside it. The dune92 board
below is history.

The old 3D build: [`docs/PRD/dune92/03-stage-index.md`](./docs/PRD/dune92/03-stage-index.md);
per-stage specs sit in `docs/PRD/dune92/stages/`.
