# CODEX.md — Dune Browser Game

## Purpose

This is the canonical agent guidance file for this repository.
This is the single canonical guide. `CLAUDE.md` and `AGENTS.md` exist only because those
filenames are loaded by name, and are thin pointers here — there is nothing to keep in sync
with them, which is the point.

## Project Snapshot

- Theme: browser-based Dune strategy / adventure prototype
- Runtime: Node.js 20
- Language: TypeScript 5
- UI shell: React 18
- Game runtime: 2D canvas (three.js is a devDependency, used only by the `vehicle-shop/ornihopter` sub-app the Dragonfly sprite bake drives, and its tests)
- Bundler: Vite 6
- Package manager: npm
- Lint: ESLint flat config
- Unit tests: Vitest
- E2E tests: Playwright

## Current Architecture

The current codebase is not organized as generic `features/` and `components/` folders.
Write against the repo as it exists today:

```text
src/
├── App.tsx                 # React shell layout
├── main.tsx                # React entry
├── EventBus.ts             # renderer <-> React event bridge
├── types*.ts               # shared types and bus contracts
├── data/                   # static game data
├── game-engine/            # game state and simulation rules
├── runtime/                # command wiring, game driver, frame loop, debug handle (debug/)
├── scene/                  # render-neutral scene modes, atmosphere, location defs (location/)
├── audio/                  # render-neutral WebAudio ambient loop
└── ui/                     # React panels, store, and the 2D renderer
    ├── Map2DContainer.tsx  # lazy-loaded host of the 2D canvas
    ├── map2d/              # map drawing, input, mode state, ambient audio hookup
    ├── scene2d/            # location and conversation scenes on the canvas
    ├── sprites/            # drawSprite, the optional atlas, frame lookup
    ├── parallax/           # layered drifting backdrops
    ├── webmcp/             # the page's WebMCP read and action tools
    ├── opening/, title/    # opening scene and title screen
    └── settings/           # locally stored player settings
```

### Ownership Boundaries

- `src/game-engine/`: simulation and rules, no React imports
- `src/scene/`, `src/audio/`: render-neutral, no React and no canvas drawing
- `src/runtime/`: wires commands to the engine and drives the game loop; no drawing
- `src/ui/`: React panels and Zustand store; `map2d/`, `scene2d/`, `sprites/` and
  `parallax/` draw the 2D canvas and never mutate world state
- `src/ui/webmcp/`: read tools never change the world; action tools change it only through
  the same commands the buttons send
- `src/EventBus.ts`: the contract boundary between the renderer and React
- `src/data/`: static authored content only
- Nothing under `src/` may import three (ESLint enforces it)
- `vehicle-shop/ornihopter/`: a standalone three.js sub-app with its own tests
  (run by `npm run test:unit`, type-checked by `npm run shop:check`) that the Dragonfly
  sprite bake (`npm run dragonfly:bake`) renders; the game does not import it

## Working Rules

### File Size

- `200` lines max per source-like file is a real enforced rule, not a suggestion
- The pre-commit hook rejects staged files above the limit
- If a file approaches the limit, split by responsibility instead of compressing readability

### Source of Truth

- Preserve the current event-driven architecture
- Prefer extending the existing `EventBus` flow over introducing a second coordination mechanism
- Keep state transitions in `game-engine`, not in React components
- Keep render concerns in the 2D canvas renderer (`src/ui/map2d/`, `src/ui/scene2d/`)

### Style

- Prefer small, explicit functions over abstraction-heavy helpers
- Keep TypeScript strict; avoid `any` and `@ts-ignore`
- Match the current code style in the touched file
- Use ASCII unless the file already relies on symbols or unicode labels

### UI and Rendering

- The React shell is intentionally light; the heavy runtime is lazy-loaded
- `App.tsx` should stay small and shell-focused
- Be careful when changing `Map2DContainer`, the runtime driver, or the event bus, because those changes affect test stability

## Build and Test Commands

```bash
npm run lint
npx tsc --noEmit
npm run shop:check
npm run build
npm run test:unit
npm test
npm run test:play
npm run land

# one-time bake, not part of the gate: re-run only when the ornithopter model changes
npm run dragonfly:bake
```

`dragonfly:bake` (`scripts/bake-dragonfly.mjs`) opens the vehicle-shop ornithopter page in
headless Playwright on its own Vite server (port 5231), renders 8 headings × 4 wing frames, and
writes 32×32 frames snapped to palette tokens to `public/assets/sprites/dragonfly.png` and
`dragonfly.json` (the `FrameMap` shape `frameLookup` reads, one id per heading such as
`dragonfly-ne`). It also writes the contact sheet `docs/PRD/saltglass/dragonfly-contact-sheet.png`.
The game does not load the sheet yet: `atlas.ts` reads `atlas.png` only.

### What the pre-commit hook runs

The hook runs a subset: the checks the staged files need (`scripts/check-tier.sh`) and only the
Playwright specs they need (`scripts/e2e-changed.sh`). GitHub runs no lint, build or test job on
pull requests, so run `npm run land` before a merge: the whole unit suite and, at the same time,
every Playwright spec including the four play scripts (about two minutes). The hook takes its
scripts from its own repository (`core.hooksPath` may point at another checkout's `.githooks`).

- **Docs only** (`*.md`, `docs/**`): the file-length check.
- **Engine, data or unit tests** (`src/game-engine/**`, `src/data/**`, `*.test.ts`): length,
  eslint on staged files, `tsc --noEmit`, `vitest related` on staged files (the whole unit suite
  when only deletions are staged).
- **Shop** (`vehicle-shop/**`): the engine checks plus `shop:check`; `package.json`,
  `package-lock.json` and `tsconfig*.json` add `shop:check` to the full tier.
- **Scripts** (`scripts/x.sh`): the full tier, and `vitest related` also names `scripts/x.test.ts`.
- **Anything else**: the engine checks, then the Playwright specs `scripts/e2e-changed.sh`
  prints, which build the game first; with none to run, `npm run build`. The build type-checks,
  so this tier skips `tsc --noEmit`. `src/ui/map2d/**` and `src/ui/scene2d/**` run the
  `map2d*` specs and every spec that imports from them, `src/ui/opening/**` `openingScene` plus
  the smoke set, a staged spec runs itself, an e2e helper (`e2e/helpers.ts`,
  `e2e/play/playSteps.ts`, ...) the specs that import it directly or through other helpers,
  unit tests run none, and anything else runs a smoke set (title, game, opening, map2d,
  map2dLoop, loadClean).

### What They Mean

- `npm run build` runs TypeScript, Vite production build, and bundle-budget enforcement
- `npm run test:unit` runs Vitest unit tests (fast, no browser, pure functions); this
  includes every `vehicle-shop/**/*.test.ts` and `scripts/**/*.test.ts`, not just `src/`
- `npm test` runs Playwright E2E tests against `vite preview` in one project, `chromium`,
  on the 2D view (the only view since S28). It builds the game first, so it never serves a stale
  `dist/`, and runs at most 4 workers locally (`LOCAL_WORKERS`). Each checkout serves on its own
  port (4200 to 4899, from a hash of its path; `E2E_PORT` overrides it), so parallel worktrees do
  not collide. Expected count (SA6): 71, counting runtime skips; `npx playwright test --list`
  prints the total, and a different number means a test was added, removed or ignored. The four
  play scripts are not in that count: `PLAY_ALL=1 npx playwright test --list` prints 75, with them
- `npm run test:play` sets `PLAY_ALL=1` and runs the four WebMCP play scripts (`e2e/play/`): they open
  the game in the installed Chrome and play it through its WebMCP tools, never by clicking the
  canvas. This is the screen-tier proof. `npm test` skips them, because together they take about
  three minutes: the opening about 20 seconds, act 1 about one minute, act 2 (from a debug state)
  about 25 seconds, and the whole campaign, a new game on Normal to the end card, about two minutes;
  `npm run land` runs them
- `portraits.html` is a dev-only contact sheet of the hand-drawn faces (`src/data/faces`). Nothing
  in the game links to it, but `vite.config.ts` builds it as a second entry beside `index.html`
  (`build.rollupOptions.input`), because Playwright runs against `vite preview`, which serves only
  what the build emits; `e2e/faces.spec.ts` drives its WebMCP tools
- `npm run shop:check` type-checks `vehicle-shop/ornihopter/` against its own
  `tsconfig.json` — a separate TS program the root `tsc -b` never sees
- The pre-commit hook runs the checks the staged files need; see "What the pre-commit hook
  runs" above

## Enforced Safeguards

### Pre-commit

- `.githooks/pre-commit` is intentionally stricter than the old docs implied
- It blocks commits if staged source-like files exceed `200` lines
- It also blocks commits on whichever of lint, type, shop type-check, build, Vitest or
  Playwright the staged files' tier runs (`scripts/check-tier.sh`)

### Bundle Budgets

`npm run build` fails if output chunks exceed the configured budgets in `scripts/check-bundle-size.mjs`.

Current budget classes:

- `react-vendor-*.js`: `250_000` bytes
- `Map2DContainer-*.js`: `150_000` bytes — the lazy-loaded 2D renderer (map and canvas drawing); the build fails if no chunk matches
- fallback `*.js`: `500_000` bytes
- `public/assets/sprites/` (`SPRITES_MAX_BYTES`): `1_000_000` bytes in total — the
  optional sprite atlas (`atlas.png` plus its `atlas.json` frame map). When both are
  present at build time (`__HAS_SPRITE_ATLAS__` in `vite.config.ts`), `src/ui/sprites/atlas.ts` loads it and `drawSprite` draws its frames instead of the
  procedural placeholders

Do not "fix" a budget failure by only raising the threshold unless there is a clear, justified reason.
Prefer code-splitting, reducing eager imports, or changing chunk boundaries first.

## Vite and three.js Notes

- The game build ships no three.js chunk; `npm run build` would budget any stray one under the fallback
- Import three narrowly (`import { Scene } from 'three'`) so tree shaking works; never `import * as THREE`
- The map is lazy-loaded via `Map2DContainer`, keeping its chunk out of the title screen's payload; nothing under `src` may import three (lint, S28/S31)

## Testing Notes

- Vitest runs unit tests for pure engine functions; use explicit imports (`import { describe, it, expect } from 'vitest'`), do NOT set `globals: true`
- Test environment is `node`; test files are co-located with source as `*.test.ts` inside `src/`
- Playwright runs E2E tests against the real built app through `vite preview`
- Playwright launches headless Chromium with no GPU flags and needs no display (no Xvfb); software GL is enough for the 2D game
- If UI tests fail after a bundling or lazy-loading change, suspect a runtime boot failure first and inspect browser console errors before rewriting assertions

## When Changing Core Tooling

If you touch any of these, update docs in the same change:

- `package.json` scripts
- `.githooks/pre-commit`
- `scripts/check-tier.sh`
- `scripts/e2e-changed.sh`
- `scripts/check-file-length.sh`
- `scripts/check-bundle-size.mjs`
- `vite.config.ts`
- Playwright config or test strategy

## Completion Checklist

Before claiming work is done, run:

```bash
npm run lint
npx tsc --noEmit
npm run build
npm run land   # the unit suite and every Playwright spec with the four play scripts, side by side
```

If your change affects commits, also consider:

```bash
sh .githooks/pre-commit
```

## Key Files

- `CODEX.md`: canonical repo instructions for coding agents
- `CLAUDE.md`, `AGENTS.md`: pointers to this file, not copies of it
- `docs/PRD/dune92/03-stage-index.md`: the live status board
- `.githooks/pre-commit`: enforced local quality gate
- `scripts/check-file-length.sh`: `200`-line enforcement
- `scripts/check-bundle-size.mjs`: bundle budget enforcement
- `scripts/check-shops.mjs`: shop type-check enforcement (`npm run shop:check`)
- `docs/PRD/dune92/04-asset-pipeline.md`: the shop-to-game asset release pipeline
- `vite.config.ts`: chunking rules
- `playwright.config.ts`: browser test setup
