# Saltglass — decisions made without Babak

Babak delegated decisions on 2026-12-03 ("don't ask me. ask advisor"). Each entry below was decided
by the advisor or the session, not by him. He reviews this file once; anything he overturns becomes
a new slice.

- **S43 place map** (2026-12-03): approved as drafted after Babak said "just do it". Isra stays at
  Saint Ebba (today's data), not The Tern's Keel (the bible).
- **S33 save store** (advisor, 2026-12-03): yes. Start a fresh Saltglass save store, drop the Dune
  migration code, discard saves on later shape changes. An unreadable or missing save says so in one
  line, never silently.
- **S99 repo and site rename** (advisor, 2026-12-03): parked for Babak. Outward-facing and hard to undo;
  nothing needs it before P10.
- **S50 title** (session, 2026-12-03): the in-game title is "Saltglass" as a working title. An extended
  search found no game called exactly "Saltglass", but small projects use compound titles:
  "Saltglass Reach" (a tabletop game on itch.io and a browser demo on GitHub Pages) and "Saltglass Duel"
  (a browser fighting game on GitHub). The title is one named constant, so it is cheap to change.
- **S117** (advisor, 2026-12-03): split Map2DContainer before more slices touch it.
- **Waits for Babak**: S26 (his play of the 2D path) and everything behind it (S27–S32, the 3D
  retirement, including the ornithopter shop), his art batches (S23–S25), S99, the playtest (S110)
  and go-live (S113).

## Update (advisor, 2026-12-03, after Babak said "build until it makes sense to the advisor")

The "Waits for Babak" line above is replaced by:

- **S26** (his play): go, behind a readiness slice **S118** (known 2D defects fixed, an independent
  agent plays title → first tithe through the tools and reads every screenshot). Then S27; a git tag is
  pushed before S28, then S28–S31.
- **S32**: keep `vehicle-shop/ornihopter` (the Dragonfly bake source; Babak asked not to lose it).
- **S21**: write the art spec; the art source stays "placeholders ship" (no image tool here, nothing
  from the web goes into this public repo). S23–S25 cannot be agent-built.
- **S22**: build the Dragonfly bake alone (it opens a 3D page); the contact sheet is kept in docs/.
  Look not signed off by Babak.
- **S38**: storm numbers are set so new glass fields appear at today's rate (worm and field constants);
  checked with acts/reachability.test.ts and npm run sweep before and after S39.
- **S99**: the name is "Saltglass"; repo and domain stay as they are (parked: outward-facing, and
  "Saltglass Reach" and "Saltglass Duel" exist). S100, S101 and S105 may proceed.

## Update (advisor, 2026-12-03, after the S118 play)

- **S26 settled (advisor, delegated):** the independent play reached the first tithe in 2D; 2D becomes
  the default now (S27, reversible). One Playwright project stays pinned to ?view=3d until S28.
- **S28–S31 hold** until: S22 has baked the Dragonfly and the contact sheet is read; S120 has landed; a
  fresh agent replays main with no 2D-only defect of medium or worse; a git tag is pushed.
- **New slices S119–S123** come from the play report (`05-play-report-s118.md`). Story contradictions
  in dialogue go to the P8 slices; ledger and tribute wording goes to S48; balance stays with S111.

## Update (advisor, 2026-12-03, late morning)

- **S36 — a reach rule, read this first (advisor, delegated):** with prescience gone, remote orders and
  finding hidden wrecks wait for the repaired Dragonfly (`canUseDragonfly`, false until S64); raids give a
  fixed warning taken from today's formula at the prescience level sim runs hold. If the sweep shows the
  campaign can no longer be finished, a temporary day-based stand-in is used, marked "until S64".
- **S92:** a generic conversation shows the archetype's portrait (for example `village-elder.png`), not
  the portrait of whoever lives there. Accepted; the six archetype portraits are added to the art spec.
- **Order from here:** S22 (Dragonfly bake) runs alone after the current wave; then S38, S37 and S125 one
  at a time (each touches `types.ts`); S123 after S53. Then a fresh agent replays main, a git tag is pushed,
  and S28 may start.

## Update (advisor, 2026-12-03, midday) — S36 revised, a reach rule

- **Replaces the S36 entry above.** The day-based stand-in cannot be derived: no sim run gains
  prescience or leaves act 1, even on main, and the S36 build left act 1 impossible to finish.
- **Finding hidden wrecks: no gate.** Act 1 needs a third pledge that only prospecting can discover.
  S62 decides whether act 1 still needs a prospected wreck; S64 may then take the gate back.
- **Remote orders:** wait for the Dragonfly (`canUseDragonfly`, false until S64).
- **Raid warning:** `RAID_NOTICE_DAYS` equals what the old formula gave at the top prescience level, the
  only warning length the game has shown. Noted for S111.
- **Holds on S28 now also include S127** (the place scene not opening when a trip starts as a dialogue closes).

## Update (advisor, 2026-12-03, afternoon)

- **S22:** the Dragonfly frames are baked (`docs/PRD/saltglass/dragonfly-contact-sheet.png`). Read by the session: an insect-like craft with no rear rotor and distinct headings, body short against the wings. **Look not signed off by Babak.**
- **S28 holds met:** S22, S120 and S127 landed; the second replay (`06-replay-2-report.md`) found no medium-or-worse 2D defect; tag `saltglass-pre-3d-removal` pushed. S28 started.
- The replay's story mismatches (Joss talks of crews before any exist; the Auditor speaks away from Port Lumen) go to the P8 story slices; its small screen defects are S129.

## Update (advisor, 2026-12-03, mid-afternoon)

- **Prospecting reveal order — a reach rule (advisor, delegated).** A sietch find reveals hidden clan-owned
  places first, then any other hidden place in list order, so every place stays findable. (S36 had briefly
  limited it to clan places; fixed the same day.)
- **S31: yes** — delete `src/game-render` (the tag `saltglass-pre-3d-removal` keeps it). The Dragonfly
  bake and the ornithopter workshop must keep working.
- **S39: yes** — storms bury crews and leave fading fields, and do not block travel. Which crews: those the
  worm roll could take, with the same outcome, unless the bible says otherwise; the opening crew must survive
  to the first tithe across many seeds. Storm fields come on top of prospecting finds; the combined rate goes
  to S111.
- **S99:** decided earlier (name Saltglass, repo and domain unchanged); marked decided on the board.

## Update (advisor, 2026-12-03, evening)

- **S32: yes (advisor, delegated)** — every shop except `vehicle-shop/ornihopter` is deleted. Restore with
  `git checkout saltglass-pre-3d-removal -- character-shop landscape-shop vehicle-shop/harvester`. Git-ignored
  files under those folders were left in the main checkout (146 in the desert-kingdom feedstock pack, 22 in
  the cliff and sietch feedstock folders, 39 under `.shots/`); they are in no commit or tag.
- **S101: yes** — the brand.cocode.dk frame stays. It loads only cocode.dk hosts (brand.cocode.dk `/v1.css`,
  `/v1.js`; cocode.dk fonts). Fonts are self-hosted from @fontsource. S102 carried S101 because both pages
  had to drop under 200 lines first.
- **Words chosen where the bible gives none — for Babak to confirm or rename:**
  - S130: Kaitain → "the court", heighliner → "ship", Giedi Prime → "from far off", "Usul" dropped.
  - S49: Krys blades → "cutlasses", Fedaykin → "clan fighters".
  - S54: the desert site kind `spice_blow` → `glass_seam`.
  - S103 Persian glossary: tithe → خراج, saltglass → شیشه‌نمک, the Grey → «خاکستری», wreck clans → طایفه‌های کشتی‌نشین.
- **S131:** 5 of 100 pathfinder runs leave act 1 after S39 (seeds 1, 15, 19, 43, 77); runs stop at day 44, so
  no raid fires yet. Lengthen them before S62.
- **S31** rewrote the CLAUDE.md non-negotiables: "Scene and rendering in src/game-render/" → "2D rendering in
  src/ui/map2d/ and src/ui/scene2d/ … Nothing under src/ imports three"; the DataTexture clause was dropped,
  the no-DOM/WebGL-in-unit-tests rule kept.

## Update (advisor, 2026-12-03, night)

- **S139: act 1 can be finished (advisor, delegated).** No dialogue revealed a hidden place, and a region closed
  after 3 finds, so 5 of 100 pathfinder runs left act 1. Now: after 3 crew-days of prospecting with no wreck
  find, the next find is the first hidden clan place (act 1 only); wreck finds no longer use up a region; a
  cache find gives 20 saltglass. Result: 66 of 100 runs leave act 1 by day 44.
- **S132 and S140, his request:** every text box, message and the objective banner share the screen's centre
  line; messages that need no answer clear after 2 seconds (S140 dropped the 5-second hold). S141: messages
  stack under an open box instead of over it.
- **S60:** harvester ids keep their name; no document names a new word for them.
- **Open for S64:** a crew with only a Dragonfly cannot prospect; the "long-range skiff" refusal text; the
  dragonfly equipment kind and `canUseDragonfly` answer the same question twice. Two skiff dialogue lines still
  talk about the air.
- **Still says "tribute":** several dialogue lines (opening briefing, palace, Q1 debrief). Swept in S134.

## Update (2026-12-04)

- **The owner's play questions, word for word, and the slice that answered each.** The match of each
  question to a slice is the session's reading of what the slice was built for.
  - "shall I buy a harvester or skiff. i have 110 and have to deliver 90 in 4 days and harvester is 100 and
    skiff is 80 worth" → **S144**: a market row says how far a buy leaves you short of the next tithe
    ("Buying this leaves you 80 short of the tithe due in 4 days.").
  - "what do I do meanwhile?" → **S143**: the banner names one next action, and a Wait button runs the
    clock until something happens.
  - "shall I pay full or the smallest and save some to buy skiff" → **S144**: each tithe choice says
    whether it counts as a tithe paid in full.
  - "what are the ascii circles" → **S147**: every map mark names itself on hover.
  - "I paid the third time" → **S145**: the third-pledge refusal says how to earn it (pay a tithe in
    full, pledge, and every 10 charisma holds one more clan).
  - "i have paid everything in full and now I am running short" → **S143**: the banner says when the
    crews will fall short of the next tithe and names the nearest clan to win.
  - "i have not bought anything" → **S143**, the same answer: the shortfall comes from having one crew,
    not from spending; **S144** shows what a buy costs.
- **S142: the clan find lands on its day (advisor, delegated).** In act 1 the first hidden clan is found on
  the day the prospecting count reaches `PROSPECT_DAYS_TO_WRECK`, with no luck roll. The count is one per
  campaign day, however many crews prospect, and the constant is now one tithe cycle (8 days). 100 of 100
  pathfinder runs leave act 1 (66 of 100 after S139).
- **Balance left alone (advisor, delegated).** `LATER_CYCLE_GROWTH` (1.5) and the hand rate
  (`EXTRACTION_RATE.hand`, 7) do not change. One crew falls behind as the tithes grow; two crews pay every
  tithe in full. S143 tells the player so.
- **S145 says "charisma" (session).** The slice text said "standing". The screen already says charisma, so
  the refusal and the banner say charisma too.
- **S147 storm line (session).** It says Grey storms bury crews and leave a glass field behind, as the
  engine does, not that they "bury fields".
- **S148 went outside its slice (session).** The play spec needed three changes the slice did not name:
  `order_crew` takes the task `prospect` (a crew with a skiff searches the desert); `describe` returns the
  story act; and the gift check became `checkGift` in `WreckVisitSystem.ts`, read-only, so the WebMCP tool
  and the command ask the same question.
- **The act-1 play spec runs at landing, not in the hook (session, #158).** It takes about six minutes.
  `npm run test:play` (`PLAY_ALL=1`) runs it; the hook and `npm test` skip it. The opening play spec stays
  in the hook. `npm test` lists 67 tests, 68 with `PLAY_ALL=1`.

## Update (2026-12-05): act 2 and faces

- **Act 2 was unfinishable** (measured, 64 headless runs): water never rose (no bulb_cache source), raids 1 and 2 could not be won on normal, and the act-2 tithe outran income. The owner was told his save cannot reach act 3.
- **D1 bulb cache in the market from act 2, price a constant starting at 40** — advisor, delegated (the owner: "no idea").
- **D2/D3 raids leave act 2; act-2 exit is water 30 + charisma 50** — advisor, delegated, from the bible's arc (open war after the trap).
- **D4 act 3 reachable on easy and normal; hard with S111** — advisor, delegated.
- **D5 a fourth pledge is not blocked** — advisor, delegated.
- **Faces**: the owner rejected the old trait renderer ("the old faces were slop"); the hand-drawn 32×32 grid style was approved by the owner on the three-face sheet ("why not"), #163.
- **Tests**: the owner: "we are running wild tests". S163 (#168) runs only the needed tests per commit and the full run with `npm run land`; S164 adds a test-only 40× clock.
- 2026-12-05 — The built game ends at the end of act 2: a last-built-act constant and an end card say so; acts 3-4 measured and sliced, not built (advisor, delegated).
- 2026-12-05 — **SA6+SA7 act-2 banner (session).** The act-2 play spec starts from a debug state at act 2 start (`__DUNE__.startActTwo`, the actTwo agent's day-29 state on normal, seed 1), not from a played act 1, which is act1.play's job. A cache in store is handed out at Ninefathom's market (its "issue to crew" button), so that step's Show points there. Act 2's short-tithe step does not say "win another clan": it says to keep the other crews harvesting, since pulling the planter back undoes the water. `order_crew` takes the task `ecology` (the plant button), the engine's own task name, as `issue_equipment` reports it.
- 2026-12-05 — **SA8 tithe ceiling 60 (session).** Cycles 0-3 unchanged; cycle 4 and later cap at 60 before difficulty. A player who starts planting 10 days late still ends act 2 on day 67 on Normal (seeds 1-8). The pathfinder still leaves act 1 in 100 of 100 runs.
- 2026-12-05 — **SKEEP: three fields open at the act-2 goals (advisor, delegated).** After the end card, glass fields ran dry and a player who kept harvesting lost around day 117-132 on Normal. When act 2's goals are first met, the three authored fields still hidden (Rakehold Deep, Ninefathom Drift, Morrow Basin; 1,440 glass) are revealed with one event line. A player who then puts every crew on the fullest field survives to day 200 on 30 of 30 seeds (Normal). Field regrowth and stopping the tithe after the end were not chosen. A save that already passed the end card does not get the fields.
- 2026-12-05 — **Proof of the headline (session).** `e2e/play/campaign.play.spec.ts` plays a new Normal campaign (seed 1) from the briefing to the end card with WebMCP tools alone, following the banner, in 1.9 min on the test clock.
