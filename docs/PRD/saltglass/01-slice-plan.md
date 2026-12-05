# Saltglass — slice plan

Status: DRAFT (2026-12-02). 117 slices in 12 phases; every slice passed the plan gate (simplicity ≥ 0.8). Id order is not always run order: follow **Depends on**. ❓ marks a decision only Babak can make before that slice starts.

Builders: **oc-agent** for small mechanical code, **session** for judgment and story writing, **babak** for his decisions, art and play.

Testing (Babak, 2026-12-02): no CI test job; the tiered pre-commit hook (S00) and local play scripts that drive the game through its WebMCP tools (S10, S114, S115) are the gate.

## Phases

- **P0 Fast checks**: Commits run only the checks their files need, before any build begins.
- **P1 2D renderer behind ?view=2d**: Deploys are under control for the pivot, and a complete 2D path (map, travel, location, conversation, audio, debug handle, first WebMCP tools) runs behind ?view=2d and passes the whole e2e suite, while the 3D path stays the default.
- **P2 Pixel-art pipeline**: Every sprite has a procedural placeholder that a PNG atlas can replace, the palette follows the bible, and the Dragonfly is baked once into sprite frames.
- **P3 Switch to 2D and retire three.js**: 2D is the only runtime path; no three.js ships in the bundle, and the tooling, CI, CODEX.md and CLAUDE.md say so.
- **P4 Saves and engine cuts**: Saves start fresh under Saltglass and are discarded whenever saved state changes shape, and the systems the bible cuts (faction sandbox, prescience, worms) are gone or replaced by the Grey.
- **P5 Names and wording**: Every name and word a player sees in the game follows the bible, with characters, places and factions renamed and checked by customer-words.
- **P6 Id and term renames**: Code ids and identifiers follow the bible, each in its own mechanical slice with no other edits, parity fixtures regenerated and the save version raised.
- **P7 New engine state**: The engine holds the state the story needs: acts, logbooks, Dragonfly, Weir, romance (including Ren caught in the Grey), Company match, open-war clan rules, endings, final choice and letters.
- **P8 Story content**: All 20 story files, their conversation gating and their e2e specs tell Ren's arc from arrival to the four endings, each slice rewriting or deleting the specs and sim agents of the flow it changes.
- **P9 Presentation**: The story is shown in the bible's look: camp scenes with portraits, parallax opening and endings, ASCII logbooks and terminal, the Dragonfly on the map.
- **P10 Branding and outward pages**: Title, site (English and Persian), og card, README, llms.txt and WebMCP tools all present Saltglass, with no third-party loads and no Dune name left.
- **P11 Playtest and release**: Babak has played to every ending, balance follows his notes, e2e covers the endings, and Saltglass goes live under the decided deploy policy.

## P0 Fast checks

### S00 — Tiered pre-commit hook

- **Goal**: A commit runs only the checks its staged files need: docs-only commits finish in seconds, engine/data commits skip build and Playwright, and screen-code commits run everything; CI still runs the full suite on every PR.
- **Builder**: session · **Gate**: simplicity 0.8 · **Depends on**: —
- **Steps**:
  1. Add scripts/check-tier.sh that classifies `git diff --cached --name-only` into docs, engine, screen or shop (named path lists at the top of the script).
  2. Rewrite .githooks/pre-commit: always run scripts/check-file-length.sh; engine tier adds eslint on staged files, `tsc --noEmit` and `vitest related --run <staged files>`; screen tier adds `npm run build` and `npm test`; shop tier adds `npm run shop:check`.
  3. Each slice in the plan names its proof tier; CI (.github/workflows/ci.yml) stays unchanged as the full safety net.
  4. Document the tiers in CODEX.md under build and test commands.
- **Files**: `scripts/check-tier.sh`, `.githooks/pre-commit`, `CODEX.md`
- **Tests**: Stage a docs-only change: the hook runs only the length check. · Stage a src/game-engine change: no build or Playwright run. · Stage a src/ui change: build and Playwright run.
- **Out of scope**: Changing CI or the tests themselves.

### S116 — Retire the CI verify job

- **Goal**: GitHub no longer runs lint, build and tests on pull requests; the local tiered hook and the WebMCP play scripts are the gate (Babak, 2026-12-02).
- **Builder**: session · **Gate**: simplicity 0.9 · **Depends on**: S00
- **Steps**:
  1. Delete .github/workflows/ci.yml (gio trash in the worktree, then commit the deletion).
  2. Change the CODEX.md lines that say CI runs the full suite: the hook is the only gate, and screen-tier commits run the play scripts.
- **Files**: `.github/workflows/ci.yml`, `CODEX.md`, `.githooks/pre-commit`
- **Tests**: A new PR shows no verify check.
- **Out of scope**: Deploy, release and container workflows.

## P1 2D renderer behind ?view=2d

### S01 — Plain 2D map behind ?view=2d

- **Goal**: ?view=2d shows a plain 2D canvas map (src/ui/Map2DContainer.tsx), markers per village at existing positions, click reuses decideVisit -> EventBus village:selected; App.tsx switch; one unit test for the position->canvas helper; one Playwright test.
- **Builder**: session · **Gate**: simplicity 0.9 · **Depends on**: S02, S04, S05
- **Steps**:
  1. Add src/ui/Map2DContainer.tsx: a <div id="scene-container"> with one <canvas>, drawing one marker per world village at its existing canvas-space position.
  2. Add a pure position->canvas helper (scales SOURCE_WIDTH/SOURCE_HEIGHT from src/data/mapSize.ts to the canvas size) in its own file.
  3. On click, hit-test the nearest marker within a named radius constant and call the shared runtime dispatchPick (decideVisit, then village:selected).
  4. In src/App.tsx choose Map2DContainer when the URL has view=2d, otherwise the lazy ThreeContainer.
- **Files**: `src/ui/Map2DContainer.tsx`, `src/ui/map2d/positionToCanvas.ts`, `src/ui/map2d/positionToCanvas.test.ts`, `src/App.tsx`, `e2e/map2d.spec.ts`
- **Tests**: Unit: positionToCanvas maps corners and centre correctly. · Playwright: ?view=2d shows #scene-container canvas and a click on a marker selects that village.
- **Out of scope**: Game loop, travel animation, location scenes, art.

### S02 — Saltglass stage board and live gate check

- **Goal**: The pre-commit hook is confirmed to run in this clone before any code lands, and docs/PRD/saltglass/02-stage-index.md lists every slice of this plan with a status.
- **Builder**: session · **Gate**: simplicity 0.8 · **Depends on**: —
- **Steps**:
  1. Run git config core.hooksPath; if it is not .githooks, run scripts/install-hooks.sh and record the result on the board.
  2. Write docs/PRD/saltglass/02-stage-index.md from this plan: id, title, status, decision needed, using the dune92 board protocol (max two parallel agents, never two on types.ts, GameLoop.ts or ui/store.ts), plus the house rule that every slice that changes saved state raises SCHEMA_VERSION.
  3. Link the board from CLAUDE.md "Where the work is tracked".
- **Files**: `docs/PRD/saltglass/02-stage-index.md`, `CLAUDE.md`
- **Tests**: git config core.hooksPath prints .githooks. · sh .githooks/pre-commit runs all seven checks.
- **Out of scope**: Any code change.

### S03 — Deploy policy during the pivot

- **Goal**: Merges to main no longer change the live game until Saltglass is ready, while website edits still deploy.
- **Builder**: session · **Gate**: simplicity 0.9 · **Depends on**: S02
- ❓ **Decision**: Pause automatic game deploys from main until Saltglass ships, so live players never see a half-renamed game or lose saves mid-pivot (recommended), yes?
- **Steps**:
  1. Narrow the push paths in .github/workflows/deploy-pages.yml to website/** and the workflow file itself; keep workflow_dispatch for a manual game deploy.
  2. Record the policy and how to deploy by hand on the board.
- **Files**: `.github/workflows/deploy-pages.yml`, `docs/PRD/saltglass/02-stage-index.md`
- **Tests**: A push touching only src/** starts no Pages run (checked on the next merge).
- **Out of scope**: Changing what the deploy builds.

### S04 — Move dispatchPick into runtime

- **Goal**: A village click is dispatched by one src/runtime/pickDispatch.ts, so the 2D map can reuse it instead of copying it.
- **Builder**: oc-agent · **Gate**: simplicity 1.0 · **Depends on**: S02
- **Steps**:
  1. Move dispatchPick (decideVisit -> startTravel / startDialogue / pushEvent, then village:selected) from ThreeContainer.tsx to src/runtime/pickDispatch.ts.
  2. Make ThreeContainer import it.
- **Files**: `src/runtime/pickDispatch.ts`, `src/runtime/pickDispatch.test.ts`, `src/ui/ThreeContainer.tsx`
- **Tests**: Unit: pickDispatch on a reachable village starts travel, on the current village opens dialogue, on a refused village does nothing (a map click is an idle click, as in onSpeakTo). · Existing e2e stay green.
- **Out of scope**: Changing visit rules.

### S05 — Move three-free helpers out of game-render

- **Goal**: PositionStrip and DialoguePanel no longer import game-render, and the moved helpers live where both renderers may import them.
- **Builder**: oc-agent · **Gate**: simplicity 0.9 · **Depends on**: S02
- **Steps**:
  1. Move game-render/factionColors.ts to a neutral src/scene/factionColors.ts (no three, no React) and repoint its game-render callers.
  2. Move SOURCE_WIDTH/SOURCE_HEIGHT to src/data/mapSize.ts and canvasToLatLon to src/game-engine/position/canvasToLatLon.ts; repoint game-render, PositionStrip, DialoguePanel and position.test.
- **Files**: `src/scene/factionColors.ts`, `src/data/mapSize.ts`, `src/game-engine/position/canvasToLatLon.ts`, `src/ui/PositionStrip.tsx`, `src/ui/DialoguePanel.tsx`, `src/game-engine/position/position.test.ts`
- **Tests**: rg "from '.*game-render" src --glob '!src/game-render/**' finds only ThreeContainer.tsx and sceneInput.ts. · Unit suite green.
- **Out of scope**: Changing what PositionStrip shows.

### S06 — Extract frame loop and mode signals

- **Goal**: The rAF loop and the travel/dialogue mode-signal watcher live in src/runtime and ThreeContainer uses them unchanged in behaviour.
- **Builder**: oc-agent · **Gate**: simplicity 0.9 · **Depends on**: S04
- **Steps**:
  1. Move the requestAnimationFrame loop with its 100 ms cap (a named constant) and tick(deltaMs) into src/runtime/frameLoop.ts (start/stop, a per-frame callback).
  2. Move the world-flip watcher into a pure src/runtime/modeSignals.ts: (prevWorld, world) -> list of travel_start, travel_complete, dialogue_start, dialogue_end.
  3. Make ThreeContainer use both.
- **Files**: `src/runtime/frameLoop.ts`, `src/runtime/modeSignals.ts`, `src/runtime/modeSignals.test.ts`, `src/ui/ThreeContainer.tsx`
- **Tests**: Unit: modeSignals returns each signal on its flip and nothing when state is unchanged. · Existing e2e stay green.
- **Out of scope**: Using them in 2D.

### S07 — Move the debug handle out of game-render

- **Goal**: window.__DUNE__ is built in src/runtime/debug/ with the same public shape; 3D-only fields are optional extras that ThreeContainer passes in.
- **Builder**: session · **Gate**: simplicity 0.8 · **Depends on**: S06
- **Steps**:
  1. Split DebugHandle.ts (199 lines) at a natural seam before moving it.
  2. Move DebugHandle and debugSources to src/runtime/debug/ with their tests.
  3. Make inspect, lights and renderInfo optional extras supplied by the host; ThreeContainer supplies its current ones; fix imports in ThreeContainer and wireDebugHandle.
- **Files**: `src/runtime/debug/DebugHandle.ts`, `src/runtime/debug/debugSources.ts`, `src/game-render/core/wireDebugHandle.ts`, `src/ui/ThreeContainer.tsx`
- **Tests**: Moved debug unit tests pass unchanged. · All e2e specs that call __DUNE__ stay green.
- **Out of scope**: Renaming __DUNE__; 2D extras.

### S08 — 2D host runs the game

- **Goal**: Under ?view=2d time advances, the scene mode follows travel and dialogue, scene:mode is emitted and the base __DUNE__ handle is attached.
- **Builder**: session · **Gate**: simplicity 0.8 · **Depends on**: S01, S06, S07
- **Steps**:
  1. Map2DContainer starts initLoop and frameLoop, feeds modeSignals into the SceneModes reducer and emits scene:mode on change.
  2. Draw strategic and surface modes as the same map view.
  3. Attach the debug handle with no host extras; keep #scene-container > canvas as the readiness target.
- **Files**: `src/ui/Map2DContainer.tsx`, `src/ui/map2d/modeState.ts`
- **Tests**: Playwright: ?view=2d, __DUNE__.worldTime() increases and __DUNE__.mode() reports a mode id.
- **Out of scope**: Travel animation, location view, debug extras.

### S09 — 2D debug extras

- **Goal**: In 2D, __DUNE__.renderInfo() reports a sprite count and __DUNE__.inspect() lists every drawn item.
- **Builder**: oc-agent · **Gate**: simplicity 0.9 · **Depends on**: S08
- **Steps**:
  1. Add src/ui/map2d/debugExtras2d.ts: renderInfo as {sprites} count, inspect as a list of drawn items (id, x, y), fed by what the map drew this frame.
  2. Pass them to the debug handle in Map2DContainer.
- **Files**: `src/ui/map2d/debugExtras2d.ts`, `src/ui/map2d/debugExtras2d.test.ts`, `src/ui/Map2DContainer.tsx`
- **Tests**: Unit: debugExtras2d inspect lists every drawn marker.
- **Out of scope**: New debug fields.

### S10 — First WebMCP read tools on the game page

- **Goal**: The game page declares a describe tool and one read tool per mode (map: places, location: hotspots, conversation: current options), proved by Playwright.
- **Builder**: session · **Gate**: simplicity 0.8 · **Depends on**: S08
- **Steps**:
  1. Add src/ui/webmcp/registerTools.ts: behind a document.modelContext feature check, register describe plus one read tool per mode with one-sentence descriptions and closed answer shapes, reading the store and world only.
  2. Call it once from Map2DContainer.
- **Files**: `src/ui/webmcp/registerTools.ts`, `src/ui/webmcp/tools.ts`, `src/ui/webmcp/tools.test.ts`, `src/ui/Map2DContainer.tsx`, `e2e/webmcp.spec.ts`
- **Tests**: Unit: each tool's answer matches its closed shape for a sample world. · Playwright: getTools() lists every tool and each call is proved; a tool not listed is reported not-proved.
- **Out of scope**: Action tools (S114).

### S11 — 2D keyboard and skip input

- **Goal**: In 2D, Escape skips a flight after the 3-second rule or ascends from a location, and player:skip_travel works.
- **Builder**: oc-agent · **Gate**: simplicity 0.9 · **Depends on**: S08
- **Steps**:
  1. Add src/ui/map2d/input2d.ts: a pure key->action mapper using runtime/travelSkipGate, plus attach/detach listeners.
  2. Listen for player:skip_travel from FlightSkipButton; wire it in Map2DContainer.
- **Files**: `src/ui/map2d/input2d.ts`, `src/ui/map2d/input2d.test.ts`, `src/ui/Map2DContainer.tsx`
- **Tests**: Unit: Escape maps to skip only after the gate, to ascend in location, to nothing on the map.
- **Out of scope**: Mouse picking changes.

### S12 — 2D travel on the map

- **Goal**: During travel the player marker moves along the route on the map and the trip ends when the engine says it arrived.
- **Builder**: session · **Gate**: simplicity 0.9 · **Depends on**: S08
- **Steps**:
  1. Add a pure travelMarker(world) -> {x,y} that interpolates origin to destination by the engine travel progress.
  2. Draw the player marker each frame; flight mode shows the same map with the moving marker.
- **Files**: `src/ui/map2d/travelMarker.ts`, `src/ui/map2d/travelMarker.test.ts`, `src/ui/Map2DContainer.tsx`
- **Tests**: Unit: travelMarker at progress 0, half and 1. · Playwright: ?view=2d pick a reachable village, player() reaches it.
- **Out of scope**: Dragonfly sprite, skiff art.

### S13 — 2D map drawing

- **Goal**: The 2D map draws the backdrop, owner colours, time-of-day tint, and hides names of undiscovered places.
- **Builder**: session · **Gate**: simplicity 0.8 · **Depends on**: S12
- **Steps**:
  1. Move materials/Atmosphere.ts (pure paletteForTime) to src/scene/atmosphere.ts, repoint its game-render callers, and use it as a canvas tint.
  2. Add a pure label helper: a place name shows only when discovered (existing art rule).
  3. Colour markers by owner through src/scene/factionColors.ts.
- **Files**: `src/scene/atmosphere.ts`, `src/ui/map2d/mapLabels.ts`, `src/ui/map2d/mapLabels.test.ts`, `src/ui/map2d/drawMap.ts`
- **Tests**: Unit: mapLabels hides undiscovered names and shows discovered ones. · Moved Atmosphere test passes.
- **Out of scope**: Pixel art; the Grey.

### S14 — 2D location scene with hotspots

- **Goal**: Arriving at a place in 2D shows a placeholder scene with clickable hotspots (talk, leave) from locationDefs.
- **Builder**: session · **Gate**: simplicity 0.8 · **Depends on**: S13
- **Steps**:
  1. Move hotspotPick, locationDefs and pointerRouter (three-free) to src/scene/location/ and repoint LocationMode in the same commit.
  2. Draw a placeholder scene and the hotspots in location mode; hit-test in screen space.
  3. A talk hotspot emits player:talk; leave sends ascend.
- **Files**: `src/scene/location/hotspotPick.ts`, `src/scene/location/locationDefs.ts`, `src/scene/location/pointerRouter.ts`, `src/ui/scene2d/locationScene.ts`, `src/game-render/modes/location/LocationMode.ts`, `src/ui/Map2DContainer.tsx`
- **Tests**: Unit: screen-space hotspot hit-test returns the hotspot under a point, null outside. · Playwright: ?view=2d arrive, click talk, the dialogue panel opens.
- **Out of scope**: Camp art, portraits.

### S15 — 2D conversation view

- **Goal**: In conversation mode the 2D canvas shows the location scene dimmed behind the existing DialoguePanel, whose DialoguePortrait (PNG slot or label box) is unchanged.
- **Builder**: oc-agent · **Gate**: simplicity 0.9 · **Depends on**: S14
- **Steps**:
  1. Draw the current location scene with a named dim alpha in conversation mode.
- **Files**: `src/ui/scene2d/conversationScene.ts`, `src/ui/Map2DContainer.tsx`
- **Tests**: Playwright: ?view=2d open a dialogue, __DUNE__.mode() is conversation and the panel with its portrait box shows.
- **Out of scope**: Portrait sprites (P9).

### S16 — Audio in 2D

- **Goal**: In 2D the ambient audio follows the time of day and the mute toggle emits audio:changed.
- **Builder**: oc-agent · **Gate**: simplicity 0.9 · **Depends on**: S08
- **Steps**:
  1. Move audio/AudioManager.ts and ambient.ts (three-free) to src/audio/ and repoint ThreeContainer in the same commit.
  2. Create and dispose AudioManager in Map2DContainer; feed time of day; handle audio:mute.
- **Files**: `src/audio/AudioManager.ts`, `src/audio/ambient.ts`, `src/ui/ThreeContainer.tsx`, `src/ui/Map2DContainer.tsx`
- **Tests**: Moved audio unit tests pass. · Playwright: ?view=2d mute toggle updates StatusBar.
- **Out of scope**: New sounds.

### S17 — Whole e2e suite on 2D

- **Goal**: A second Playwright project runs every spec with view=2d and passes.
- **Builder**: session · **Gate**: simplicity 0.8 · **Depends on**: S11, S12, S15, S16, S09, S10, S115
- **Steps**:
  1. Add a view-2d project in playwright.config.ts that appends view=2d through helpers.enterGameFromTitle and parityDriver.
  2. Where a spec clicks the canvas, drive it through the WebMCP tools (S114) instead; fix selector or wait gaps only; a real missing feature becomes a new board slice before this one closes.
  3. Update CODEX.md test commands.
- **Files**: `playwright.config.ts`, `e2e/helpers.ts`, `e2e/parityDriver.ts`, `CODEX.md`
- **Tests**: npm test runs both projects green; assert the per-project test count.
- **Out of scope**: Text changes in specs.

### S114 — WebMCP action tools for play scripts

- **Goal**: The game page declares action tools (select place, travel, speak, choose dialogue option, advance time, pause) so a script can play the game without clicking the canvas.
- **Builder**: session · **Gate**: simplicity 0.9 · **Depends on**: S10
- **Steps**:
  1. Add src/ui/webmcp/actionTools.ts: each tool calls the same runtime command the buttons use (CommandWiring / pickDispatch), with a one-sentence description and a closed answer shape (ok, or refused with the player-facing reason).
  2. Register them in registerTools.ts next to the read tools.
- **Files**: `src/ui/webmcp/actionTools.ts`, `src/ui/webmcp/actionTools.test.ts`, `src/ui/webmcp/registerTools.ts`
- **Tests**: Unit: each action tool maps to its runtime command and returns its closed shape, including a refusal.
- **Out of scope**: New game rules; tools only call existing commands.

### S115 — Play scripts test the game through WebMCP

- **Goal**: Local play scripts open the game in Chromium, call its WebMCP tools (Chrome's modelContext testing API), and prove the opening loop end to end; this is the main e2e proof from now on.
- **Builder**: session · **Gate**: simplicity 0.8 · **Depends on**: S114
- **Steps**:
  1. Add e2e/play/playThroughTools.ts: a helper that lists the page's tools and calls one by name, reporting any tool not listed as not-proved.
  2. Add e2e/play/opening.play.spec.ts: title → new campaign → briefing → travel to the first clan → speak → first trust, all by tool calls; Playwright only opens the page and takes screenshots.
  3. Add an npm script test:play and name it in CODEX.md as the screen-tier proof.
- **Files**: `e2e/play/playThroughTools.ts`, `e2e/play/opening.play.spec.ts`, `package.json`, `CODEX.md`
- **Tests**: npm run test:play passes locally; assert the tool count and the spec count.
- **Out of scope**: Rewriting the existing click-based specs (S17 decides which stay).

## P2 Pixel-art pipeline

### S18 — Bible palette tokens

- **Goal**: theme.ts tokens are named and coloured after the bible palette (salt white, rust red, teal dusk, amber glass) and all callers use them.
- **Builder**: oc-agent · **Gate**: simplicity 1.0 · **Depends on**: S03
- ❓ **Decision**: Use these four hex values for salt white, rust red, teal dusk and amber glass (swatch attached), yes?
- **Steps**:
  1. Rename sandCrest, sandMid, sandShadow, spiceBlue, gold to bible names in src/ui/theme.ts with the approved hex values.
  2. Update the callers, titleStyles and DialoguePanel.styles; drop the terrain-shader comment.
  3. Update the index.html inline colour.
- **Files**: `src/ui/theme.ts`, `src/ui/title/titleStyles.ts`, `src/ui/DialoguePanel.styles.ts`, `index.html`
- **Tests**: rg for the old token names finds nothing. · Unit and e2e green.
- **Out of scope**: Site palette.

### S19 — Sprite registry with procedural placeholders

- **Goal**: Map and scenes draw every game object through one drawSprite(id) call that falls back to a procedural placeholder.
- **Builder**: session · **Gate**: simplicity 0.8 · **Depends on**: S13, S14, S18
- **Steps**:
  1. Add src/ui/sprites/spriteIds.ts (wreck, pantown, city, skiff, player, storm, hotspot, portrait frame).
  2. Add src/ui/sprites/placeholders.ts: one small canvas-shape drawer per id in palette colours.
  3. Make drawMap and locationScene draw through drawSprite.
- **Files**: `src/ui/sprites/spriteIds.ts`, `src/ui/sprites/placeholders.ts`, `src/ui/sprites/drawSprite.ts`, `src/ui/sprites/spriteIds.test.ts`
- **Tests**: Unit: every sprite id has a placeholder drawer (pure map check).
- **Out of scope**: PNG loading.

### S20 — PNG atlas overrides placeholders

- **Goal**: A PNG atlas plus JSON frame map in public/assets/sprites replaces a placeholder when present, and atlas size has a budget.
- **Builder**: session · **Gate**: simplicity 0.8 · **Depends on**: S19
- **Steps**:
  1. Add src/ui/sprites/atlas.ts: load atlas JSON and image; drawSprite uses a frame when it exists, else the placeholder.
  2. Add a named public/assets/sprites byte budget to scripts/check-bundle-size.mjs; note it in CODEX.md.
- **Files**: `src/ui/sprites/atlas.ts`, `src/ui/sprites/frameLookup.ts`, `src/ui/sprites/frameLookup.test.ts`, `scripts/check-bundle-size.mjs`, `CODEX.md`
- **Tests**: Unit: frameLookup returns a frame for a known id and frame index, null otherwise.
- **Out of scope**: Making the art.

### S21 — Art spec for Babak

- **Goal**: docs/PRD/saltglass/02-art-spec.md lists every sprite, portrait, backdrop and parallax layer with size, frames and palette.
- **Builder**: session · **Gate**: simplicity 0.9 · **Depends on**: S20
- ❓ **Decision**: Who makes the art: generated drafts that you approve sheet by sheet (recommended) rather than drawing it all yourself, yes?
- **Steps**:
  1. List sprite ids from spriteIds.ts with pixel size and frame counts; portraits for the 20 cast using the existing public/assets/portraits/<characterId>.png slot (named by the renamed character ids); camp backdrops; parallax layers for opening and endings; ASCII font.
  2. Name the atlas file layout the loader reads.
- **Files**: `docs/PRD/saltglass/02-art-spec.md`
- **Tests**: 
- **Out of scope**: Drawing.

### S22 — Bake the Dragonfly sprite frames

- **Goal**: A one-time script renders the vehicle-shop ornithopter model into palette-quantised pixel-art Dragonfly frames saved in public/assets/sprites/dragonfly.
- **Builder**: session · **Gate**: simplicity 0.8 · **Depends on**: S20, S18
- ❓ **Decision**: Do the baked Dragonfly frames (contact sheet attached) look right?
- **Steps**:
  1. Add scripts/bake-dragonfly.mjs: open the standalone vehicle-shop/ornihopter page in headless Playwright, render 8 headings x a named wing-frame count, downscale and quantise to the palette tokens.
  2. Write dragonfly.png and dragonfly.json in atlas format; add npm script dragonfly:bake; three stays a devDependency only for this.
  3. Note the bake in CODEX.md.
- **Files**: `scripts/bake-dragonfly.mjs`, `public/assets/sprites/dragonfly.png`, `public/assets/sprites/dragonfly.json`, `package.json`, `CODEX.md`
- **Tests**: npm run dragonfly:bake writes both files; frameLookup finds every heading.
- **Out of scope**: Using the Dragonfly in game.

### S23 — Art batch 1: map and places

- **Goal**: Map tiles, wreck, pan-town, city and skiff sprites exist per the art spec and load in the game.
- **Builder**: babak · **Gate**: simplicity 0.9 · **Depends on**: S21
- **Steps**:
  1. Make or approve the sheets named in 02-art-spec.md for the map.
  2. Drop them into public/assets/sprites.
- **Files**: `public/assets/sprites/map.png`, `public/assets/sprites/map.json`
- **Tests**: Game shows the art instead of placeholders; sprite budget passes.
- **Out of scope**: Portraits, parallax.

### S24 — Art batch 2: portraits and camp backdrops

- **Goal**: Portraits for the 20 cast (named by the new character ids) and the camp backdrops exist per the art spec.
- **Builder**: babak · **Gate**: simplicity 0.9 · **Depends on**: S21, S51
- **Steps**:
  1. Make or approve portrait and backdrop sheets.
  2. Drop portraits into public/assets/portraits/<characterId>.png and backdrops into public/assets/sprites.
- **Files**: `public/assets/portraits/`, `public/assets/sprites/camps.png`, `public/assets/sprites/camps.json`
- **Tests**: Sprite budget passes; every character id has a portrait file.
- **Out of scope**: Parallax.

### S25 — Art batch 3: parallax layers

- **Goal**: Parallax layers for the opening and the endings exist per the art spec.
- **Builder**: babak · **Gate**: simplicity 1.0 · **Depends on**: S21
- **Steps**:
  1. Make or approve sky, salt flat, dune and wreck layers.
  2. Drop them into public/assets/sprites/parallax.
- **Files**: `public/assets/sprites/parallax/`
- **Tests**: Sprite budget passes.
- **Out of scope**: Code.

## P3 Switch to 2D and retire three.js

### S26 — Babak plays the 2D path

- **Goal**: Babak plays ?view=2d end to end and says go or no-go for making it the default.
- **Builder**: babak · **Gate**: simplicity 0.9 · **Depends on**: S17, S19
- ❓ **Decision**: Is ?view=2d good enough to become the default, yes?
- **Steps**:
  1. Tell Babak up front: the 3D figure-card portraits do not exist in 2D; DialoguePortrait's label box (or a PNG dropped in public/assets/portraits) stands in until the camp-scene slice.
  2. Babak plays ?view=2d from title through the first tithe.
  3. Record findings on the board; each defect becomes a slice.
- **Files**: `docs/PRD/saltglass/02-stage-index.md`
- **Tests**: 
- **Out of scope**: Story.

### S27 — Make 2D the default

- **Goal**: The game opens in 2D, ?view=3d still opens the old path untested for one slice, and e2e runs 2D only.
- **Builder**: oc-agent · **Gate**: simplicity 0.9 · **Depends on**: S26
- **Steps**:
  1. Flip the switch in App.tsx so 2D is default and view=3d selects ThreeContainer.
  2. Make the default Playwright project 2D and remove the 3D and view-2d duplicate projects.
     Changed by the advisor (04-decisions.md): one project stays pinned to ?view=3d until S28;
     only the view-2d project goes.
- **Files**: `src/App.tsx`, `playwright.config.ts`, `e2e/helpers.ts`
- **Tests**: npm test green; test count asserted.
- **Out of scope**: Deleting 3D.

### S28 — Remove the 3D runtime path

- **Goal**: Nothing under src outside src/game-render imports three or game-render, and the app has no 3D option.
- **Builder**: session · **Gate**: simplicity 0.9 · **Depends on**: S27
- **Steps**:
  1. Delete ThreeContainer.tsx, sceneInput.ts and the view switch.
  2. Add an ESLint no-restricted-imports rule for three and game-render on src files outside src/game-render.
- **Files**: `src/App.tsx`, `src/ui/ThreeContainer.tsx`, `src/ui/sceneInput.ts`, `eslint.config.js`
- **Tests**: npm run lint flags any three or game-render import in src outside game-render. · Full e2e green.
- **Out of scope**: Bundle and tooling settings.

### S29 — Bundle without three

- **Goal**: The build ships no three chunk, and the budgets and the CODEX budget table match a 2D game.
- **Builder**: session · **Gate**: simplicity 0.9 · **Depends on**: S28
- **Steps**:
  1. Move three and @types/three to devDependencies.
  2. Cut the three and shop manualChunks branches in vite.config.ts and their budgets; add a named budget for the 2D renderer chunk.
  3. Update the CODEX.md stack and budget table.
- **Files**: `package.json`, `vite.config.ts`, `scripts/check-bundle-size.mjs`, `CODEX.md`
- **Tests**: npm run build passes the budgets and dist has no three-core chunk.
- **Out of scope**: CI and Playwright flags; deleting source.

### S30 — CI and Playwright without GPU

- **Goal**: Playwright drops the ANGLE GPU flags and CI runs e2e without Xvfb.
- **Builder**: session · **Gate**: simplicity 1.0 · **Depends on**: S28
- **Steps**:
  1. Drop the ANGLE GPU flags in playwright.config.ts.
  2. Drop xvfb-run and the GPU comments in .github/workflows/ci.yml; update the CODEX.md test notes.
- **Files**: `playwright.config.ts`, `.github/workflows/ci.yml`, `CODEX.md`
- **Tests**: CI green without Xvfb; local npm test green.
- **Out of scope**: Worker count; bundle.

### S31 — Delete dead 3D render code

- **Goal**: src/game-render holds no code the game runs; it is deleted, and CLAUDE.md and CODEX.md no longer name it.
- **Builder**: session · **Gate**: simplicity 0.9 · **Depends on**: S29, S30
- ❓ **Decision**: The bible keeps the 3D code unused in the repo, but your rules forbid dead code: delete src/game-render now, since git history keeps it, yes?
- **Steps**:
  1. Confirm every three-free survivor was moved (SceneModes, debug, audio, atmosphere, location helpers, factionColors; FlightPath only if 2D uses it).
  2. Delete the rest of src/game-render and its tests; drop its lint rule.
  3. Update the CLAUDE.md non-negotiables (no game-render; src/scene and src/audio are render-neutral) and the CODEX.md layout lines.
- **Files**: `src/game-render/`, `eslint.config.js`, `CLAUDE.md`, `CODEX.md`
- **Tests**: tsc, lint, unit and e2e green; unit test count drops by the deleted tests only.
- **Out of scope**: Shop folders.

### S32 — Delete unused shops

- **Goal**: Only the ornithopter shop the Dragonfly bake needs remains; other shops, their scripts, aliases and lint fences are gone.
- **Builder**: session · **Gate**: simplicity 0.9 · **Depends on**: S22, S31
- ❓ **Decision**: Delete every shop except the ornithopter the Dragonfly bake needs, yes?
- **Steps**:
  1. Delete character-shop/, landscape-shop/ and vehicle-shop/harvester.
  2. Remove shop:*, cast:*, land:* npm scripts except dragonfly:bake, the @cast/@land aliases, scripts/new-shop*, shoot*.mjs.
  3. Adjust check-shops.mjs and the hook's shop:check to the one remaining shop; update CODEX.md.
- **Files**: `character-shop/`, `landscape-shop/`, `vehicle-shop/harvester/`, `package.json`, `vite.config.ts`, `tsconfig.json`, `eslint.config.js`, `scripts/check-shops.mjs`, `.githooks/pre-commit`, `CODEX.md`
- **Tests**: sh .githooks/pre-commit green; npm run dragonfly:bake still works.
- **Out of scope**: Game code.

## P4 Saves and engine cuts

### S33 — Fresh Saltglass save store

- **Goal**: Saltglass saves live in a new store, any save whose version is not the current one loads as no save, and the migration chain is gone.
- **Builder**: session · **Gate**: simplicity 0.8 · **Depends on**: S02
- ❓ **Decision**: Old Dune saves cannot follow the new story: start fresh under a new save store, drop the migration code, and discard saves on every later shape change (recommended), yes?
- **Steps**:
  1. Split persistence.ts (200 lines) first; set DB_NAME to a named Saltglass constant.
  2. Reset SCHEMA_VERSION to 1 and treat any other version as no save instead of migrating.
  3. Delete saveMigration.ts, saveMigration.v5.ts, legacySaveMigration fixture and their five test files.
- **Files**: `src/game-engine/persistence.ts`, `src/game-engine/state/schema.ts`, `src/game-engine/saveMigration.ts`, `src/game-engine/saveMigration.v5.ts`, `src/game-engine/legacySaveMigration.fixture.ts`
- **Tests**: Unit: a save with another version loads as no save; save/load round-trip passes. · e2e reload specs green.
- **Out of scope**: Id renames.

### S34 — Cut the faction sandbox

- **Goal**: The quarantined faction sandbox (faction/, AISystem, factionProfiles) is deleted after confirming nothing live reads it.
- **Builder**: session · **Gate**: simplicity 0.9 · **Depends on**: S33
- **Steps**:
  1. Trace readers of factionProfiles and AISystem from GameLoop and dayRunner; stop if a live reader exists.
  2. Delete game-engine/faction/, AISystem.ts, data/factionProfiles.ts, their tests and the schema exclusion.
  3. Raise SCHEMA_VERSION (saved state changed shape) and regenerate e2e parity fixtures in the same commit.
- **Files**: `src/game-engine/faction/`, `src/game-engine/AISystem.ts`, `src/data/factionProfiles.ts`, `src/types.ts`, `src/game-engine/state/schema.ts`, `e2e/fixtures/`
- **Tests**: dayRunner.quarantine.test updated or removed with reason; parity spec green.
- **Out of scope**: Other systems.

### S35 — Prepare the prescience cut

- **Goal**: sim/visibleState.ts is split under the cap and regionDiscovery.ts lives in desert/, so prescience can be cut cleanly.
- **Builder**: oc-agent · **Gate**: simplicity 1.0 · **Depends on**: S33
- **Steps**:
  1. Split sim/visibleState.ts (199 lines) at a natural seam.
  2. Move prescience/regionDiscovery.ts and its test to desert/ and repoint imports.
- **Files**: `src/game-engine/sim/visibleState.ts`, `src/game-engine/prescience/regionDiscovery.ts`, `src/game-engine/desert/regionDiscovery.ts`
- **Tests**: Unit green; no behaviour change.
- **Out of scope**: Cutting prescience.

### S36 — Replace the four prescience gates

- **Goal**: Remote orders, hidden-wreck sensing, raid warning and visible state no longer read prescience, and follow the decided rule.
- **Builder**: session · **Gate**: simplicity 0.8 · **Depends on**: S35, S34
- ❓ **Decision**: With prescience gone: remote orders and finding hidden wrecks wait for the repaired Dragonfly, and raids give a fixed warning of a named number of days (recommended), yes?
- **Steps**:
  1. Replace the gates in EconomySystem canOrderRemotely, prospectRun canSenseHidden, raidRun raidWarningDays and visibleState with the decided rule, named constants only.
  2. Route the Dragonfly-dependent gates through one canUseDragonfly(world) helper that returns false until the Dragonfly state slice makes it real.
- **Files**: `src/game-engine/EconomySystem.ts`, `src/game-engine/economy/endgameOps.ts`, `src/game-engine/economy/prospectRun.ts`, `src/game-engine/economy/raidRun.ts`, `src/game-engine/sim/visibleState.ts`, `src/game-engine/dragonfly/canUseDragonfly.ts`
- **Tests**: Unit test for each replaced gate; parity green.
- **Out of scope**: Deleting the module.

### S37 — Delete prescience

- **Goal**: The prescience module, Player.prescience, the ritual and its crew-UI lines are gone.
- **Builder**: session · **Gate**: simplicity 1.0 · **Depends on**: S36
- **Steps**:
  1. Delete prescience/, Player.prescience, attemptRitual and ritual flags.
  2. Remove prescience from CrewPanel, CrewCard and crewCardHelpers.
  3. Raise SCHEMA_VERSION (saved state changed shape) and regenerate e2e parity fixtures in the same commit.
- **Files**: `src/game-engine/prescience/`, `src/types.ts`, `src/ui/CrewPanel.tsx`, `src/ui/CrewCard.tsx`, `src/ui/crewCardHelpers.ts`, `e2e/fixtures/`
- **Tests**: rg -i prescience in src finds none; unit and parity green.
- **Out of scope**: The Grey.

### S38 — Grey storm state

- **Goal**: Storms exist in world state with position and heading and move each day deterministically, replacing static worm sightings.
- **Builder**: session · **Gate**: simplicity 0.9 · **Depends on**: S33
- ❓ **Decision**: Storms spawn on average every named number of days and cross the map in a named number of days, which sets where new glass appears (numbers in the PR), yes?
- **Steps**:
  1. Add storms[] to WorldState and a pure stepStorms(storms, rng) with named spawn and speed constants set to the decided values.
  2. Delete worms/ and the wormsign site kind.
  3. Raise SCHEMA_VERSION (saved state changed shape) and regenerate e2e parity fixtures in the same commit.
- **Files**: `src/types.ts`, `src/game-engine/grey/storms.ts`, `src/game-engine/grey/storms.test.ts`, `src/game-engine/worms/`, `src/game-engine/desert/sites.ts`, `e2e/fixtures/`
- **Tests**: Unit: same seed gives same path; storms stay inside the map.
- **Out of scope**: Effects on crews.

### S39 — Grey storm effects

- **Goal**: A storm passing a field buries crews there and leaves a new glass field behind, replacing the worm roll.
- **Builder**: session · **Gate**: simplicity 0.9 · **Depends on**: S38
- ❓ **Decision**: A Grey storm only buries crews and leaves fields, and does not block travel routes (recommended), yes?
- **Steps**:
  1. Replace wormRisk/resolveWorm in troops/harvest.ts and the worm roll in harvestRun.ts with a storm-overlap check.
  2. Spawn a fading field along the storm trail, reusing the sighting fade.
  3. Delete harvest.worm.test.ts; add storm tests.
  4. Raise SCHEMA_VERSION (saved state changed shape) and regenerate e2e parity fixtures in the same commit.
- **Files**: `src/game-engine/troops/harvest.ts`, `src/game-engine/economy/harvestRun.ts`, `src/game-engine/grey/stormEffects.ts`, `src/game-engine/grey/stormEffects.test.ts`, `e2e/fixtures/`
- **Tests**: Unit: crew under a storm is buried; a trail spawns a field that fades.
- **Out of scope**: Drawing storms; Ren caught in a storm.

### S40 — Draw the Grey on the map

- **Goal**: Storms show on the 2D map as moving ASCII-textured patches.
- **Builder**: session · **Gate**: simplicity 0.9 · **Depends on**: S38, S19
- **Steps**:
  1. Add a pure ASCII storm cell generator (seeded characters per cell) and draw it at storm positions.
- **Files**: `src/ui/map2d/asciiStorm.ts`, `src/ui/map2d/asciiStorm.test.ts`, `src/ui/map2d/drawMap.ts`
- **Tests**: Unit: generator output is deterministic and sized to the storm radius.
- **Out of scope**: Storm sounds.

## P5 Names and wording

### S41 — Speaker guard test

- **Goal**: A unit test fails if any dialogue speaker string matches neither a character name nor a known archetype.
- **Builder**: oc-agent · **Gate**: simplicity 0.9 · **Depends on**: S02
- **Steps**:
  1. Add a named archetype list and a test walking every dialogue tree speaker against characters.ts names.
- **Files**: `src/data/speakerArchetypes.ts`, `src/data/dialogue/speakers.test.ts`
- **Tests**: Test passes now and fails when a name changes alone.
- **Out of scope**: Renames.

### S42 — Rename characters and speakers

- **Goal**: Every character name, archetype speaker and speaker string follows the bible mapping in one commit.
- **Builder**: session · **Gate**: simplicity 0.9 · **Depends on**: S41, S03
- **Steps**:
  1. Rename names in characters.ts per the bible map; fold Corvin's lines into Auditor Sable Venn.
  2. Rename every speaker string and archetype (Fremen Naib, Harkonnen Overseer, ...) to bible equivalents.
  3. Run the customer-words skill on every changed player-facing string; list old -> new in the PR body.
  4. Update e2e and unit assertions on names.
- **Files**: `src/data/characters.ts`, `src/data/speakerArchetypes.ts`, `src/data/dialogue/`, `src/data/dialogues-*.ts`, `e2e/`
- **Tests**: Speaker guard test green; e2e green.
- **Out of scope**: Dialogue body text; ids.

### S43 — Place mapping table

- **Goal**: docs/PRD/saltglass/03-place-map.md maps each of the 19 places and their regions to a bible name, marking which sietch becomes The Tern's Keel and the three invented wreck names.
- **Builder**: session · **Gate**: simplicity 0.8 · **Depends on**: S02
- ❓ **Decision**: Approve this place table, which also decides which clan you meet first and when each wreck opens (three invented names marked), yes?
- **Steps**:
  1. Draft the table: 11 sietches to wrecks (8 bible names plus 3 invented in the bible's style, marked), Arrakeen to Port Lumen, Carthag to Cinderhold, the 4 stations, smuggler den and field camp to pan towns.
  2. Mark beside each row the act and story gate that makes it reachable today, so the choice of first clan is visible.
- **Files**: `docs/PRD/saltglass/03-place-map.md`
- **Tests**: 
- **Out of scope**: Code.

### S44 — Rename places

- **Goal**: All 19 places and their regions show the approved names.
- **Builder**: session · **Gate**: simplicity 0.9 · **Depends on**: S42, S43
- **Steps**:
  1. Update names in villages*.ts, regions.json and sietches.ts per 03-place-map.md.
  2. Run the customer-words skill on every changed player-facing string; list old -> new in the PR body.
  3. Update e2e and unit name assertions.
- **Files**: `src/data/villages.ts`, `src/data/villages.wider.ts`, `src/data/villages.farside.ts`, `src/data/regions.json`, `src/data/sietches.ts`, `e2e/`
- **Tests**: e2e green; rg for old place names in src/data finds none.
- **Out of scope**: Place ids; story gating.

### S45 — Rename factions shown to players

- **Goal**: Faction names in factions.json and every panel follow the bible.
- **Builder**: session · **Gate**: simplicity 0.9 · **Depends on**: S42
- **Steps**:
  1. Rename names and descriptions in factions.json; update FactionPanel labels.
  2. Run the customer-words skill on every changed player-facing string; list old -> new in the PR body.
- **Files**: `src/data/factions.json`, `src/ui/FactionPanel.tsx`
- **Tests**: UI and e2e assertions updated and green.
- **Out of scope**: Faction ids.

### S46 — Wording pass: guidance copy

- **Goal**: Objective, guidance, coach-mark, confirm and difficulty copy use bible terms (saltglass, marks, tithe, wreck, skiff, rake crew).
- **Builder**: session · **Gate**: simplicity 0.9 · **Depends on**: S44, S45
- **Steps**:
  1. Rewrite objectiveCopy, centreGuidanceCopy, coachMarkCopy, confirmCopy and title/difficultyCopy.
  2. Run the customer-words skill on every changed player-facing string; list old -> new in the PR body.
  3. Update centreGuidance.test, giftButtonVisibility.test and e2e text.
- **Files**: `src/ui/objectiveCopy.ts`, `src/ui/centreGuidanceCopy.ts`, `src/ui/coachMarkCopy.ts`, `src/ui/confirmCopy.ts`, `src/ui/title/difficultyCopy.ts`
- **Tests**: Unit and e2e green.
- **Out of scope**: Panels.

### S47 — Wording pass: pledge, gift, village and crew panels

- **Goal**: Text in PledgePanel, GiftPanel, VillagePanel and CrewCard uses bible terms.
- **Builder**: session · **Gate**: simplicity 0.8 · **Depends on**: S46
- **Steps**:
  1. Rewrite the strings in the four panels; split any file pushed past 200 lines.
  2. Run the customer-words skill on every changed player-facing string; list old -> new in the PR body.
  3. Update their tests.
- **Files**: `src/ui/PledgePanel.tsx`, `src/ui/GiftPanel.tsx`, `src/ui/VillagePanel.tsx`, `src/ui/CrewCard.tsx`
- **Tests**: Unit and e2e green; line counts checked.
- **Out of scope**: Identifiers.

### S48 — Wording pass: ledger, settlement, prompt, hint and status

- **Goal**: Text in QuotaLedger, SettlementModal (and helpers), ActionPrompt, ViewHint and StatusBar uses bible terms.
- **Builder**: session · **Gate**: simplicity 0.9 · **Depends on**: S47
- **Steps**:
  1. Rewrite the strings in these panels; split any file pushed past 200 lines.
  2. Run the customer-words skill on every changed player-facing string; list old -> new in the PR body.
  3. Update their tests.
- **Files**: `src/ui/QuotaLedger.tsx`, `src/ui/SettlementModal.tsx`, `src/ui/SettlementModal.helpers.ts`, `src/ui/ActionPrompt.tsx`, `src/ui/ViewHint.tsx`, `src/ui/StatusBar.tsx`
- **Tests**: Unit and e2e green; line counts checked.
- **Out of scope**: Identifiers.

### S49 — Wording pass: engine messages

- **Goal**: Event-log and refusal messages from the engine use bible terms.
- **Builder**: session · **Gate**: simplicity 0.9 · **Depends on**: S39, S46
- **Steps**:
  1. Rewrite player-facing strings in harvestRun, travel/rules refusals, endgame texts and event messages.
  2. Run the customer-words skill on every changed player-facing string; list old -> new in the PR body.
- **Files**: `src/game-engine/economy/harvestRun.ts`, `src/game-engine/travel/rules.ts`, `src/game-engine/acts/endgame.ts`
- **Tests**: Unit and e2e green.
- **Out of scope**: Endgame logic.

### S50 — Saltglass title in game

- **Goal**: The title screen, loading text, header and page title say Saltglass with a bible tagline.
- **Builder**: session · **Gate**: simplicity 0.8 · **Depends on**: S18, S03
- **Steps**:
  1. Change the TitleHome wordmark and tagline, App.tsx title and loading text, and index.html <title>.
  2. Run the customer-words skill on every changed player-facing string; list old -> new in the PR body.
  3. Update title.spec and game.spec text checks.
- **Files**: `src/ui/title/TitleHome.tsx`, `src/App.tsx`, `index.html`, `e2e/title.spec.ts`
- **Tests**: e2e green.
- **Out of scope**: Site.

## P6 Id and term renames

### S51 — Rename character ids

- **Goal**: Character ids, met.* flag keys and the portrait README table follow the new names, freeing the id orrin before factions take it.
- **Builder**: oc-agent · **Gate**: simplicity 0.9 · **Depends on**: S42, S33
- **Steps**:
  1. Mechanical rename only: no other edits in this slice.
  2. Rename ids in characters.ts, dialogueStates*.ts, tests and met.* flags with engineFlags.ts; update the id table in public/assets/portraits/README.md.
  3. Raise SCHEMA_VERSION (saved state changed shape) and regenerate e2e parity fixtures in the same commit.
- **Files**: `src/data/characters.ts`, `src/data/dialogueStates.ts`, `src/game-engine/dialogue/engineFlags.ts`, `public/assets/portraits/README.md`, `e2e/fixtures/`
- **Tests**: flagCoverage and speaker tests green; rg for old character ids finds none.
- **Out of scope**: Story text.

### S52 — Rename faction ids

- **Goal**: FactionId and every faction id follow the bible (orrin, malvane, company, clans, runners, pantowns).
- **Builder**: oc-agent · **Gate**: simplicity 0.9 · **Depends on**: S51, S34, S45
- **Steps**:
  1. Mechanical rename only: no other edits in this slice.
  2. Change FactionId in types.ts and every production, data and test use.
  3. Raise SCHEMA_VERSION (saved state changed shape) and regenerate e2e parity fixtures in the same commit.
- **Files**: `src/types.ts`, `src/data/factions.json`, `src/runtime/VisitPolicy.ts`, `src/game-engine/`, `src/ui/`, `e2e/fixtures/`
- **Tests**: rg for old faction id strings in src and e2e finds none; full gate green.
- **Out of scope**: Place ids.

### S53 — Rename place ids

- **Goal**: All 19 place ids, their group_/field_ ids and place-named flag constants follow the new names.
- **Builder**: oc-agent · **Gate**: simplicity 0.8 · **Depends on**: S44, S52
- **Steps**:
  1. Mechanical rename only: no other edits in this slice.
  2. Split TravelSystem.ts (197) and openingObjectives.ts (200) first if lines grow.
  3. Rename ids in data and production files; rename TRAVEL_RED_WALL_FLAG, TABR_DILEMMA_SHOWN_FLAG and their keys together with engineFlags.ts.
  4. Raise SCHEMA_VERSION (saved state changed shape) and regenerate e2e parity fixtures in the same commit.
- **Files**: `src/data/`, `src/runtime/openingBriefing.ts`, `src/ui/coachMarkTarget.ts`, `src/game-engine/TravelSystem.ts`, `src/game-engine/acts/openingObjectives.ts`, `src/game-engine/dialogue/engineFlags.ts`, `e2e/fixtures/`
- **Tests**: flagCoverage test green; rg for old place ids finds none.
- **Out of scope**: Story tree ids.

### S54 — Free the word wreck in desert sites

- **Goal**: The desert site kind wreck becomes hulk and spice_blow becomes a glass term.
- **Builder**: oc-agent · **Gate**: simplicity 0.9 · **Depends on**: S38
- **Steps**:
  1. Mechanical rename only: no other edits in this slice.
  2. Rename the site kinds and tests in desert/.
  3. Raise SCHEMA_VERSION and regenerate parity fixtures if sites are saved or hashed.
- **Files**: `src/game-engine/desert/sites.ts`, `e2e/fixtures/`
- **Tests**: Unit green; parity green.
- **Out of scope**: Sietch rename.

### S55 — sietch to wreck: state and types

- **Goal**: WorldState and types say wreck (wrecks, WreckState, homeWreckId, ...) instead of sietch.
- **Builder**: oc-agent · **Gate**: simplicity 0.9 · **Depends on**: S53, S54
- **Steps**:
  1. Mechanical rename only: no other edits in this slice.
  2. Rename the WorldState field, types and fields; update all users.
  3. Raise SCHEMA_VERSION (saved state changed shape) and regenerate e2e parity fixtures in the same commit.
- **Files**: `src/types.ts`, `src/game-engine/`, `src/ui/`, `e2e/fixtures/`
- **Tests**: Full gate green.
- **Out of scope**: File and module names.

### S56 — sietch to wreck: modules and files

- **Goal**: sietch/, SietchSystem, SietchVisitSystem and data/sietches.ts are renamed to wreck names, with the remaining identifiers.
- **Builder**: oc-agent · **Gate**: simplicity 1.0 · **Depends on**: S55
- **Steps**:
  1. Mechanical rename only: no other edits in this slice.
  2. git mv the folder and files; rename remaining sietch identifiers and comments.
- **Files**: `src/game-engine/sietch/`, `src/game-engine/SietchSystem.ts`, `src/game-engine/SietchVisitSystem.ts`, `src/data/sietches.ts`
- **Tests**: rg -i sietch in src finds none; full gate green.
- **Out of scope**: Spice.

### S57 — spice to glass

- **Goal**: Spice identifiers (player.spice, SpiceField, spiceFields, GIFT_SPICE_COST, spiceSkill) become glass names.
- **Builder**: oc-agent · **Gate**: simplicity 0.8 · **Depends on**: S56, S37
- **Steps**:
  1. Mechanical rename only: no other edits in this slice.
  2. Split quota.ts (200) first if touched; rename identifiers, files and comments.
  3. Raise SCHEMA_VERSION (saved state changed shape) and regenerate e2e parity fixtures in the same commit.
- **Files**: `src/types.ts`, `src/data/spiceFields.ts`, `src/game-engine/`, `src/ui/`, `e2e/fixtures/`
- **Tests**: rg -i spice in src finds none; full gate green.
- **Out of scope**: Quota.

### S58 — quota to tithe

- **Goal**: The quota module, QuotaState, quota.* flags and QuotaLedger become tithe names.
- **Builder**: oc-agent · **Gate**: simplicity 0.9 · **Depends on**: S57, S48
- **Steps**:
  1. Mechanical rename only: no other edits in this slice.
  2. git mv quota/ to tithe/ and QuotaLedger.tsx to TitheLedger.tsx; rename flags with engineFlags.ts and dialogueStates*.ts conditions.
  3. Raise SCHEMA_VERSION (saved state changed shape) and regenerate e2e parity fixtures in the same commit.
- **Files**: `src/game-engine/quota/`, `src/ui/QuotaLedger.tsx`, `src/game-engine/dialogue/engineFlags.ts`, `src/data/dialogueStates.ts`, `e2e/fixtures/`
- **Tests**: flagCoverage green; rg -i quota in src finds none.
- **Out of scope**: Tithe rules.

### S59 — solaris to marks

- **Goal**: Money identifiers say marks.
- **Builder**: oc-agent · **Gate**: simplicity 0.9 · **Depends on**: S58
- **Steps**:
  1. Mechanical rename only: no other edits in this slice.
  2. Rename solari/solaris identifiers and tests.
  3. Raise SCHEMA_VERSION (saved state changed shape) and regenerate e2e parity fixtures in the same commit.
- **Files**: `src/types.ts`, `src/game-engine/`, `src/ui/`, `e2e/fixtures/`
- **Tests**: rg -i solari in src finds none; gate green.
- **Out of scope**: Prices.

### S60 — Travel modes and equipment to skiffs

- **Goal**: TravelMode and equipment ids use skiff terms; long-range mode becomes dragonfly.
- **Builder**: oc-agent · **Gate**: simplicity 0.9 · **Depends on**: S59
- **Steps**:
  1. Mechanical rename only: no other edits in this slice.
  2. Rename foot|thopter|lr_thopter, thopter/heavy_harvester ids and hasThopter/hasHarvester.
  3. Raise SCHEMA_VERSION (saved state changed shape) and regenerate e2e parity fixtures in the same commit.
- **Files**: `src/game-engine/travel/`, `src/game-engine/troops/`, `src/game-engine/TravelSystem.ts`, `e2e/fixtures/`
- **Tests**: rg -i thopter in src finds none; gate green.
- **Out of scope**: Dragonfly rules.

### S61 — ecology to the Return

- **Goal**: RegionEcology becomes Return state (water, springs) and the act gate reads Return progress.
- **Builder**: oc-agent · **Gate**: simplicity 0.8 · **Depends on**: S60
- **Steps**:
  1. Mechanical rename only: no other edits in this slice.
  2. Rename the ecology/ module, fields vegetation/windtraps, ecologyDay and maxRegionVegetation; rewrite their comments.
  3. Raise SCHEMA_VERSION (saved state changed shape) and regenerate e2e parity fixtures in the same commit.
- **Files**: `src/game-engine/ecology/`, `src/game-engine/acts/transitions.ts`, `src/types.ts`, `e2e/fixtures/`
- **Tests**: Unit green; parity green.
- **Out of scope**: New Return rules.

## P7 New engine state

### S62 — Act structure

- **Goal**: ActId and transitions follow the bible beats (arrival, trust, trap, open war, choice).
- **Builder**: session · **Gate**: simplicity 0.9 · **Depends on**: S61
- ❓ **Decision**: Add a fifth act for the choice, rather than folding it into act 4 (recommended), yes?
- **Steps**:
  0. Decide whether act 1 still needs a prospected wreck (S36 left hidden-wreck finds ungated; S64 may take the gate back).
  1. Change ActId, ACT_ORDER and transition triggers per the decision; update act tests and openingObjectives.
  2. Raise SCHEMA_VERSION (saved state changed shape) and regenerate e2e parity fixtures in the same commit.
- **Files**: `src/game-engine/acts/transitions.ts`, `src/game-engine/acts/transitions.test.ts`, `src/game-engine/acts/openingObjectives.ts`, `e2e/fixtures/`
- **Tests**: Unit: each transition fires on its trigger only.
- **Out of scope**: Endings.

### S63 — Logbook state

- **Goal**: World state holds logbooks {shownToRen, burned, entries[]} with pure ops and dialogue flags.
- **Builder**: session · **Gate**: simplicity 0.9 · **Depends on**: S62
- **Steps**:
  1. Add the type, initial state, pure ops (addEntry, markShown, burn) and condition keys in engineFlags.ts.
  2. Raise SCHEMA_VERSION (saved state changed shape) and regenerate e2e parity fixtures in the same commit.
- **Files**: `src/types.ts`, `src/game-engine/logbooks/logbooks.ts`, `src/game-engine/logbooks/logbooks.test.ts`, `src/game-engine/dialogue/engineFlags.ts`, `e2e/fixtures/`
- **Tests**: Unit: burn is one-way; entries keep order.
- **Out of scope**: Logbook panel.

### S64 — Dragonfly state and unlock

- **Goal**: World state holds dragonfly buried|repaired and the repaired Dragonfly unlocks what Babak decides.
- **Builder**: session · **Gate**: simplicity 0.8 · **Depends on**: S63, S36
- ❓ **Decision**: The Dragonfly is found at the Weir in act 4, repaired with Marr, then gives fast travel (recommended), yes?
- **Steps**:
  1. Add dragonfly state; implement the decided find and repair steps and the unlock.
  2. Make canUseDragonfly read the repaired state, so remote orders and hidden-wreck sensing open with it.
  3. Raise SCHEMA_VERSION (saved state changed shape) and regenerate e2e parity fixtures in the same commit.
- **Files**: `src/types.ts`, `src/game-engine/dragonfly/dragonfly.ts`, `src/game-engine/dragonfly/dragonfly.test.ts`, `src/game-engine/dragonfly/canUseDragonfly.ts`, `src/game-engine/TravelSystem.ts`, `e2e/fixtures/`
- **Tests**: Unit: locked before repair, unlocked after.
- **Out of scope**: Story scenes.

### S65 — Weir state

- **Goal**: World state holds weir {found, ledgersObtained, sluicesOpen} with commands to reach it, get the ledgers and open the sluices.
- **Builder**: session · **Gate**: simplicity 0.9 · **Depends on**: S64
- ❓ **Decision**: Opening the sluices needs the repaired Dragonfly plus the Weir ledgers (recommended), yes?
- **Steps**:
  1. Add state, commands and handlers per the decision.
  2. Raise SCHEMA_VERSION (saved state changed shape) and regenerate e2e parity fixtures in the same commit.
- **Files**: `src/types.ts`, `src/game-engine/weir/weir.ts`, `src/game-engine/weir/weir.test.ts`, `src/runtime/commandHandlers.ts`, `e2e/fixtures/`
- **Tests**: Unit: sluices open only when the decided preconditions hold.
- **Out of scope**: Endings.

### S66 — Isra romance state

- **Goal**: World state holds romance.isra {affection, beat, left}; affection grows from The Tern's Keel trust plus time together.
- **Builder**: session · **Gate**: simplicity 0.9 · **Depends on**: S63
- ❓ **Decision**: Each romance beat needs a named Tern's Keel trust level plus a named count of shared activities (numbers in the PR), yes?
- **Steps**:
  1. Add state and a pure affection rule with named thresholds per beat.
  2. Raise SCHEMA_VERSION (saved state changed shape) and regenerate e2e parity fixtures in the same commit.
- **Files**: `src/types.ts`, `src/game-engine/romance/romance.ts`, `src/game-engine/romance/romance.test.ts`, `e2e/fixtures/`
- **Tests**: Unit: beats unlock at thresholds and never without trust.
- **Out of scope**: Time-together actions.

### S67 — Time with Isra actions

- **Goal**: The player can choose a scouting run, storm watch or camp evening, which costs time and raises affection as decided.
- **Builder**: session · **Gate**: simplicity 0.8 · **Depends on**: S66, S14
- ❓ **Decision**: Each Isra activity costs a named number of days and is offered only at The Tern's Keel once its trust passes a named level (numbers in the PR), yes?
- **Steps**:
  1. Add three commands and handlers with the decided costs and offer rule; show them as location actions.
  2. Run the customer-words skill on every changed player-facing string; list old -> new in the PR body.
- **Files**: `src/runtime/commandHandlers.ts`, `src/runtime/CommandWiring.ts`, `src/game-engine/romance/activities.ts`, `src/game-engine/romance/activities.test.ts`, `src/scene/location/locationDefs.ts`
- **Tests**: Unit per command; Playwright: choose a storm watch, time advances.
- **Out of scope**: Dialogue text.

### S68 — Ren caught in the Grey

- **Goal**: When a storm crosses Ren's position the decided consequence happens, and when Isra's third beat is due her rescue plays instead.
- **Builder**: session · **Gate**: simplicity 0.8 · **Depends on**: S39, S66
- ❓ **Decision**: When a storm catches Ren he loses a named number of days, unless Isra's third beat is due and she rescues him (recommended), yes?
- **Steps**:
  1. Add a pure check: storm overlaps the player's position or travel marker -> caught event.
  2. Apply the decided consequence; if romance.isra is at beat 3, advance the beat and flag the rescue scene instead.
  3. Raise SCHEMA_VERSION (saved state changed shape) and regenerate e2e parity fixtures in the same commit.
- **Files**: `src/game-engine/grey/caughtInGrey.ts`, `src/game-engine/grey/caughtInGrey.test.ts`, `src/game-engine/dayRunner.ts`, `e2e/fixtures/`
- **Tests**: Unit: overlap triggers once per storm; beat 3 turns it into the rescue.
- **Out of scope**: Rescue scene text.

### S69 — Company match choice

- **Goal**: A one-time act-3 choice sets match accepted|refused and changes the tithe and Venn as decided.
- **Builder**: session · **Gate**: simplicity 0.8 · **Depends on**: S62, S66
- ❓ **Decision**: Accepting cuts the tithe by a named factor and refusing raises it by a named factor (numbers in the PR), yes?
- **Steps**:
  1. Add match state and a tithe multiplier modifier; refused sets Venn hostile.
  2. Raise SCHEMA_VERSION (saved state changed shape) and regenerate e2e parity fixtures in the same commit.
- **Files**: `src/types.ts`, `src/game-engine/match/match.ts`, `src/game-engine/match/match.test.ts`, `src/game-engine/tithe/`, `e2e/fixtures/`
- **Tests**: Unit: one-time; multiplier applied each later cycle.
- **Out of scope**: Crew departure.

### S70 — Isra and her crews leave on the match

- **Goal**: Accepting the match removes The Tern's Keel rake crews and sets Isra as left.
- **Builder**: session · **Gate**: simplicity 0.9 · **Depends on**: S69
- **Steps**:
  1. Add crew removal in crews/placement; set romance.isra.left on accept.
- **Files**: `src/game-engine/crews/placement.ts`, `src/game-engine/match/matchEffects.ts`, `src/game-engine/match/matchEffects.test.ts`
- **Tests**: Unit: crews of that wreck gone, others untouched.
- **Out of scope**: Story text.

### S71 — Clan stance in open war

- **Goal**: In act 4 each clan fights beside Ren or stays out by the decided rule, and raid resolution counts the clans that fight.
- **Builder**: session · **Gate**: simplicity 0.9 · **Depends on**: S62
- ❓ **Decision**: In act 4 a clan fights beside you when its trust is at or above a named level and stays out below it (recommended), yes?
- **Steps**:
  1. Add a pure clanStance(world, clanId) -> fights|stays_out with named thresholds.
  2. Feed fighting clans into combat/resolve for raids in act 4.
- **Files**: `src/game-engine/war/clanStance.ts`, `src/game-engine/war/clanStance.test.ts`, `src/game-engine/combat/resolve.ts`
- **Tests**: Unit: stance follows the rule; resolve counts only fighting clans.
- **Out of scope**: Counter-raids.

### S72 — Clans raid back after Tamsin's training

- **Goal**: Once Tamsin has trained a clan, the player can order that clan to raid Malvane, resolved by the existing combat code.
- **Builder**: session · **Gate**: simplicity 0.9 · **Depends on**: S71
- ❓ **Decision**: Training a clan with Tamsin costs a named number of marks and days, and only trained clans can raid Malvane (numbers in the PR), yes?
- **Steps**:
  1. Add trained flags per clan and a train command with the decided cost.
  2. Add a counter-raid command that reuses combat/resolve.
  3. Raise SCHEMA_VERSION (saved state changed shape) and regenerate e2e parity fixtures in the same commit.
- **Files**: `src/game-engine/war/training.ts`, `src/game-engine/war/counterRaid.ts`, `src/game-engine/war/counterRaid.test.ts`, `src/runtime/commandHandlers.ts`, `e2e/fixtures/`
- **Tests**: Unit: untrained clans cannot raid; a trained clan's raid resolves through combat.
- **Out of scope**: Raid UI art.

### S73 — Endings

- **Goal**: EndingId has glass_with_isra, glass_alone, sea_with_isra, sea_alone plus losses, and evaluateEnding follows the decided conditions.
- **Builder**: session · **Gate**: simplicity 0.8 · **Depends on**: S63, S65, S70
- ❓ **Decision**: Sea = sluices open plus a named Return level, Glass = logs burned plus Malvane broken, and "with Isra" = she has not left (recommended), yes?
- **Steps**:
  1. Replace the win_/loss_ ids; rewrite evaluateEnding and isVictory; keep GoalOverlay showing the id until the ending-scene slice.
- **Files**: `src/game-engine/acts/transitions.ts`, `src/game-engine/acts/endings.ts`, `src/game-engine/acts/endings.test.ts`, `src/game-engine/dayRunner.ending.test.ts`
- **Tests**: Unit: each ending from its minimal state; dayRunner.ending test updated.
- **Out of scope**: Final choice commands; captions.

### S74 — Final choice replaces the Emperor demand

- **Goal**: The last act ends with Ren burning the logs or confessing, replacing submit/defy, the countdown and the Dune endgame beats.
- **Builder**: session · **Gate**: simplicity 0.9 · **Depends on**: S73
- ❓ **Decision**: Burning the logs or confessing opens only after Brannock hands over the sealed order (beat.order_given), yes?
- **Steps**:
  1. Delete impossibleDemand, submit/defy and the countdown from endgame.ts.
  2. Add beat.order_given to engineFlags.ts and burnLogs and confess commands, open only by the decided rule, feeding endings.
  3. Raise SCHEMA_VERSION (saved state changed shape) and regenerate e2e parity fixtures in the same commit.
- **Files**: `src/game-engine/acts/endgame.ts`, `src/game-engine/acts/endgame.test.ts`, `src/runtime/commandHandlers.ts`, `src/game-engine/dialogue/engineFlags.ts`, `e2e/fixtures/`
- **Tests**: Unit: each command is refused before the rule holds and sets the state the ending reads after.
- **Out of scope**: Scene text.

### S75 — Letter hook on the tithe cycle

- **Goal**: After each tithe settlement a letter from Aurel for that cycle is queued and shown.
- **Builder**: session · **Gate**: simplicity 0.9 · **Depends on**: S62
- **Steps**:
  1. Pure letterForCycle(cycle) -> letter id; show it via the event panel; no new timers.
- **Files**: `src/game-engine/letters/letters.ts`, `src/game-engine/letters/letters.test.ts`, `src/ui/LetterPanel.tsx`
- **Tests**: Unit: one letter per cycle, none twice.
- **Out of scope**: Letter text.

## P8 Story content

### S76 — Opening briefing and ledger

- **Goal**: The opening briefing and ledger tell Ren's takeover of Port Lumen and the first tithe in bible terms, with their story tree ids renamed.
- **Builder**: session · **Gate**: simplicity 0.8 · **Depends on**: S62
- **Steps**:
  1. Rewrite opening-briefing.ts, opening-ledger.ts and runtime/openingBriefing.ts; rename story/briefing and story/ledger in dialogue/index.ts.
  2. Keep node ids unique and every conversation ending so the dialogue structure tests and flagCoverage pass.
  3. Update the dialogueStates*.ts entries (root node ids, state ids) for these trees.
  4. Run the customer-words skill on every changed player-facing string; list old -> new in the PR body.
  5. Rewrite or delete, in this same slice, the e2e specs that test this flow (opening.spec, opening7, opening10 and the briefing checks in game.spec), and any sim agent line that drives it.
- **Files**: `src/data/dialogue/opening-briefing.ts`, `src/data/dialogue/opening-ledger.ts`, `src/runtime/openingBriefing.ts`, `src/data/dialogue/index.ts`, `e2e/opening.spec.ts`, `e2e/opening7.spec.ts`, `e2e/opening10.spec.ts`, `e2e/game.spec.ts`
- **Tests**: Dialogue structure tests and flagCoverage green; e2e green with the count asserted.
- **Out of scope**: Engine rules.

### S77 — First clan trust at The Tern's Keel

- **Goal**: The Red Wall trust scene becomes Ren's first meeting with Harrow at The Tern's Keel, keeping today's trust gate.
- **Builder**: session · **Gate**: simplicity 0.8 · **Depends on**: S76
- **Steps**:
  1. Rewrite opening-redwall-trust.ts as the Tern's Keel trust scene and rename story/redwall_trust and its file.
  2. Keep node ids unique and every conversation ending so the dialogue structure tests and flagCoverage pass.
  3. Update the dialogueStates*.ts entries (root node ids, state ids) for these trees.
  4. Run the customer-words skill on every changed player-facing string; list old -> new in the PR body.
  5. Rewrite or delete, in this same slice, the e2e specs that test this flow (opening2, opening4, opening8, opening11), and update the sim agents that drive it (reserve, dialoguePolicy, distressedCampaign, policyHelpers, reserveLine, investLine).
- **Files**: `src/data/dialogue/opening-redwall-trust.ts`, `src/data/dialogue/opening-redwall-trust.test.ts`, `src/data/dialogue/index.ts`, `src/game-engine/sim/agents/`, `src/game-engine/sim/reserveLine.ts`, `src/game-engine/sim/investLine.ts`, `e2e/opening2.spec.ts`, `e2e/opening4.spec.ts`, `e2e/opening8.spec.ts`, `e2e/opening11.spec.ts`
- **Tests**: Dialogue structure tests and flagCoverage green; e2e green with the count asserted.
- **Out of scope**: Changing the gate.

### S78 — Cut the Tabr dilemma

- **Goal**: The travel-time Tabr dilemma, its travel gate, flag, tree and specs are gone, since the bible has no such beat.
- **Builder**: session · **Gate**: simplicity 0.9 · **Depends on**: S77
- ❓ **Decision**: Cut the Tabr dilemma and its travel gate, since the bible has no such beat (recommended), yes?
- **Steps**:
  1. Delete opening-tabr-dilemma.ts and its test, story/tabr_dilemma, the dilemma branch in TravelSystem with TravelSystem.tabrDilemma.test.ts, and its flag in engineFlags.ts.
  2. Keep node ids unique and every conversation ending so the dialogue structure tests and flagCoverage pass.
  3. Update the dialogueStates*.ts entries that pointed at the dilemma.
  4. Rewrite or delete, in this same slice, the e2e specs that test this flow (opening3, opening5, opening9) and the sim agent lines that answer the dilemma.
  5. Raise SCHEMA_VERSION if the flag was saved.
- **Files**: `src/data/dialogue/opening-tabr-dilemma.ts`, `src/data/dialogue/index.ts`, `src/game-engine/TravelSystem.ts`, `src/game-engine/TravelSystem.tabrDilemma.test.ts`, `src/game-engine/dialogue/engineFlags.ts`, `src/game-engine/sim/agents/`, `e2e/opening3.spec.ts`, `e2e/opening5.spec.ts`, `e2e/opening9.spec.ts`
- **Tests**: Unit, flagCoverage and e2e green with the count asserted.
- **Out of scope**: Other travel rules.

### S79 — Act 1: Port Lumen

- **Goal**: Act 1 in Port Lumen tells Ren's arrival with Brannock, Odile and Harrow's envoy, and the first-tithe debrief.
- **Builder**: session · **Gate**: simplicity 0.8 · **Depends on**: S78
- **Steps**:
  1. Rewrite act1-palace.ts and opening-q1-debrief.ts; rename story/q1_debrief.
  2. Keep node ids unique and every conversation ending so the dialogue structure tests and flagCoverage pass.
  3. Update the dialogueStates*.ts entries (root node ids, state ids) for these trees.
  4. Run the customer-words skill on every changed player-facing string; list old -> new in the PR body.
  5. Rewrite or delete, in this same slice, the e2e specs that test this flow (opening6 and the debrief checks in opening3), and any sim agent line that drives it.
- **Files**: `src/data/dialogue/act1-palace.ts`, `src/data/dialogue/opening-q1-debrief.ts`, `src/data/dialogue/opening-q1-debrief.test.ts`, `src/data/dialogue/index.ts`, `e2e/opening6.spec.ts`, `e2e/opening3.spec.ts`
- **Tests**: Dialogue structure tests and flagCoverage green; e2e green.
- **Out of scope**: Engine rules.

### S80 — Act 1: out on the salt

- **Goal**: The act-1 desert trees become Ren's first trips across the salt to the wrecks.
- **Builder**: session · **Gate**: simplicity 0.8 · **Depends on**: S79
- **Steps**:
  1. Rewrite act1-desert.ts and act1-desert-b.ts and update act1.test.
  2. Keep node ids unique and every conversation ending so the dialogue structure tests and flagCoverage pass.
  3. Update the dialogueStates*.ts entries (root node ids, state ids) for these trees.
  4. Run the customer-words skill on every changed player-facing string; list old -> new in the PR body.
  5. Rewrite or delete, in this same slice, any e2e spec that reaches the desert trees, and any sim agent line that drives them.
- **Files**: `src/data/dialogue/act1-desert.ts`, `src/data/dialogue/act1-desert-b.ts`, `src/data/dialogue/act1.test.ts`
- **Tests**: Dialogue structure tests and flagCoverage green; e2e green.
- **Out of scope**: Engine rules.

### S81 — Faction conversations: clans, runners, pan towns

- **Goal**: The clan, runner and pan-town trees speak in the bible's voice.
- **Builder**: session · **Gate**: simplicity 0.8 · **Depends on**: S80
- **Steps**:
  1. Rewrite dialogues-fremen.ts, dialogues-smuggler.ts and dialogues-neutral.ts (renaming files to the new faction ids).
  2. Keep node ids unique and every conversation ending so the dialogue structure tests and flagCoverage pass.
  3. Update the dialogueStates*.ts entries (root node ids, state ids) for these trees.
  4. Run the customer-words skill on every changed player-facing string; list old -> new in the PR body.
  5. Rewrite or delete, in this same slice, any e2e spec that opens these faction trees, and any sim agent line that drives them.
- **Files**: `src/data/dialogues-fremen.ts`, `src/data/dialogues-smuggler.ts`, `src/data/dialogues-neutral.ts`
- **Tests**: Dialogue structure tests and flagCoverage green; e2e green.
- **Out of scope**: Engine rules.

### S82 — Faction conversations: Orrin, Company and core

- **Goal**: The Orrin household, the Company and the shared core trees (including Malvane's lines) speak in the bible's voice.
- **Builder**: session · **Gate**: simplicity 0.8 · **Depends on**: S81
- **Steps**:
  1. Rewrite dialogues-atreides.ts, dialogues-emperor.ts and dialogues-core.ts (renaming files to the new faction ids).
  2. Keep node ids unique and every conversation ending so the dialogue structure tests and flagCoverage pass.
  3. Update the dialogueStates*.ts entries (root node ids, state ids) for these trees.
  4. Run the customer-words skill on every changed player-facing string; list old -> new in the PR body.
  5. Rewrite or delete, in this same slice, any e2e spec that opens these trees, and any sim agent line that drives them.
- **Files**: `src/data/dialogues-atreides.ts`, `src/data/dialogues-emperor.ts`, `src/data/dialogues-core.ts`
- **Tests**: Dialogue structure tests and flagCoverage green; e2e green.
- **Out of scope**: Engine rules.

### S83 — Act 2: the Reaches

- **Goal**: The reaches trees show Ren winning the clans one by one, paying crews and meeting Old Wenna.
- **Builder**: session · **Gate**: simplicity 0.8 · **Depends on**: S80
- **Steps**:
  1. Rewrite reaches-desert.ts, reaches-basin.ts and dialogueStates.reaches.ts.
  2. Keep node ids unique and every conversation ending so the dialogue structure tests and flagCoverage pass.
  3. Run the customer-words skill on every changed player-facing string; list old -> new in the PR body.
  4. Rewrite or delete, in this same slice, the e2e steps that test this flow (opening8's reaches check and parity's reaches step), and any sim agent line that drives it.
- **Files**: `src/data/dialogue/reaches-desert.ts`, `src/data/dialogue/reaches-basin.ts`, `src/data/dialogueStates.reaches.ts`, `e2e/parityDriver.ts`
- **Tests**: Dialogue structure tests and flagCoverage green; e2e and parity green.
- **Out of scope**: Engine rules.

### S84 — Act 2: Kit and Brannock's book

- **Goal**: Kit Sorrel is found half-worshipped by a clan as a warning, and Brannock keeps the book.
- **Builder**: session · **Gate**: simplicity 0.8 · **Depends on**: S83
- **Steps**:
  1. Rewrite duncan.ts (renamed for Kit), act2.ts and act2-b.ts.
  2. Keep node ids unique and every conversation ending so the dialogue structure tests and flagCoverage pass.
  3. Update the dialogueStates*.ts entries (root node ids, state ids) for these trees.
  4. Run the customer-words skill on every changed player-facing string; list old -> new in the PR body.
  5. Rewrite or delete, in this same slice, any e2e spec that reaches act 2, and any sim agent line that drives it.
- **Files**: `src/data/dialogue/duncan.ts`, `src/data/dialogue/act2.ts`, `src/data/dialogue/act2-b.ts`
- **Tests**: Dialogue structure tests and flagCoverage green; e2e green.
- **Out of scope**: Engine rules.

### S85 — Aurel's letters

- **Goal**: Each tithe cycle has a short green-wax letter whose tone tracks Ren's stage.
- **Builder**: session · **Gate**: simplicity 0.9 · **Depends on**: S75, S79
- **Steps**:
  1. Write the letters data that letterForCycle reads.
  2. Run the customer-words skill on every changed player-facing string; list old -> new in the PR body.
- **Files**: `src/data/letters.ts`, `src/data/letters.test.ts`
- **Tests**: Unit: every cycle id has a letter; e2e green.
- **Out of scope**: Engine rules.

### S86 — Isra romance beats

- **Goal**: Isra's four beats play: she distrusts Ren, teaches the skiff, rescues him from the Grey and admits she cares, including the storm-watch lineage line.
- **Builder**: session · **Gate**: simplicity 0.8 · **Depends on**: S67, S68, S84
- **Steps**:
  1. Write romance trees gated by romance.isra.beat and the rescue flag.
  2. Keep node ids unique and every conversation ending so the dialogue structure tests and flagCoverage pass.
  3. Add the dialogueStates.later.ts entries for these trees.
  4. Run the customer-words skill on every changed player-facing string; list old -> new in the PR body.
  5. Add a romance e2e spec driven by commands.
- **Files**: `src/data/dialogue/romance-isra.ts`, `src/data/dialogueStates.later.ts`, `e2e/romance.spec.ts`
- **Tests**: Dialogue structure tests and flagCoverage green; e2e green.
- **Out of scope**: Engine rules.

### S87 — Act 3: the trap and the match

- **Goal**: Act 3 reveals Venn and Malvane together and plays Venn's match offer.
- **Builder**: session · **Gate**: simplicity 0.8 · **Depends on**: S69, S84
- **Steps**:
  1. Split act3.ts (198) first; write the trap and match scenes calling the match command.
  2. Keep node ids unique and every conversation ending so the dialogue structure tests and flagCoverage pass.
  3. Update the dialogueStates*.ts entries (root node ids, state ids) for these trees.
  4. Run the customer-words skill on every changed player-facing string; list old -> new in the PR body.
  5. Rewrite or delete, in this same slice, any e2e spec that reaches act 3, and any sim agent line that drives it.
- **Files**: `src/data/dialogue/act3.ts`, `src/data/dialogue/act3-match.ts`
- **Tests**: Dialogue structure tests and flagCoverage green; e2e green.
- **Out of scope**: Engine rules.

### S88 — The pilgrimage to the Weir

- **Goal**: Marr leads Ren up the gorge to the Weir and the buried Dragonfly with Tobin's mark, and the repair scene plays.
- **Builder**: session · **Gate**: simplicity 0.8 · **Depends on**: S65, S87
- **Steps**:
  1. Write Weir and Dragonfly trees tied to weir and dragonfly state.
  2. Keep node ids unique and every conversation ending so the dialogue structure tests and flagCoverage pass.
  3. Add the dialogueStates*.ts entries for these trees.
  4. Run the customer-words skill on every changed player-facing string; list old -> new in the PR body.
- **Files**: `src/data/dialogue/weir.ts`
- **Tests**: Dialogue structure tests and flagCoverage green; e2e green.
- **Out of scope**: Engine rules.

### S89 — Act 4: open war and the legend

- **Goal**: Gorse's riders, the clans who fight or stay out, the lantern stand and the first songs play out.
- **Builder**: session · **Gate**: simplicity 0.8 · **Depends on**: S88, S72
- **Steps**:
  1. Write act-4 trees for raids, clan stance, training with Tamsin and the Lantern legend.
  2. Keep node ids unique and every conversation ending so the dialogue structure tests and flagCoverage pass.
  3. Update the dialogueStates*.ts entries (root node ids, state ids) for these trees.
  4. Run the customer-words skill on every changed player-facing string; list old -> new in the PR body.
  5. Rewrite or delete, in this same slice, any e2e spec that reaches act 4, and any sim agent line that drives it.
- **Files**: `src/data/dialogue/act4-war.ts`
- **Tests**: Dialogue structure tests and flagCoverage green; e2e green.
- **Out of scope**: Engine rules.

### S90 — The gathering and the reveal

- **Goal**: Wenna opens the logs, reads Saint Ebba's entry, writes Ren in, and Brannock hands Ren the sealed order.
- **Builder**: session · **Gate**: simplicity 0.8 · **Depends on**: S74, S89
- **Steps**:
  1. Write the gathering and reveal trees; set beat.order_given and add log entries through the logbook ops.
  2. Keep node ids unique and every conversation ending so the dialogue structure tests and flagCoverage pass.
  3. Update the dialogueStates*.ts entries (root node ids, state ids) for these trees.
  4. Run the customer-words skill on every changed player-facing string; list old -> new in the PR body.
  5. Rewrite or delete, in this same slice, any e2e spec that reaches the gathering, and any sim agent line that drives it.
- **Files**: `src/data/dialogue/reveal.ts`
- **Tests**: Dialogue structure tests and flagCoverage green; e2e green.
- **Out of scope**: Engine rules.

### S91 — Ending texts

- **Goal**: Each ending (glass or sea, with or without Isra, the match case where she does not wave) and each loss has its closing text.
- **Builder**: session · **Gate**: simplicity 0.9 · **Depends on**: S73, S90
- **Steps**:
  1. Write ending texts keyed by EndingId.
  2. Run the customer-words skill on every changed player-facing string; list old -> new in the PR body.
- **Files**: `src/data/endings.ts`, `src/data/endings.test.ts`
- **Tests**: Unit: every EndingId has a text.
- **Out of scope**: Engine rules; scenes.

## P9 Presentation

### S92 — Camp scenes with portraits

- **Goal**: Conversations show a camp backdrop behind the panel, and DialoguePortrait shows the speaker's portrait from the existing PNG slot or a drawSprite placeholder.
- **Builder**: session · **Gate**: simplicity 0.8 · **Depends on**: S15, S20, S51
- **Steps**:
  1. Draw a backdrop per location through drawSprite in conversationScene.
  2. Make DialoguePortrait fall back to a drawSprite portrait-frame placeholder instead of the label box; add a speaker -> portrait id map.
- **Files**: `src/ui/scene2d/conversationScene.ts`, `src/ui/DialoguePortrait.tsx`, `src/data/portraits.ts`, `src/data/portraits.test.ts`
- **Tests**: Unit: a portrait id resolves for every speaker; Playwright screenshot of a conversation.
- **Out of scope**: Final art.

### S93 — Parallax scene component

- **Goal**: A ParallaxScene draws layers that drift by depth.
- **Builder**: session · **Gate**: simplicity 0.9 · **Depends on**: S20
- **Steps**:
  1. Pure layerOffset(depth, t) with named speed constants; the component draws layers via drawSprite placeholders.
- **Files**: `src/ui/parallax/layerOffset.ts`, `src/ui/parallax/layerOffset.test.ts`, `src/ui/parallax/ParallaxScene.tsx`
- **Tests**: Unit: nearer layers move faster; offset wraps.
- **Out of scope**: Opening content.

### S94 — Parallax opening

- **Goal**: New Campaign plays a short skippable parallax opening (salt flats, wrecks, sky) with captions before act 1.
- **Builder**: session · **Gate**: simplicity 0.8 · **Depends on**: S93, S50
- **Steps**:
  1. Show ParallaxScene with captions on new campaign; skip button.
  2. Run the customer-words skill on every changed player-facing string; list old -> new in the PR body.
  3. The e2e helper skips the opening.
- **Files**: `src/ui/opening/OpeningScene.tsx`, `src/ui/opening/openingCopy.ts`, `e2e/helpers.ts`
- **Tests**: Playwright: the opening shows and skip enters the game.
- **Out of scope**: Ending scenes.

### S95 — ASCII logbook panel

- **Goal**: Shown logbooks render as an ASCII ship log, and Wenna writing Ren in appears line by line.
- **Builder**: session · **Gate**: simplicity 0.8 · **Depends on**: S63
- **Steps**:
  1. Pure asciiLog(entries) -> lines; LogbookPanel in monospace; opens when logbooks are shown.
- **Files**: `src/ui/logbook/asciiLog.ts`, `src/ui/logbook/asciiLog.test.ts`, `src/ui/logbook/LogbookPanel.tsx`
- **Tests**: Unit: frame width, wrapping, burned state.
- **Out of scope**: Story text.

### S96 — ASCII Company terminal ledger

- **Goal**: The tithe ledger looks like a Company terminal drawn in characters.
- **Builder**: session · **Gate**: simplicity 0.9 · **Depends on**: S58
- **Steps**:
  1. Pure asciiLedger(tithe) -> lines; TitheLedger renders it.
- **Files**: `src/ui/ledger/asciiLedger.ts`, `src/ui/ledger/asciiLedger.test.ts`, `src/ui/TitheLedger.tsx`
- **Tests**: Unit: columns align for all values.
- **Out of scope**: Tithe rules.

### S97 — Dragonfly on the map

- **Goal**: Travel by Dragonfly shows the baked sprite facing its heading with wing frames.
- **Builder**: session · **Gate**: simplicity 0.9 · **Depends on**: S22, S64
- **Steps**:
  1. Pure headingFrame(dx, dy, t) -> frame index; draw it during dragonfly travel.
- **Files**: `src/ui/map2d/headingFrame.ts`, `src/ui/map2d/headingFrame.test.ts`, `src/ui/map2d/drawMap.ts`
- **Tests**: Unit: eight headings map to eight frames.
- **Out of scope**: Rules.

### S98 — Ending scenes on screen

- **Goal**: Each ending plays a parallax closing image with its text in place of the old goal overlay.
- **Builder**: session · **Gate**: simplicity 0.9 · **Depends on**: S91, S93
- **Steps**:
  1. Map EndingId to layers and the endings.ts text; show EndingScene and delete GoalOverlay.
- **Files**: `src/ui/ending/EndingScene.tsx`, `src/ui/ending/endingLayers.ts`, `src/ui/GoalOverlay.tsx`
- **Tests**: Playwright: forcing each ending via __DUNE__ shows its scene.
- **Out of scope**: Art.

## P10 Branding and outward pages

### S99 — Name and address decision

- **Goal**: Babak decides the repo name, the site address and whether the brand.cocode.dk frame stays.
- **Builder**: babak · **Gate**: simplicity 0.9 · **Depends on**: S02
- ❓ **Decision**: Rename the repo to Saltglass and move the site to saltglass.cocode.dk with a redirect from dune.cocode.dk (recommended), yes?
- **Steps**:
  1. Present options: keep the repo and dune.cocode.dk, or rename to Saltglass with a new subdomain and a redirect; note that the container image follows the repo name in publish-container.yml.
- **Files**: `docs/PRD/saltglass/02-stage-index.md`
- **Tests**: 
- **Out of scope**: Doing the rename.

### S100 — Product names in code

- **Goal**: package.json name and the debug handle name follow the decision.
- **Builder**: oc-agent · **Gate**: simplicity 1.0 · **Depends on**: S99, S32, S98
- **Steps**:
  1. Mechanical rename only: no other edits in this slice.
  2. Rename the package.json name and window.__DUNE__ (e2e specs, helpers, scripts) to the decided name.
- **Files**: `package.json`, `src/runtime/debug/DebugHandle.ts`, `e2e/`, `scripts/`
- **Tests**: Full e2e green; rg __DUNE__ finds none.
- **Out of scope**: Site.

### S101 — Site without third-party loads

- **Goal**: The site self-hosts its fonts and loads nothing from Google.
- **Builder**: session · **Gate**: simplicity 0.9 · **Depends on**: S99
- ❓ **Decision**: Your own brand.cocode.dk frame may stay as the one outside load, yes?
- **Steps**:
  1. Replace the Google Fonts links in website/index.html, fa/index.html and styles.css with self-hosted files.
  2. Check the built output for outside hosts.
- **Files**: `website/index.html`, `website/fa/index.html`, `website/styles.css`, `website/fonts/`
- **Tests**: rg for googleapis in website and dist finds none.
- **Out of scope**: Copy.

### S102 — English site copy

- **Goal**: The English site presents Saltglass: copy, meta, og/twitter tags, JSON-LD and addresses.
- **Builder**: session · **Gate**: simplicity 0.8 · **Depends on**: S101
- **Steps**:
  1. Rewrite website/index.html text and meta.
  2. Run the customer-words skill on every changed player-facing string; list old -> new in the PR body.
- **Files**: `website/index.html`, `website/styles.css`
- **Tests**: rg for Dune words in website/index.html finds none.
- **Out of scope**: Persian.

### S103 — Persian site copy

- **Goal**: The Persian page mirrors the English Saltglass page.
- **Builder**: session · **Gate**: simplicity 1.0 · **Depends on**: S102
- **Steps**:
  1. Translate the new English copy into website/fa/index.html.
- **Files**: `website/fa/index.html`
- **Tests**: rg for Dune words finds none.
- **Out of scope**: English.

### S104 — Social card

- **Goal**: The og card shows Saltglass art and title.
- **Builder**: session · **Gate**: simplicity 1.0 · **Depends on**: S102
- **Steps**:
  1. Rewrite website/og-image.html; render with scripts/render-og.mjs and check the image.
- **Files**: `website/og-image.html`
- **Tests**: Rendered og.png reviewed.
- **Out of scope**: Site copy.

### S105 — README and llms.txt

- **Goal**: README, llms.txt and SECURITY.md describe Saltglass, its 2D stack and address.
- **Builder**: session · **Gate**: simplicity 0.8 · **Depends on**: S99, S29
- **Steps**:
  1. Rewrite README.md, llms.txt and SECURITY.md.
  2. Run the customer-words skill on every changed player-facing string; list old -> new in the PR body.
- **Files**: `README.md`, `llms.txt`, `SECURITY.md`
- **Tests**: rg for Dune words finds none.
- **Out of scope**: WebMCP section.

### S106 — Game WebMCP action tools

- **Goal**: The game page adds action tools (travel to, choose dialogue option, read logbook) beside the first read tools, each calling existing commands.
- **Builder**: session · **Gate**: simplicity 0.9 · **Depends on**: S10, S95, S28
- **Steps**:
  1. Add the action tools to src/ui/webmcp/tools.ts with closed answer shapes; update describe.
- **Files**: `src/ui/webmcp/tools.ts`, `src/ui/webmcp/tools.test.ts`, `e2e/webmcp.spec.ts`
- **Tests**: Playwright: getTools() lists every tool; each call is proved; a missing tool is reported not-proved.
- **Out of scope**: Site tools.

### S107 — Site WebMCP and llms.txt section

- **Goal**: The site registers a describe tool and llms.txt says which pages declare which tools.
- **Builder**: session · **Gate**: simplicity 0.9 · **Depends on**: S102, S105, S106
- **Steps**:
  1. Add a describe tool to the site pages; add the WebMCP section to llms.txt.
- **Files**: `website/webmcp.js`, `website/index.html`, `llms.txt`
- **Tests**: Playwright: getTools() on the site lists describe.
- **Out of scope**: Game tools.

### S108 — CODEX layout for the 2D architecture

- **Goal**: CODEX.md's layout and architecture sections describe the 2D folders (src/scene, src/audio, sprites, parallax, webmcp).
- **Builder**: session · **Gate**: simplicity 1.0 · **Depends on**: S31, S32
- **Steps**:
  1. Rewrite the CODEX.md layout and architecture sections only; budgets, tests and CLAUDE.md were updated in their own slices.
- **Files**: `CODEX.md`
- **Tests**: 
- **Out of scope**: Code.

### S109 — Final Dune-word sweep

- **Goal**: No Dune name remains in code, data, tests, site, meta, JSON-LD, og, README, llms.txt or repo files.
- **Builder**: oc-agent · **Gate**: simplicity 1.0 · **Depends on**: S91, S100, S103, S104, S107, S108
- **Steps**:
  1. Grep every file type for the old words, ids, story tree ids, DB_NAME, __DUNE__ and the package name in src, e2e, website, README.md, llms.txt, Dockerfile, nginx.conf, .github/workflows, AGENTS.md, CONTRIBUTING.md and version.txt; fix the remainder; leave docs/PRD/dune92 history.
- **Files**: `src/`, `e2e/`, `website/`, `README.md`, `llms.txt`, `Dockerfile`, `nginx.conf`, `.github/workflows/`, `AGENTS.md`, `CONTRIBUTING.md`, `version.txt`
- **Tests**: rg for the word list finds only docs/PRD/dune92.
- **Out of scope**: History docs.

## P11 Playtest and release

### S110 — Babak full playtest

- **Goal**: Babak plays to each ending and records balance and story notes.
- **Builder**: babak · **Gate**: simplicity 0.9 · **Depends on**: S98, S109, S23, S24, S25, S92, S94, S96, S97, S40, S85, S86
- **Steps**:
  1. Play four runs (glass and sea, with and without Isra) and one loss; note findings on the board.
- **Files**: `docs/PRD/saltglass/02-stage-index.md`
- **Tests**: 
- **Out of scope**: Fixes.

### S111 — Balance from playtest

- **Goal**: Named balance constants follow Babak's playtest notes.
- **Builder**: session · **Gate**: simplicity 0.9 · **Depends on**: S110
- **Steps**:
  1. Change only named constants per the notes; raise SCHEMA_VERSION and regenerate parity if state outcomes change.
- **Files**: `src/game-engine/`, `e2e/fixtures/`
- **Tests**: Unit and parity green.
- **Out of scope**: New features.

### S112 — e2e for the endings

- **Goal**: Playwright drives a run to each ending through the debug handle.
- **Builder**: session · **Gate**: simplicity 0.8 · **Depends on**: S111
- **Steps**:
  1. Split game.spec.ts (200) first; add ending specs using advanceTo and commands.
- **Files**: `e2e/endings.spec.ts`, `e2e/game.spec.ts`
- **Tests**: Assert the new test count; full suite green.
- **Out of scope**: Unit tests; opening specs (rewritten in P8).

### S113 — Go live

- **Goal**: Saltglass deploys at the decided address and automatic deploys from main resume.
- **Builder**: babak · **Gate**: simplicity 0.9 · **Depends on**: S112
- ❓ **Decision**: Deploy Saltglass live now, yes?
- **Steps**:
  1. Restore the src/** push paths in deploy-pages.yml if the pivot pause was taken; deploy.
  2. Check the live page, og card and llms.txt load with no outside hosts.
- **Files**: `.github/workflows/deploy-pages.yml`
- **Tests**: Live page loads with no outside hosts.
- **Out of scope**: Further content.

### S117 — Split Map2DContainer

- **Goal**: src/ui/Map2DContainer.tsx becomes a thin shell, so parallel slices stop clashing in it.
- **Builder**: session · **Gate**: simplicity 0.9 · **Depends on**: S19
- **Steps**:
  1. Move the game lifecycle effect (commands, loops, mode signals, debug handle, audio, input) into src/ui/map2d/useGameLifecycle.ts.
  2. Move per-mode drawing and pointer picking (map, location, conversation) into src/ui/map2d/modeView.ts, one draw and one pick entry per mode.
  3. Map2DContainer only wires the canvas, the resize observer and the two modules.
- **Files**: `src/ui/Map2DContainer.tsx`, `src/ui/map2d/useGameLifecycle.ts`, `src/ui/map2d/modeView.ts`
- **Tests**: Behaviour unchanged: unit and both Playwright projects green.
- **Out of scope**: New behaviour.

### S118 — 2D readiness pass

- **Goal**: ?view=2d has no known defect from the builders' reports, and an independent agent has played it from title to the first tithe through the WebMCP tools and read every screenshot.
- **Builder**: session · **Gate**: simplicity 0.9 · **Depends on**: S117, S50, S33
- **Steps**:
  1. Fix the 2D hints: no "drag to turn Arrakis · scroll to zoom" on the map, no "scroll out" in the location hint.
  2. The in-game Load button says in one line when there is no readable save.
  3. The "Travel here" popup no longer covers a Known Destinations row; the action prompt card does not cover the Depart spot.
  4. A non-builder agent plays ?view=2d from the title to the first tithe through the tools, reads each screenshot (title screen included) and lists defects; each becomes a fix here or a new slice.
- **Files**: `src/ui/ViewHint.tsx`, `src/ui/StatusBar.tsx`, `src/ui/DestinationList.tsx`, `src/ui/ActionPrompt.tsx`
- **Tests**: Playwright both projects green; the play report is attached to the PR.
- **Out of scope**: Art, story.

### S119 — WebMCP tools for every opening action

- **Goal**: The play script can play from the title through paying the first tithe with tools only.
- **Builder**: session · **Gate**: 0.8 · **Depends on**: S118
- **Steps**:
  1. Add a people_here read tool (person ids and names at the current place) and action tools depart, pledge, order_crew and pay_tithe, each calling the same command the button sends.
  2. describe reports a pending decision (the tithe modal); set_speed refuses with a reason while a modal holds the clock; choose_option and travel list their required fields.
  3. Extend e2e/play/opening.play.spec.ts to pay the first tithe through the tools alone.
- **Files**: `src/ui/webmcp/`, `e2e/play/opening.play.spec.ts`
- **Tests**: The play spec pays the first tithe with no click.
- **Out of scope**: Save/Load tools; audio.

### S120 — 2D-only screen defects from the S118 play

- **Goal**: The 2D screens show no overlap or missing hint the S118 play found.
- **Builder**: session · **Gate**: 0.9 · **Depends on**: S118
- **Steps**:
  1. Map labels readable on the light map and clear of the objective list; SKIP does not cover a map node.
  2. The dialogue box does not cover the Speak hotspot; the pledge callout does not crowd Depart.
  3. Travelling while paused says the clock is stopped.
  4. No 404 on load when the sprite atlas is absent.
  5. Check Esc under the tithe modal in 3D; if 2D-only, Esc does nothing while the modal is open.
- **Files**: `src/ui/map2d/`, `src/ui/sprites/atlas.ts`, `src/ui/DialoguePanel.tsx`
- **Tests**: e2e checks for each fix in the view-2d project.
- **Out of scope**: Coach marks; wording.

### S121 — Coach marks never cover controls

- **Goal**: One placement rule keeps every coach mark off other controls and off disabled targets.
- **Builder**: session · **Gate**: 0.9 · **Depends on**: S118
- **Steps**:
  1. Replace per-mark offsets with one rule: place the mark beside its target where it overlaps no interactive element, else hide it.
  2. A mark never points at a disabled row.
- **Files**: `src/ui/coachMark*`
- **Tests**: e2e: at each opening step no coach mark's box intersects a button or input.
- **Out of scope**: Mark wording.

### S122 — Tithe modal input and arithmetic shown

- **Goal**: The tithe amount cannot exceed its maximum and the modal shows how the carried amount is worked out.
- **Builder**: session · **Gate**: 0.9 · **Depends on**: S118
- **Steps**:
  1. Clamp the input to its min and max.
  2. Read the engine's arrears rule (36 x 1.25 = 45 suggests interest) and show it in one line; fix only a real bug.
- **Files**: `src/ui/SettlementModal.tsx`, `src/ui/SettlementModal.helpers.ts`
- **Tests**: Unit for the shown arithmetic; e2e that 200 is clamped to the max.
- **Out of scope**: Balance numbers (S111).

### S123 — Proper-noun pass on dialogue and visible text

- **Goal**: No Dune proper noun (Thufir, Stilgar, Atreides, Fremen, Sardaukar, Duke, Emperor, Arrakis) appears in text a player can see.
- **Builder**: session · **Gate**: 0.8 · **Depends on**: S51, S47
- **Steps**:
  1. Replace each in dialogue and objective strings with its bible counterpart per the world bible and 03-place-map.md; names only, no story rewrite.
  2. Run customer-words; list old -> new in the PR body.
  3. Add a unit test that scans exported dialogue and copy strings for the listed nouns.
- **Files**: `src/data/dialogue*`, `src/game-engine/acts/openingObjectives.ts`
- **Tests**: The scan test passes; e2e green.
- **Out of scope**: Identifiers, comments, story beats.

### S124 — No duplicate 2D runs in the view-3d project

- **Goal**: Specs that pin ?view=2d and the play spec run once, in the 2D project only, and the test count is asserted.
- **Builder**: session · **Gate**: 0.9 · **Depends on**: S27
- **Steps**:
  1. In playwright.config.ts give the view-3d project a testIgnore for the specs that pin ?view=2d and for e2e/play/.
  2. Assert the new per-project test count in CODEX.md.
- **Files**: `playwright.config.ts`, `CODEX.md`
- **Tests**: npm test green; the count matches.
- **Out of scope**: Removing the 3D project (S28).

### S125 — Cut what the faction sandbox left behind

- **Goal**: No code remains that only the deleted faction sandbox used.
- **Builder**: session · **Gate**: 0.9 · **Depends on**: S34, S52
- **Steps**:
  1. Confirm each has no live reader, then delete: unused factions.json fields (all but id, name and relations still read), aiActionChanceMultiplier and its difficulty text, the faction_decision and betrayal event types, reputationAction in dialogue data, territory accumulateUnrest.
  2. Raise SCHEMA_VERSION only if saved shape changes, and regenerate parity fixtures.
- **Files**: `src/data/factions.json`, `src/types.ts`, `src/game-engine/territory/territory.ts`, `src/data/difficulty*`
- **Tests**: Unit and e2e green.
- **Out of scope**: Anything a live path reads.

### S126 — Reduced motion for the opening

- **Goal**: With prefers-reduced-motion the opening shows still layers and its captions.
- **Builder**: session · **Gate**: 1.0 · **Depends on**: S94
- **Steps**:
  1. ParallaxScene reads prefers-reduced-motion and draws offset 0 when set.
- **Files**: `src/ui/parallax/ParallaxScene.tsx`, `e2e/openingScene.spec.ts`
- **Tests**: Playwright with reducedMotion: 'reduce' sees no layer offset change.
- **Out of scope**: Other animation.

### S127 — Place scene opens when a trip starts as a dialogue closes

- **Goal**: In 2D, a trip that starts in the same frame a dialogue closes still opens the place scene on arrival.
- **Builder**: session · **Gate**: 1.0 · **Depends on**: S120
- **Steps**:
  1. Reproduce in a unit test of src/runtime/modeSignals.ts: close a dialogue and start travel in one frame, then arrive.
  2. Fix the signal order so arrival emits the location mode; 3D behaviour unchanged.
- **Files**: `src/runtime/modeSignals.ts`, `src/runtime/modeSignals.test.ts`
- **Tests**: The new unit test fails before the fix; e2e green.
- **Out of scope**: Other mode changes.

### S128 — No 404s on load and a readable objective on the light map

- **Goal**: The game loads with no 404 and the objective and title text are readable on the light sand map.
- **Builder**: session · **Gate**: 0.9 · **Depends on**: S120
- **Steps**:
  1. Request a portrait PNG or the ambient audio file only when the build has it (as S120 did for the atlas).
  2. Give the objective banner and title text a dark backing or halo on the 2D map.
- **Files**: `src/data/userPortrait.ts`, `src/ui/map2d/ambientAudio.ts`, `src/ui/ObjectiveBanner.tsx`, `vite.config.ts`
- **Tests**: e2e: no 404 responses on load; the objective text contrast is at least 4.5:1.
- **Out of scope**: New art or audio.

### S129 — Small screen defects from the second replay

- **Goal**: The low defects the second independent replay found on the side panel and hints are gone.
- **Builder**: session · **Gate**: 0.9 · **Depends on**: S128
- **Steps**:
  1. The objective banner moves on once its goal is met (trust 60 reached).
  2. The side panel shows no "People here" while travelling.
  3. Known Destinations rows do not wrap into their neighbours.
  4. Coach-mark tags stay inside the window (no cut-off "Assign this crew"); "Check the ledger" does not cover the difficulty label.
- **Files**: `src/ui/ObjectiveBanner.tsx`, `src/ui/PeopleHere.tsx`, `src/ui/DestinationList.tsx`, `src/ui/coachMarkPlacement.ts`
- **Tests**: e2e checks for each; both Playwright suites green.
- **Out of scope**: Story text; art.

### S130 — Second proper-noun pass

- **Goal**: No franchise name the S123 review listed (Harkonnen, Imperial, Imperium, Empire, Kaitain, Giedi Prime, heighliner, Shai-Hulud, Usul, Baron, Guild) appears in text a player can see.
- **Builder**: session · **Gate**: 0.9 · **Depends on**: S123, S37
- **Steps**:
  1. Replace each with its bible counterpart, names only, no story rewrite.
  2. Add the names to the properNouns scan test.
  3. Run customer-words; list old -> new in the PR body.
- **Files**: `src/data/`, `src/data/properNouns.test.ts`
- **Tests**: The scan test passes; e2e green.
- **Out of scope**: Identifiers, comments, the word spice (S57).

### S131 — A sim policy that leaves act 1

- **Goal**: At least one automated sim policy plays past the first tithe and leaves act 1, so later rule changes are proved by npm run sweep.
- **Builder**: session · **Gate**: 0.9 · **Depends on**: S37
- **Steps**:
  1. Add a policy in src/game-engine/sim/agents that pledges, crews, prospects for the third pledge and pays tithes until act 2 starts.
  2. Add it to the sweep with a named invariant: some runs reach act 2.
- **Files**: `src/game-engine/sim/agents/`, `scripts/sweep*`
- **Tests**: Unit: the policy reaches act 2 on a fixed seed; npm run sweep reports act-2 runs.
- **Out of scope**: Balance changes.

## Open questions

- S01 keeps its id and definition as given, but now runs after S02 (gate check and board), S04 (dispatchPick move) and S05 (helper moves): for these slices, id order is not run order. Its click step calls the moved runtime dispatchPick instead of copying it, which answers the critique's "code written twice" point.
- Rejected critique (in part): "conversations lose their portraits from S23 to S76". src/ui/DialoguePanel.tsx already renders src/ui/DialoguePortrait.tsx. That component is DOM and three-free, shows public/assets/portraits/<characterId>.png or a procedural label box, and survives in 2D. Only the 3D figure card from ConversationMode is lost. So the sprite registry does not move earlier: S26 tells Babak about the gap up front, and S92 builds on the existing slot.
- Rejected critique: "loosen the act-structure slice to depend on the quota rename". The act-structure slice (S62) and the ecology-to-Return slice (S61) both edit src/game-engine/acts/transitions.ts. Starting P7 after the renames also means its new code is written once, in final terms. S62 keeps its dependency on S61.
- Rejected critique (in part): "fold the __DUNE__ rename into the e2e rewrite". That would mix a mechanical rename into a test-writing slice. S100 stays a separate mechanical slice and now depends on the name decision (S99), as the critique asked.
- Rejected critique detail: the expected grep output for the old S06, now S05. Real game-render imports outside game-render exist only in ThreeContainer.tsx, sceneInput.ts, PositionStrip.tsx and DialoguePanel.tsx. CommandWiring, userPortrait, sim/advance and parityView only mention game-render in comments, so S05's test matches import lines only. The S25 step that repointed four UI files was dropped, as the critique said.
- Layering: helpers that neither renderer owns (factionColors, atmosphere, the location hotspot helpers) move to a new src/scene/, and audio moves to src/audio/, not into src/ui. That way game-render never imports UI code while both renderers exist. No lint fence covers this today: should src/scene get one, or is the CLAUDE.md line written in S31 enough?
- The Dragonfly bake (S22) uses the standalone vehicle-shop/ornihopter page, and a lint rule already stops that page importing anything from game-render. So deleting src/game-render (S31) does not break the bake.
- Regions: the data has 19 region entries keyed by place id, and the bible names 7 regions. Should the 7 bible regions become map areas that group the 19 places, or replace the per-place regions? This needs an answer before S43, the place table.
- If Babak picks migrating old saves over a fresh store (S33), insert one slice before S51: an old-to-new id table plus a rename pass on load that is safe to run twice. Every id-rename slice then adds its rows to that table instead of raising SCHEMA_VERSION.
- Should the game itself also get a Persian translation, or only the site?
- Is the FlightPath path math still needed in 2D once travelMarker interpolates in a straight line, or is it deleted with game-render in S31?
- Several P8 slices say "any spec that reaches act N". The builder must list those specs with rg at the start of the slice, because only the opening specs were mapped: briefing and ledger in opening, opening7, opening10 and game; Red Wall in opening2, 4, 8 and 11; Tabr in opening3, 5 and 9; debrief in opening3 and 6.


## Next slices (written 2026-12-05, not started)

Decisions (advisor, delegated; the owner said "no idea" to D1):
- **D1**: the market sells a bulb cache from act 2 on; price a named constant starting at 40, set by SA2.
- **D2/D3**: the bible places open war after the trap, so raids leave act 2: no raids in act 2, and the act-2 exit drops the raid count (water 30 + charisma 50). Raids start in act 3.
- **D4**: act 3 must be reachable on easy and normal; hard stays with S111.
- **D5**: a fourth pledge is not blocked.

### SA3 — The market sells a bulb cache from act 2
- **Goal**: A player can buy a bulb cache at Ninefathom in act 2+, give it to a crew, and plant; water rises.
- **Files**: src/game-engine/market/market.ts (+test), carried.ts check, tradeTool listing.
- **Steps**: 1. Add bulb_cache to MARKET_STOCK, act ≥ 2, price BULB_CACHE_PRICE = 40. 2. Confirm issue_equipment and carriedKinds handle it.
- **Tests**: unit: buyable in act 2, not act 1; a crew of 40 planting with a cache raises water ~1/day via runReturnDay.
- **Out of scope**: springs, windtraps, water on the map.

### SA4 — Raids leave act 2
- **Goal**: No raid fires in act 2, and the act-2 exit is water ≥ 30 and charisma ≥ 50.
- **Files**: src/game-engine/combat/resolve.ts (raidInterval act2 → null), src/game-engine/acts/transitions.ts (drop ACT2_RAIDS_REPELLED from the act-2 check), their tests; SA2's policy and test updated.
- **Tests**: unit: raidInterval('act2') is null; act 2 → act 3 without raids. SA2 shows which condition is last.
- **Out of scope**: act 3/4 raid balance.

### SA8 — The act-2 tithe stays payable on normal
- **Built (#178):** a ceiling, `TITHE_CEILING = 60`, caps every cycle from cycle 4 on, in every act, not only act 2.
- **Goal**: SA2 turns green on normal: the act-2 tithe growth (×1.5 per cycle after 68) no longer outruns a planting player's income.
- **Files**: src/game-engine/tithe/tithe.ts (growth as a named constant), tests, SA2 flipped from it.fails.
- **Steps**: 1. With SA3 and SA4 in, run SA2 and record the day income falls behind. 2. Lower act-2 growth (named constant) to the smallest change that makes all 8 normal seeds reach act 3 by the day limit.
- **Tests**: SA2 green on easy and normal; act-1 balance tests unchanged.
- **Out of scope**: act 1 tithes.

### SA6 — Pick the act-2 step (pure)
- **Goal**: actTwoStep(world) returns one next step with its numbers: short of the tithe first; then water (no cache → buy one at Ninefathom; cache not issued → give it; no one planting → plant; else have/need); then charisma (pay the next tithe in full).
- **Files**: new src/ui/actTwoObjective.ts + test. Depends on SA3, SA4, SA8.
- **Tests**: one fixture per step, null cases, numbers match the world.

### SA7 — Act-2 wording on the banner
- **Goal**: The banner shows the act-2 step with a have/need number and a Show target; the "Why?" lists both act-2 conditions.
- **Files**: new src/ui/actTwoObjectiveCopy.ts; ObjectiveBanner.tsx uses actOneStep ?? actTwoStep ?? placeholder.
- **Tests**: unit per step kind; properNouns; one e2e act-2 fixture shows an act-2 title. Text through customer-words.

### SF3 — Faces: outline that reads on the dark panel, and distinctness tests
- **Goal**: The 1px outline no longer vanishes into the dark dialogue panel (a lighter backing tile behind the portrait or a lighter outline key, whichever the contact sheet shows reads better), and CI fails when two faces share a silhouette or are near copies.
- **Files**: src/data/faces/palette.ts or DialoguePortrait.tsx; new distinctness.test.ts; faceConstants.ts.
- **Tests**: a cloned grid with colours swapped fails; a clone with one stray pixel fails; the three faces pass.

### SF4–SF7 — The other 17 faces, by faction
- SF4 clans: harrow, isra, joss, nima, ober, sorrel (count 9). SF5 Orrin: odile, brannock, rook (12). SF6 Company and outsider: venn, dunmore, dessin, marr (16). SF7 Malvane and runners: gorse, hesper, brask, zurrah (20, matched to INITIAL_CHARACTERS).
- Each face hand-drawn on the 32×32 grid, its own silhouette, one signature, one asymmetry; craft and distinctness tests; contact-sheet screenshot read before commit.

### SF8 — Retire the old trait files and the Dune wording
- As in the faces plan: rim colours to src/data/faces/cast.ts, delete portraits*.ts, banned-word test.

### S160b — Pledge icon (issue #160)
- **Goal**: The scene's Pledge spot draws its own pixel icon in the same style as S160's Gift, Speak and Depart.
- **Files**: src/ui/sprites/spotIconGrids.ts, locationScene.ts, tests. Depends on S160.

## Acts 3 and 4 (sliced 2026-12-05, not started)

Source: 08-acts-3-4-measured.md (two measurement reports; every number and file:line is there). The built game ends at the end of act 2 (04-decisions.md, 2026-12-05); these slices open act 3 and act 4 when the owner chooses to build them. Ten concerns, twelve slices: SB1 and SB3 are each split in two. ❓ marks a decision only the owner can make before that slice starts; each ❓ slice names a recommended pick, which is not a decision.

Run order (id order is not run order): SB10 first (it decides what the other slices aim at), then SB5, SB7 and SB4 (small, independent), then SB1a, SB2 and SB1b, then SB3a and SB3b, then SB6, SB8 and SB9.

Plan gate: plan-gate.sh did not score these slices. Its OpenRouter key was rejected (HTTP 401), so the answer was UNSURE and simplicity was judged by hand. The verdict: SB1 and SB3 were each too wide (engine, screen and tools; or actions, policy and test in one), so each is split in two; every other slice touches one concern in one or two files and stands as written.

❓ **No slice here changes the act-3 and act-4 tithe.** Both reports found that the tithe, growing by half each cycle (`LATER_CYCLE_GROWTH = 1.5`), ends the run within 20 to 35 days of reaching act 3 and 22 days into act 4. SA8 (#178) now caps the tithe at 60 in every act. The act-3 reach test (SB3b) stays red until the owner decides how the tithe grows after act 2.

### SB1a — Crew march order: the engine
- **Goal**: A crew of at least 15 hands can be ordered to a discovered place and stands there after the travel days; while it marches it does not defend, drill, harvest or plant.
- **Depends on**: —
- **Files**: `src/game-engine/troops/types.ts`, new `src/game-engine/troops/march.ts` (+ test), new `src/game-engine/commands/marchCrewCommand.ts` (+ test), `src/game-engine/dayRunner.ts`, `src/game-engine/sim/runner.ts`, `src/game-engine/economy/raidRun.ts`, `src/game-engine/economy/raidTarget.ts`.
- **Steps**:
  1. Give the crew two fields, `marchTargetId` and `marchDaysLeft`; the save version rises (S33).
  2. `march.ts`: a pure `checkMarch` (size at least `MIN_TASK_SIZE`, place discovered, not already there) and `marchDays`, which calls `travelDurationFor` on foot (`src/game-engine/travel/rules.ts:38`).
  3. The command sets the order and sets the crew's task to idle. One new day step in `dayRunner.ts` counts the days down and, on arrival, sets `locationId` and clears the order.
  4. `raidRun.ts:59` and `raidTarget.ts:13` skip a crew whose `marchDaysLeft` is above 0. The runner gets `marchCrew`.
- **Tests**: unit: a crew ordered to Ninefathom stands there after the travel days and not before; refusals (too small, place unknown, already there); a marching crew is no defender in `raidRun` or `raidTarget`, so its home wreck counts as undefended; save and load keep the order.
- **Out of scope**: The crew card and the WebMCP tool (SB1b), assaults, how forts become known (SB2), a separate recall order (marching home is a march).
- ❓ **For the owner**: a crew away from its wreck leaves that wreck undefended. Recommended: keep that rule, it is the price of marching.

### SB1b — Crew card and WebMCP order for marching
- **Goal**: The player, and an agent in the browser, can give the march order.
- **Depends on**: SB1a.
- **Files**: `src/ui/CrewCard.tsx` (`:36` lists the tasks), the file that registers the `order_crew` WebMCP tool (S148), their tests.
- **Steps**:
  1. `CrewCard` gets a March list of discovered places; the runner's `marchCrew` is already there from SB1a.
  2. `order_crew` accepts the march order with the same refusals; run the card and refusal text through customer-words.
- **Tests**: unit: the card lists only discovered places; `order_crew` refuses a march for a crew below 15 hands and accepts one for a crew of 40; `getTools()` lists the tool.
- **Out of scope**: The march rules (SB1a).

### SB2 — The forts become known
- **Goal**: When act 3 starts, the player can travel to all four fort places and see them on the map.
- **Depends on**: the owner's answer below.
- **Files**: `src/game-engine/economy/actRun.ts` (+ test), `src/data/forts.ts` (read only).
- **Steps**:
  1. In `runActCheck` (`actRun.ts:95-106`), when the new act is act 3, set `discovered` on each place named in `INITIAL_FORTS` and push one event line saying the forts are now on the map.
  2. Run the event line through customer-words.
- **Tests**: unit: entering act 3 marks all four places known and travel to Rakehold is no longer refused as undiscovered; entering act 2 marks none.
- **Out of scope**: How the player reaches them (SB1a), any change to prospecting.
- ❓ **For the owner**: how forts become known sets how act 3 feels. Recommended: all four known the day act 3 starts, because the story has open war by then. Today a hidden place is revealed only by a 5 percent roll on a prospecting find, after the hidden clan places are found first. Other ways: a character names each fort, or a scout crew must find it.

### SB3a — Agent actions: march, assault and talk
- **Goal**: An automated agent can march a crew, assault a fort and speak to a character.
- **Depends on**: SB1a.
- **Files**: `src/game-engine/sim/agents/types.ts`, `src/game-engine/sim/agents/harness.ts`, `harness.smoke.test.ts`.
- **Steps**:
  1. Add `march`, `assault` and `talk` to `AgentAction` (`types.ts:21-28`) and to the switch in `harness.ts:149-156`. They call `rc.marchCrew` (SB1a), `rc.assaultFort` (`runner.ts:90`) and `rc.speakTo` (`runner.ts:73`).
- **Tests**: the harness smoke test lists the three new kinds, and each reaches its runner call.
- **Out of scope**: The policy that chooses them (SB3b).

### SB3b — An act-3 agent and a reach test that starts red
- **Goal**: A day-loop test says whether a player who does the obvious things can leave act 3. Like SA2, it starts red.
- **Depends on**: SB1a, SB2, SB3a, SB4 (the odds), SB10 (whether the test expects `win_military`).
- **Files**: `src/game-engine/sim/agents/actTwoPolicy.ts` (`:153` hands act 3 on), new `actThreePolicy.ts`, new `actThreeReach.test.ts`.
- **Steps**:
  1. `actThreePolicy.ts`: keep pledged wrecks visited; travel to Port Lumen and `talk` to Rook, picking the reply that sets `recruited.rook` (`src/data/dialogue/act2.ts:24`) through the agent's `onOptionalDialogue` hook (read at `dialoguePolicy.ts:36`); drill; march crews to Ninefathom then Rakehold; assault when the odds are at least 0.9; keep paying the tithe.
  2. The test plays seeds 1 to 8 on easy and normal, copying the conventions of `actTwoReach.test.ts`: act 4 must start by a named `ACT_FOUR_BY_DAY` with no ending; the matrix is `it.fails`; the run count is asserted.
- **Tests**: the new test (red, `it.fails`).
- **Out of scope**: Balance and the act-3 tithe. The test stays red until the owner decides how the tithe grows after act 2 (SA8, #178, caps it at 60 in every act).

### SB4 — The fort panel shows the odds
- **Goal**: The fort panel shows the chance to take a fort, from the same numbers the engine uses, and says "ready" only when that chance is at least 50 percent; below it says "risky".
- **Depends on**: —
- **Files**: `src/game-engine/combat/resolve.ts` (new `winChance`), `src/game-engine/economy/endgameOps.ts` (new `fortDefender` and `assaultOdds`), `src/ui/FortPanel.tsx`, tests.
- **Steps**:
  1. `winChance(attacker, defender)`: the share of the plus or minus 10 percent swing (`NOISE_SPREAD`, `resolve.ts:53`) for which the attacker's power beats the defender's.
  2. `fortDefender(fort)` holds the garrison numbers now written inline at `endgameOps.ts:57`; `assaultFort` uses it too, so panel and engine cannot disagree.
  3. `FortPanel` drops its own crew filter (`:29-31`) for `attackForce(fortId)` and shows `assaultOdds`; `ASSAULT_READY_ODDS` = 0.5 is a named constant; the button stays enabled below it, so the player may still try.
  4. Run the panel text through customer-words.
- **Tests**: unit: `winChance` matches the measured table (40 hands, skill 70, cutlasses against Ninefathom: 0; 40 hands, skill 100, cutlasses: 0.95; 40 hands, skill 70, disruptor against Rakehold: 0.53); the panel says "risky" for the lone crew of 40 at skill 70 and "ready" for 80 hands at skill 70 with cutlasses against Ninefathom.
- **Out of scope**: The assault rules (20 hands, skill 60), fort strength.

### SB5 — A losing crew always loses someone
- **Goal**: A crew of one hand can die, so it stops soaking up every raid for free.
- **Depends on**: —
- **Files**: `src/game-engine/combat/resolve.ts` (`:118`), its test, the raid tests that count losses.
- **Steps**:
  1. `loserLosses` becomes the larger of 1 and `floor(size × LOSER_LOSS_FACTOR)` when the loser has at least one hand; the existing casualty rule (`troops/casualty.ts:83`) then dissolves the crew.
- **Tests**: unit: a defending crew of 1 that loses a raid is dissolved; a crew of 40 still loses 28 and a crew of 80 still loses 56 when beaten.
- **Out of scope**: Raid power and targets (SB8).

### SB6 — A lost raid costs the wreck something
- **Goal**: When raiders win, the raided wreck loses something real, so leaving a wreck without a crew is felt.
- **Depends on**: the owner's answer below.
- **Files**: `src/game-engine/economy/raidRun.ts` (`:91-95` rewrites `pledgedToPlayer` to itself, a no-op), `src/game-engine/wreck/loyalty.ts` (the constant), tests.
- **Steps**:
  1. Replace the no-op at `raidRun.ts:95` with the owner's pick; with the recommended pick, loyalty falls by `RAID_LOSS_LOYALTY`, a named constant starting at 10, never below 0.
  2. The raid message says what was lost; run it through customer-words.
- **Tests**: unit: after a lost raid loyalty is lower by the constant and not below 0; after a repelled raid it is unchanged.
- **Out of scope**: Raid power and targets (SB8).
- ❓ **For the owner**: what a lost raid costs. Recommended: loyalty, since the ecology win and the pledge already depend on it. Others: the pledge ends when the crew is gone, or the raiders take glass.

### SB7 — One number for the capital's strength
- **Goal**: The capital's garrison strength is written in one place.
- **Depends on**: SB10 (if the capital is cut, this slice is dropped).
- **Files**: `src/data/forts.ts` (`:12` writes 400), `src/game-engine/acts/endgame.ts` (`:18` `CAPITAL_STRENGTH`, never used), `endgame.test.ts`.
- **Steps**:
  1. `forts.ts` imports `CAPITAL_STRENGTH` for Cinderhold.
- **Tests**: unit: the capital's strength in `INITIAL_FORTS` equals `CAPITAL_STRENGTH`, and it is the strongest fort.
- **Out of scope**: The other three strengths.

### SB8 — Raids in acts 3 and 4 stop grinding the weakest crew
- **Goal**: On easy and normal, a crew drilled to 70 with cutlasses still wins its raids until day `RAID_HOLD_DAYS` of an act (a named constant; 24, three tithe cycles, is a probe for the owner to confirm). Today it is beaten from about day 8 of act 3 on normal and day 14 on easy.
- **Depends on**: SB3b, SB5, SB6.
- **Files**: `src/game-engine/combat/resolve.ts` (`:133-134` base power and power per day), `src/game-engine/economy/raidTarget.ts` (`:22-27`), tests.
- **Steps**:
  1. With the SB3b agent, measure for each crew the day it first loses a raid.
  2. Make the smallest change that reaches `RAID_HOLD_DAYS`: either lower `RAID_POWER_PER_DAY`, or make the target rotate so one wreck is not hit twice in a row.
- **Tests**: unit: the target rule or the constant as changed; a play test on seeds 1 to 4, easy and normal, for the hold days.
- **Out of scope**: Act 2 raids (SA4), the tithe.

### SB9 — Windtraps and springs count toward the Sea ending
- **Goal**: A player can buy a windtrap, and a planting crew that carries one raises its region's water twice as fast, so the Sea ending takes about half the days.
- **Depends on**: SA3 (the cache is sold).
- **Files**: `src/game-engine/market/market.ts` (stock), `src/game-engine/economy/upkeepRun.ts` (`:16-35`), `src/game-engine/theReturn/theReturn.ts` (`:61` the doubling, `:68` `windtrapBuildDays`), tests.
- **Steps**:
  1. `MARKET_STOCK` sells a `windtrap` (the kind exists at `troops/types.ts:11`) from act 3 on, at a named price.
  2. In the daily Return step, a crew carrying a windtrap sets its region's `springs` to 1 after `windtrapBuildDays(skill)` days of planting there (`GameState.ts:94` starts every region at 0); the existing doubling then applies.
- **Tests**: unit: not for sale in act 2; after the build days the region's springs is 1 and a crew of 40 raises water twice as fast as without; 30 water to 60 takes about 14 days, not 28.
- **Out of scope**: The glass-income cost of greening (`theReturn.ts:94` is never called), the loyalty floor for green regions (`:78`), water on the map.
- ❓ **For the owner**: (1) which act unlocks windtraps; step 1 says act 3 as a starting pick, and the unlock act decides how early a player can green. (2) Whether an ecology win on the first day of act 4 is acceptable. Water at 30 or more never drains and growth carries across acts, so a player who greens three regions in acts 2 and 3 wins at the first act-4 day boundary. Windtraps make that quicker.

### SB10 — ❓ Does the military win stay?
- **Goal**: The owner decides whether taking the capital stays a way to win, and the code follows.
- **Depends on**: —
- **Facts**: As shipped it cannot be won: no crew can stand at a fort, and one crew is at most 40 hands, while the capital needs at least 46 at the best skill, weapon and roll. With crews that can march (SB1a), two crews of 40, the tutor and disruptors take it on easy. The runs used two disruptors and charged 300 glass; by the code one disruptor arms every crew present, so 150 may be enough (not measured). 150 is at or above the 109 to 154 held at act-3 entry.
- **Options**: (a) keep it and make it affordable, by pricing disruptors or fort strength; (b) cut it, so the Sea ending is the only win; (c) leave it unreachable, which keeps dead code and is not recommended. Recommended: (a).
- **Files**: `04-decisions.md`; for (b), `src/game-engine/acts/transitions.ts` (`win_military`, `:71`), `endgame.ts` (`:76-118` the Emperor's demand and countdown, no callers), `actRun.ts` (`:39` `palaceHeld`, `:42` countdown), tests.
- **Steps**:
  1. The owner picks; the pick is written to `04-decisions.md`.
  2. For (b): delete the capital, `win_military`, `loss_palace` and the demand code in one commit. For (a): wiring the demand and `palaceHeld` becomes its own slice.
- **Tests**: for (b): the reachability and transitions tests list the endings left; no unused export remains.
- **Out of scope**: The balance numbers for (a).
