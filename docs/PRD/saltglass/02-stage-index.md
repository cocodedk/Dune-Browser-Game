# Saltglass — stage board

The live status of every slice in [01-slice-plan.md](./01-slice-plan.md). Details (steps, files,
tests) live in the plan; this board holds only status.

## Status legend

`TODO` · `IN PROGRESS` · `BUILT` (merged, not yet played) · `VERIFIED` (gate passed and the diff read)

## Rules

- Follow **Depends on**, not id order.
- ❓ = a decision only Babak can make; the slice does not start until he answers.
- At most two agents build at once, and never two on `src/types.ts`, `src/game-engine/GameLoop.ts`
  or `src/ui/store.ts`.
- Every slice that changes saved state raises `SCHEMA_VERSION`.
- Proof: the tiered pre-commit hook (`scripts/check-tier.sh`) plus, for screen code, the WebMCP
  play scripts once S115 lands. There is no CI test job (S116). The six-minute act-1 play spec runs
  with `npm run test:play` when a slice lands, not in the hook (#158).
- The pre-commit hook runs from `.githooks` (`git config core.hooksPath`, checked 2026-12-02).

## Board

| # | Slice | Phase | Depends on | Builder | ❓ | Status |
|---|---|---|---|---|---|---|
| S00 | Tiered pre-commit hook | P0 | — | session |  | **VERIFIED** |
| S01 | Plain 2D map behind ?view=2d | P1 | S02, S04, S05 | session |  | **BUILT** |
| S02 | Saltglass stage board and live gate check | P1 | — | session |  | **BUILT** |
| S03 | Deploy policy during the pivot | P1 | S02 | session |  | DROPPED (Babak: keep auto-deploy) |
| S04 | Move dispatchPick into runtime | P1 | S02 | oc-agent |  | **BUILT** |
| S05 | Move three-free helpers out of game-render | P1 | S02 | oc-agent |  | **BUILT** |
| S06 | Extract frame loop and mode signals | P1 | S04 | oc-agent |  | **BUILT** |
| S07 | Move the debug handle out of game-render | P1 | S06 | session |  | **BUILT** |
| S08 | 2D host runs the game | P1 | S01, S06, S07 | session |  | **BUILT** |
| S09 | 2D debug extras | P1 | S08 | oc-agent |  | **BUILT** |
| S10 | First WebMCP read tools on the game page | P1 | S08 | session |  | **BUILT** |
| S11 | 2D keyboard and skip input | P1 | S08 | oc-agent |  | **BUILT** |
| S12 | 2D travel on the map | P1 | S08 | session |  | **BUILT** |
| S13 | 2D map drawing | P1 | S12 | session |  | **BUILT** |
| S14 | 2D location scene with hotspots | P1 | S13 | session |  | **BUILT** |
| S15 | 2D conversation view | P1 | S14 | oc-agent |  | **BUILT** |
| S16 | Audio in 2D | P1 | S08 | oc-agent |  | **BUILT** |
| S17 | Whole e2e suite on 2D | P1 | S11, S12, S15, S16, S09, S10, S115 | session |  | **BUILT** |
| S18 | Bible palette tokens | P2 | S03 | oc-agent | ❓ | **BUILT** |
| S19 | Sprite registry with procedural placeholders | P2 | S13, S14, S18 | session |  | **BUILT** |
| S20 | PNG atlas overrides placeholders | P2 | S19 | session |  | **BUILT** |
| S21 | Art spec for Babak | P2 | S20 | session | ❓ | **BUILT** |
| S22 | Bake the Dragonfly sprite frames | P2 | S20, S18 | session | ❓ | **BUILT** |
| S23 | Art batch 1: map and places | P2 | S21 | babak |  | TODO |
| S24 | Art batch 2: portraits and camp backdrops | P2 | S21, S51 | babak |  | TODO |
| S25 | Art batch 3: parallax layers | P2 | S21 | babak |  | TODO |
| S26 | Babak plays the 2D path | P3 | S17, S19 | babak | ❓ | **BUILT** |
| S27 | Make 2D the default | P3 | S26 | oc-agent |  | **BUILT** |
| S28 | Remove the 3D runtime path | P3 | S27 | session |  | **BUILT** |
| S29 | Bundle without three | P3 | S28 | session |  | **BUILT** |
| S30 | CI and Playwright without GPU | P3 | S28 | session |  | **BUILT** |
| S31 | Delete dead 3D render code | P3 | S29, S30 | session | ❓ | **BUILT** |
| S32 | Delete unused shops | P3 | S22, S31 | session | ❓ | **BUILT** |
| S33 | Fresh Saltglass save store | P4 | S02 | session | ❓ | **BUILT** |
| S34 | Cut the faction sandbox | P4 | S33 | session |  | **BUILT** |
| S35 | Prepare the prescience cut | P4 | S33 | oc-agent |  | **BUILT** |
| S36 | Replace the four prescience gates | P4 | S35, S34 | session | ❓ | **BUILT** |
| S37 | Delete prescience | P4 | S36 | session |  | **BUILT** |
| S38 | Grey storm state | P4 | S33 | session | ❓ | **BUILT** |
| S39 | Grey storm effects | P4 | S38 | session | ❓ | **BUILT** |
| S40 | Draw the Grey on the map | P4 | S38, S19 | session |  | **BUILT** |
| S41 | Speaker guard test | P5 | S02 | oc-agent |  | **BUILT** |
| S42 | Rename characters and speakers | P5 | S41, S03 | session |  | **BUILT** |
| S43 | Place mapping table | P5 | S02 | session | ❓ | **BUILT** |
| S44 | Rename places | P5 | S42, S43 | session |  | **BUILT** |
| S45 | Rename factions shown to players | P5 | S42 | session |  | **BUILT** |
| S46 | Wording pass: guidance copy | P5 | S44, S45 | session |  | **BUILT** |
| S47 | Wording pass: pledge, gift, village and crew panels | P5 | S46 | session |  | **BUILT** |
| S48 | Wording pass: ledger, settlement, prompt, hint and status | P5 | S47 | session |  | **BUILT** |
| S49 | Wording pass: engine messages | P5 | S39, S46 | session |  | **BUILT** |
| S50 | Saltglass title in game | P5 | S18, S03 | session |  | **BUILT** |
| S51 | Rename character ids | P6 | S42, S33 | oc-agent |  | **BUILT** |
| S52 | Rename faction ids | P6 | S51, S34, S45 | oc-agent |  | **BUILT** |
| S53 | Rename place ids | P6 | S44, S52 | oc-agent |  | **BUILT** |
| S54 | Free the word wreck in desert sites | P6 | S38 | oc-agent |  | **BUILT** |
| S55 | sietch to wreck: state and types | P6 | S53, S54 | oc-agent |  | **BUILT** |
| S56 | sietch to wreck: modules and files | P6 | S55 | oc-agent |  | **BUILT** |
| S57 | spice to glass | P6 | S56, S37 | oc-agent |  | **BUILT** |
| S58 | quota to tithe | P6 | S57, S48 | oc-agent |  | **BUILT** |
| S59 | solaris to marks | P6 | S58 | oc-agent |  | **BUILT** |
| S60 | Travel modes and equipment to skiffs | P6 | S59 | oc-agent |  | **BUILT** |
| S61 | ecology to the Return | P6 | S60 | oc-agent |  | **BUILT** (#140) |
| S62 | Act structure | P7 | S61 | session | ❓ | TODO |
| S63 | Logbook state | P7 | S62 | session |  | TODO |
| S64 | Dragonfly state and unlock | P7 | S63, S36 | session | ❓ | TODO |
| S65 | Weir state | P7 | S64 | session | ❓ | TODO |
| S66 | Isra romance state | P7 | S63 | session | ❓ | TODO |
| S67 | Time with Isra actions | P7 | S66, S14 | session | ❓ | TODO |
| S68 | Ren caught in the Grey | P7 | S39, S66 | session | ❓ | TODO |
| S69 | Company match choice | P7 | S62, S66 | session | ❓ | TODO |
| S70 | Isra and her crews leave on the match | P7 | S69 | session |  | TODO |
| S71 | Clan stance in open war | P7 | S62 | session | ❓ | TODO |
| S72 | Clans raid back after Tamsin's training | P7 | S71 | session | ❓ | TODO |
| S73 | Endings | P7 | S63, S65, S70 | session | ❓ | TODO |
| S74 | Final choice replaces the Emperor demand | P7 | S73 | session | ❓ | TODO |
| S75 | Letter hook on the tithe cycle | P7 | S62 | session |  | TODO |
| S76 | Opening briefing and ledger | P8 | S62 | session |  | TODO |
| S77 | First clan trust at The Tern's Keel | P8 | S76 | session |  | TODO |
| S78 | Cut the Tabr dilemma | P8 | S77 | session | ❓ | TODO |
| S79 | Act 1: Port Lumen | P8 | S78 | session |  | TODO |
| S80 | Act 1: out on the salt | P8 | S79 | session |  | TODO |
| S81 | Faction conversations: clans, runners, pan towns | P8 | S80 | session |  | TODO |
| S82 | Faction conversations: Orrin, Company and core | P8 | S81 | session |  | TODO |
| S83 | Act 2: the Reaches | P8 | S80 | session |  | TODO |
| S84 | Act 2: Kit and Brannock's book | P8 | S83 | session |  | TODO |
| S85 | Aurel's letters | P8 | S75, S79 | session |  | TODO |
| S86 | Isra romance beats | P8 | S67, S68, S84 | session |  | TODO |
| S87 | Act 3: the trap and the match | P8 | S69, S84 | session |  | TODO |
| S88 | The pilgrimage to the Weir | P8 | S65, S87 | session |  | TODO |
| S89 | Act 4: open war and the legend | P8 | S88, S72 | session |  | TODO |
| S90 | The gathering and the reveal | P8 | S74, S89 | session |  | TODO |
| S91 | Ending texts | P8 | S73, S90 | session |  | TODO |
| S92 | Camp scenes with portraits | P9 | S15, S20, S51 | session |  | **BUILT** |
| S93 | Parallax scene component | P9 | S20 | session |  | **BUILT** |
| S94 | Parallax opening | P9 | S93, S50 | session |  | **BUILT** |
| S95 | ASCII logbook panel | P9 | S63 | session |  | TODO |
| S96 | ASCII Company terminal ledger | P9 | S58 | session |  | TODO |
| S97 | Dragonfly on the map | P9 | S22, S64 | session |  | TODO |
| S98 | Ending scenes on screen | P9 | S91, S93 | session |  | TODO |
| S99 | Name and address decision | P10 | S02 | babak | ❓ | **BUILT** |
| S100 | Product names in code | P10 | S99, S32, S98 | oc-agent |  | TODO |
| S101 | Site without third-party loads | P10 | S99 | session | ❓ | **BUILT** |
| S102 | English site copy | P10 | S101 | session |  | **BUILT** |
| S103 | Persian site copy | P10 | S102 | session |  | **BUILT** |
| S104 | Social card | P10 | S102 | session |  | **BUILT** |
| S105 | README and llms.txt | P10 | S99, S29 | session |  | **BUILT** |
| S106 | Game WebMCP action tools | P10 | S10, S95, S28 | session |  | TODO |
| S107 | Site WebMCP and llms.txt section | P10 | S102, S105, S106 | session |  | TODO |
| S108 | CODEX layout for the 2D architecture | P10 | S31, S32 | session |  | **BUILT** |
| S109 | Final Dune-word sweep | P10 | S91, S100, S103, S104, S107, S108 | oc-agent |  | TODO |
| S110 | Babak full playtest | P11 | S98, S109, S23, S24, S25, S92, S94, S96, S97, S40, S85, S86 | babak |  | TODO |
| S111 | Balance from playtest | P11 | S110 | session |  | TODO |
| S112 | e2e for the endings | P11 | S111 | session |  | TODO |
| S113 | Go live | P11 | S112 | babak | ❓ | TODO |
| S114 | WebMCP action tools for play scripts | P1 | S10 | session |  | **BUILT** |
| S115 | Play scripts test the game through WebMCP | P1 | S114 | session |  | **BUILT** |
| S116 | Retire the CI verify job | P0 | S00 | session |  | **BUILT** |
| S117 | Split Map2DContainer | P1 | S19 | session |  | **BUILT** |
| S118 | 2D readiness pass | P1 | S117, S50, S33 | session |  | **BUILT** |
| S119 | WebMCP tools for every opening action | P1 | S118 | session |  | **BUILT** |
| S120 | 2D-only screen defects from the S118 play | P1 | S118 | session |  | **BUILT** |
| S121 | Coach marks never cover controls | P1 | S118 | session |  | **BUILT** |
| S122 | Tithe modal input and arithmetic shown | P1 | S118 | session |  | **BUILT** |
| S123 | Proper-noun pass on dialogue and visible text | P5 | S51, S47 | session |  | **BUILT** |
| S124 | No duplicate 2D runs in the view-3d project | P1 | S27 | session |  | **BUILT** |
| S125 | Cut what the faction sandbox left behind | P4 | S34, S52 | session |  | **BUILT** |
| S126 | Reduced motion for the opening | P9 | S94 | session |  | **BUILT** |
| S127 | Place scene opens when a trip starts as a dialogue closes | P1 | S120 | session |  | **BUILT** |
| S128 | No 404s on load and a readable objective on the light map | P1 | S120 | session |  | **BUILT** |
| S129 | Small screen defects from the second replay | P1 | S128 | session |  | **BUILT** |
| S130 | Second proper-noun pass | P5 | S123, S37 | session |  | **BUILT** |
| S131 | A sim policy that leaves act 1 | P7 | S37 | session |  | **BUILT** |
| S132 | Every text box dead centre in one frame | P11 | — | session |  | **BUILT** (#134) |
| S133a | Trade opens the shop in the centre frame | P11 | S132 | session |  | **BUILT** (#145) |
| S133b | Every new crew gets its work prompt | P11 | — | session |  | **BUILT** (#146) |
| S133c | Pledge and Gift scene spots, and a trade WebMCP tool | P11 | S133a | session |  | **BUILT** (#148) |
| S134 | One word and one unit per thing | P11 | — | session |  | **BUILT** (#147) |
| S135 | Hints, notes and the step list are readable | P11 | — | session |  | **BUILT** (#143) |
| S136 | The map shows routes, glass fields, crews and an unknown-place hint | P11 | — | session |  | **BUILT** (#144) |
| S137 | Moments land with a tone and a banner | P11 | — | session |  | **BUILT** (#142) |
| S138 | Joss speaks of fields only when you have crews | P11 | — | session |  | **BUILT** (#141) |
| S139 | Act 1 can be finished by prospecting | P11 | — | session |  | **BUILT** (#136) |
| S140 | Messages and the objective banner share the boxes' centre | P11 | S132 | session |  | **BUILT** (#135) |
| S141 | Messages never cover an open box | P11 | S140 | session |  | **BUILT** (#137) |
| S142 | The clan find lands on its day, with a countdown | P11 | S139 | session |  | **BUILT** (#150) |
| S143 | The banner names a next action, and you can wait | P11 | — | session |  | **BUILT** (#151) |
| S144 | Market and tithe choices say what they cost | P11 | — | session |  | **BUILT** (#149) |
| S145 | The third-pledge refusal says how to earn it | P11 | S143 | session |  | **BUILT** (#153) |
| S146 | One centred box at a time, the card hides under any confirm | P11 | S133c | session |  | **BUILT** (#152) |
| S147 | Every map mark names itself on hover | P11 | S136 | session |  | **BUILT** (#154) |
| S148 | A play spec reaches act 2 with tools alone | P11 | S142 | session |  | **BUILT** (#155) |
| SF1+SF2 | Hand-drawn 32×32 faces: Aurel, Wenna, Varga | P12 | — | session |  | **BUILT** (#163) |
| SA5 | Act-2 goal constants and a pure raid target | P12 | — | session |  | **BUILT** (#161) |
| SA1 | No "act 1 continues" in act 2 | P12 | — | session |  | **BUILT** (#162) |
| S162 | Grey storms as a dense swirl of small characters | P12 | — | session |  | **BUILT** (#164) |
| SA2 | A day-loop gate that act 2 can be finished | P12 | — | session |  | **BUILT** (#165) |
| S161 | "Let me look." opens the market | P12 | — | session |  | **BUILT** (#166) |
| S160 | Pixel icons for Gift, Speak and Depart | P12 | — | session |  | **BUILT** (#167) |
| S163 | The hook runs only the tests a change needs | P12 | — | session |  | **BUILT** (#168) |
| S168 | The slowest unit tests cut to what they prove | P12 | — | session |  | **BUILT** (#170) |
| S165 | The hook, round 2 | P12 | — | session |  | **BUILT** (#171) |
| S164 | A test-only 40× clock; full run 6.4 → 1.5 min | P12 | — | session |  | **BUILT** (#172) |
| S160b | Pixel icon for Pledge | P12 | — | session |  | **BUILT** (#173) |
| SA3+SA4 | Bulb cache in the market; no raids in act 2 | P12 | — | session |  | **BUILT** (#174) |
| SF3 | A lighter tile behind each face; distinctness tests | P12 | — | session |  | **BUILT** (#176) |
| SEND | The built game ends at the end of act 2, and says so | P12 | — | session |  | **BUILT** (#177) |
| SA8 | The tithe stops growing at a ceiling of 60 | P12 | — | session |  | **BUILT** (#178) |
| SF4 | Six clan faces | P12 | — | session |  | **BUILT** (#179) |
| SF5 | Three House Orrin faces | P12 | — | session |  | **BUILT** (#180) |
| SA6+SA7 | The banner names the next step in act 2 | P12 | — | session |  | **BUILT** (#181) |
| SF6+SF7 | The last eight faces (20 of 20) | P12 | — | session |  | **BUILT** (#182) |
| SPLAY | One play spec: new game to the end card on Normal | P12 | — | session |  | **BUILT** (#183) |
| S169 | Tests wait on game state; duplicate specs folded | P12 | — | session |  | **BUILT** (#184) |
| SF8 | The procedural trait tables retired | P12 | — | session |  | **BUILT** (#185) |
| SA9 | The banner sends the prospecting crew back to harvest | P12 | — | session |  | **BUILT** (#186) |
| SKEEP | Three hidden fields open at the act-2 goals; the end card shows the newest ending | P12 | SEND | session |  | **BUILT** (#189) |

## Chores merged without a slice id

- **#156** Playwright builds the game before it starts the preview server. A stale `dist/`
  (it is gitignored) made `centerFrame` fail on main with no fault in the code. Local runs now
  use at most `LOCAL_WORKERS = 4` workers.
- **#157** Fix: the place scene opens when a trip lands within one frame. An e2e flake found it
  (`webmcpTrade.spec.ts` timed out about 1 run in 4). Players cannot reach it: a trip lasts at
  least 4 seconds and one frame adds at most 0.5. Only the debug clock jump that e2e uses can do it.
- **#158** The act-1 play spec (`e2e/play/act1.play.spec.ts`, about six minutes) runs with
  `npm run test:play`, not in every commit's hook.
