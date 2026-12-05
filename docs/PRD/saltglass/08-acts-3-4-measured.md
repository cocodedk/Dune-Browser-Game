# Acts 3 and 4, measured (2026-12-05)

**Main point.** The built game cannot be finished past act 2. Act 3 has no exit: no crew can ever stand at a fort, so no assault can start. Act 4 is therefore out of reach. If act 3 is opened up, the Sea ending (the ecology win) becomes reachable, but only if the tithe stops growing by half each cycle. The military win stays out of reach with the manpower the game gives.

Status: measured, not built. The built game ends at the end of act 2 (see 04-decisions.md, 2026-12-05). The slices that follow from this report are in 01-slice-plan.md, section "Acts 3 and 4".

## Words used here

- **Crew**: a group of fighters and workers, 40 hands at the start. Each pledged wreck gives one.
- **Tithe**: the glass the Company demands every cycle. **Patience**: how many misses it allows. At 0 the run is lost.
- **Fort**: one of four Malvane strongholds. Taking two ends act 3. Taking the capital, Cinderhold, wins the military ending.
- **Cutlasses**: the `krys` weapon. **Disruptor**: the `sonic_disruptor` weapon, 1.8 times as strong. **Rook**: Tamsin Rook, the tutor who raises drill skill to 100.
- **Green region**: a region with water at 60 or more. Three green regions and average pledged loyalty of 80 win the Sea ending.

## How it was measured

Two headless measurement reports, one for act 4 and one for act 3. Both used throwaway tests that were deleted. The raw results are not committed.

- Line numbers in this document are to commit 98b677d, re-read there.
- **Act 4** ran on the real runner, seed 1, normal difficulty. The start was made up and generous: day 110, six pledged crews of 40, patience 3. Each run began from a fresh copy. There was no crew movement, no travel and no retargeting of fields.
- **Act 3** ran on main at 111e81f (its game rules and data match 5e6c995; four runtime and debug files differ), seeds 1 to 4, easy and normal. The planned act-2 fixes were imitated: a bulb cache sells for 40, raids are off in acts 1 and 2, and two raids count as repelled at act-2 entry.
- Where a run moved crews, it did so instantly, by writing the crew's place. That hides travel time.
- The tutor flag was set at act-3 entry. Disruptors were handed out at entry and charged 150 each, with glass clamped to 0. Pledges were kept up perfectly. Crews not sent to fight were set to harvest.
- The two reports measured different things. Do not add their numbers together.

## 1. Act 3 has no exit

Act 3 ends when two forts fall (`src/game-engine/acts/transitions.ts:92`). Three things stop that.

**1.1 No crew can stand at a fort.**
- An assault counts only crews whose place is the fort: `src/game-engine/economy/endgameOps.ts:14-23`, and again at `:43-46`. With nobody there it is refused as "too few" (`src/game-engine/acts/endgame.ts:50`).
- A crew's place is set once, when it is made: `src/data/troopGroups.ts:12` and `:70` (its home wreck). Nothing moves it afterwards. The only way a crew grows is a merge of a crew below 10 hands (`src/game-engine/troops/casualty.ts:100`).
- A new crew comes only from a pledge, and a pledge needs clan ground (`src/game-engine/WreckSystem.ts:47`). No fort place is clan ground: Pale Cistern belongs to the Company (`src/data/villages.ts:44`), Ninefathom and Rakehold to the pan-towns (`:81`, `:129`), Cinderhold to House Malvane (`:115`). The only code that changes an owner sets it to "player", never "clans" (`src/game-engine/VillageSystem.ts:15-24`).
- Measured, act 3: all four forts refuse as "too few" at act-3 entry on every seed. Act 4: with loyalty 100 and charisma 200, all four pledges were refused.
- The "garrison" order exists but does nothing. The assign rules accept it (`src/game-engine/troops/assign.ts:36-50`, `src/game-engine/commands/assignCrewCommand.ts:52`). The game replied "Crew ordered to garrison." and the force at the fort stayed 0. The crew card has no garrison button (`src/ui/CrewCard.tsx:36`).
- The fort panel adds a second gate: the button shows only when the player stands at the fort (`src/ui/FortPanel.tsx:39`, `:58`, `:65`). The command itself has no such check (`src/game-engine/commands/assaultCommand.ts:28-42`).

**1.2 Forts 2 to 4 are not on the map.**
- Rakehold, Pale Cistern and Cinderhold start undiscovered (`src/data/villages.ts:122`, `:37`, `:108`). Ninefathom is known (`:74`).
- Travel there is refused: "You know of no route there" (`src/game-engine/travel/rules.ts:99`, message at `:120`). Measured on every seed.
- Prospecting is the only code the reports found that reveals a place. The act-3 report says it finds only clan places. The code is wider (`src/game-engine/economy/prospectRun.ts:76`, `:93`): once no hidden clan place is left, it reveals any hidden place, in list order. Pale Cistern, Cinderhold and Rakehold come first in that list (`src/data/villages.ts:5-134`).
- That is by chance only. The guaranteed find works in act 1 only (`prospectRun.ts:73`). Otherwise a find is capped at 35 percent a day (`src/game-engine/troops/prospect.ts:15`), and a hidden place is 5 percent of finds (`prospect.ts:73-93`): at best 1.75 percent per crew-day. Up to six hidden clan places come first (`src/data/villages.wider.ts`, `src/data/villages.farside.ts`). This is a reading of the code, not a run.

**1.3 Even with both wires, the tithe ends act 3 in 20 to 35 days.** See section 5.

### What act 3 looks like, easy, seeds 1 to 4

At act-3 entry (day 57): three crews of 40, one at skill 70; cutlasses; 109 to 154 glass; smuggler standing 5; a tithe of 171 due day 60; the first raid lands day 62. On normal, act 3 starts day 51 (the run was helped past act 2 by hand), with 62 to 91 glass and no cutlasses.

- **As shipped:** 0 forts. The agent loses on days 74 to 81 (every pledge decayed, "abandoned"). With a perfect economy and no war, it loses on patience on day 92. Normal loses on day 76.
- **One crew of 40, skill 70, cutlasses, sent alone:** it loses 28 of 40 against Ninefathom, on every seed.
- **One crew, tutored to 100:** Ninefathom falls day 65 (95 percent). Rakehold fails the next day (0 percent). The run ends day 84 to 92.
- **Two crews, tutor, cutlasses:** Ninefathom day 61, Rakehold days 73 to 74. Act 4 starts. The capital attempt on day 77 fails with 38 to 40 hands. Patience runs out day 84.
- **Two crews, tutor, two disruptors:** forts fall days 60 and 61, the capital day 73, and the military win comes day 74. The capital roll was 44 to 82 percent. The run charged 300 glass for the two disruptors, against the 109 to 154 the player holds. By the code one disruptor arms both crews (section 2), so 150 may be enough; that was not run.
- **Three crews, tutor, nobody harvesting:** forts fall days 63 and 64. The capital fails on days 77 and 78. Lost day 84.
- **Without the tutor:** at most one fort. Two crews at the cap of 70 take Ninefathom (days 54 to 72); the 54 to 58 survivors have 0 percent against Rakehold.
- **Normal, two crews, tutor, cutlasses:** Ninefathom day 54, Rakehold day 67 on 3 of 4 seeds (on the fourth the assault lost at 87 percent), lost day 68.

## 2. The military win is out of reach

**How a fort assault is decided.** The garrison fights as strength divided by 4, at skill 70, with cutlasses and a defender bonus of 1.3 (`endgameOps.ts:57`, `src/game-engine/combat/resolve.ts:47-50`). Fort strengths are 160, 220, 280 and 400 (`src/data/forts.ts:9-12`). That gives defence power 36.4, 50.1, 63.7 and 91. The attacker gets a swing of plus or minus 10 percent (`resolve.ts:53`, `:103`). A beaten side loses 70 percent of its hands (`resolve.ts:52`, `:118`). Crews never regrow, so a lost fort is lost for good.

**Smallest single crew that takes each fort** (worst, average, best roll):

| Fort | skill 70, cutlasses | skill 70, disruptor | skill 100, cutlasses | skill 100, disruptor |
|---|---|---|---|---|
| Ninefathom | 58 / 53 / 48 | 33 / 29 / 27 | 41 / 37 / 34 | 23 / 21 / 20 |
| Rakehold | 80 / 72 / 66 | 45 / 40 / 37 | 56 / 51 / 46 | 31 / 28 / 26 |
| Pale Cistern | 102 / 92 / 83 | 57 / 51 / 46 | 71 / 64 / 58 | 40 / 36 / 33 |
| Cinderhold (capital) | 145 / 131 / 119 | 81 / 73 / 66 | 102 / 92 / 83 | 57 / 51 / 46 |

- A crew is 40 hands at most (`src/data/troopGroups.ts:61`, `:71`). The capital needs at least 46 hands, with the best skill, the best weapon and the best roll. One crew can never do it.
- With a way to move crews, two crews of 40 plus the tutor plus disruptors can (the runs used two, charged 300 glass). By the code one disruptor may be enough (next bullet). 150 glass is at or above the 109 to 154 the player holds at act-3 entry, with the tithe due.
- Skill is a plain average over the crews present, not weighted by size (`endgameOps.ts:19-21`). The weapon tier is the best kit among all crews present (`endgameOps.ts:54`, `src/game-engine/combat/resolve.ts:55-59`), so one disruptor (150 glass, `src/game-engine/market/market.ts`) arms every crew present. This was read, not measured.
- Training: +2 a day up to 70, +4 a day up to 100 with Rook (`resolve.ts:13-17`; flag read at `src/game-engine/economy/upkeepRun.ts:51`). Rook is at Port Lumen (`src/data/characters.ts:62-66`); three replies set the flag (`src/data/dialogue/act2.ts:24`, `:48`, `:59`). The agents never pick them.
- The capital's strength constant, `CAPITAL_STRENGTH`, is never used (`src/game-engine/acts/endgame.ts:18`). The data file writes 400 itself (`src/data/forts.ts:12`).

## 3. The Sea ending is reachable only if the tithe stops compounding

Runs from the made-up act-4 start (day 110, six crews of 40, patience 3, normal):

- **Real tithe:** lost on patience on day 132, 22 days in. The first act-4 demand is 3,893 against 585 glass in hand.
- **Tithe held at 100** (a probe, not a proposal), every wreck visited daily, four planting crews: Sea ending on day 166 (+56 days).
- **The same, with springs switched on:** day 138 (+28).
- **Three regions already at 60 water on entry, real tithe:** day 111 (+1).

**Water**
- The region check is wired correctly: region ids equal place ids (`upkeepRun.ts:22`).
- Each region needs its own crew of at least 20 and its own bulb cache (`upkeepRun.ts:29`, `src/game-engine/theReturn/theReturn.ts:51`).
- A crew of 40 adds about 1.075 water a day: 30 to 60 takes 28 days, 0 to 60 takes 56.
- Springs are always 0 (`src/game-engine/GameState.ts:94`), so the doubling at `theReturn.ts:61` never applies. The `windtrap` item exists (`src/game-engine/troops/types.ts:11`) but is not sold, and its build-time rule (`theReturn.ts:68`) is never called.
- Crew ecology skill never rises. Nothing writes it, and the `taught.ecology` flag only unlocks dialogue.

**Pre-greening skips act 4.** Water at 30 or more never drains (`theReturn.ts:56`), and growth carries across acts. A player who greens three regions in acts 2 and 3 wins at the first act-4 day boundary (`transitions.ts:70`).

**Loyalty**
- Raising a wreck from 60 to 65 up to 80 takes 2 to 3 gifts and 40 to 60 glass (`src/game-engine/wreck/loyalty.ts:11-13`).
- Keeping it there needs a visit within 10 days (`loyalty.ts:14`). With no visits the average fell from 85 to below 80 within 14 days, and every clan was gone at +65 (the game was lost).
- Not measured: whether one player can visit five or six wrecks inside 10 days. The daily visits in the probe were a shortcut.
- The +20 loyalty floor for green regions (`theReturn.ts:78`) is never called, and 20 is too low to help reach 80.

**Greening costs no income.** The rule that stops glass growing in green regions (`theReturn.ts:94`) is never called, so the trade-off the design describes never bites.

## 4. Raids grind the weakest crew

- Raids come every 4 days in acts 3 and 4 and grow by 8 power for each day of the act (`resolve.ts:131-151`). Power is halved into attacker size at skill 60 with cutlasses (`src/game-engine/economy/raidRun.ts:50-71`).
- Every raid falls on the least-defended pledged wreck, the first on a tie (`src/game-engine/economy/raidTarget.ts:22-27`). That is the crew nobody drills.
- Act 3, easy: the harvest crew went 40, 12, 4, 2, 1 between days 62 and 74. Income fell, which fed the tithe failure. Act 4: the first raid cut the first planting crew (skill 20) from 40 to 12; later raids took it to 1, and that region drained. In effect raids cost one crew per act, so a player needs a fourth planting crew.
- How long a crew holds: a 40-crew at skill 70 with cutlasses (defence 36.4) is beaten from about day 8 of act 3 on normal and day 14 on easy. At skill 100 with a disruptor it lasts until about day 32 on normal and day 48 on easy.
- A crew of 1 never dies: its losses are the floor of 0.7, which is 0 (`resolve.ts:118`), and a crew is removed only at 0 (`casualty.ts:83`). It takes every later raid for free.
- A lost raid costs nothing: the code rewrites the pledge to itself (`raidRun.ts:95`). A wreck whose crew has marched away takes raids at no cost. No raid was ever repelled in the act-4 runs.

## 5. The tithe is the main barrier

- Demand by due day, normal: day 76: 342; day 92: 769; day 108: 1,730; day 124: 3,892. Easy is 0.75 of that (`src/game-engine/difficulty.ts:13`): 171 (day 60), 171 (68), 256 (76), 385 (84), 577 (92). Arrears add on top.
- The growth is `LATER_CYCLE_GROWTH = 1.5` (`src/game-engine/tithe/tithe.ts:59`). It follows the cycle number, not the act (`tithe.ts:118-123`), so a cut that applies only in act 2 never reaches acts 3 and 4.
- The act multiplier applied when an act starts (`src/game-engine/economy/actRun.ts:104`) lasts one cycle. The next settlement recomputes the amount from the table (`tithe.ts:180`).
- **Income.** Two figures from two set-ups; they do not agree and the cause is not settled. Act 4: three harvester crews on fresh fields earn 64 to 73 glass a day, an upper bound of about 520 per 8-day cycle; late-run income in the probe is unreliable because exhausted fields were never retargeted. Act 3: one crew of 40 harvesting earns about 8.5 glass a day.
- Easy (tithe 0.75, glass 1.5) only moves the break-even point. On easy, every act-3 run loses on patience by day 92 even with no war spending, and normal by day 76.
- **Probe, not a decision:** with growth at 1.25, easy with no war lasts to days 124 to 140 (1.5: day 92); normal still ends days 76 to 84. With two crews and Rook, easy ends days 92 to 108 instead of day 84. About 1.15 is the break-even the act-4 report derived for 56 days of greening, 1.2 for 28; 1.1 is the safer value because late income falls.

## 6. Dead ends and small defects

- **Act 3 has no exit** (section 1).
- **The Emperor's final demand is never wired.** The defiance countdown and demand rules (`Act4State`, `makeChoice`, `impossibleDemand`, `src/game-engine/acts/endgame.ts:76-118`) have no callers. `actRun.ts:39` and `:42` hard-code "palace held" and "countdown not expired", so losing the palace (`loss_palace`) can never happen.
- **The fort panel calls a hopeless force "ready".** It checks only 20 hands and skill 60 (`FortPanel.tsx:38`). A lone crew at the cap lost 28 of 40 on every seed.
- **A crew of 1 never dies** (section 4).
- **A lost raid does nothing to the pledge** (`raidRun.ts:95`).
- **`CAPITAL_STRENGTH` is unused** and the data file writes 400 (`endgame.ts:18`, `forts.ts:12`).
- **`palaceHeld` is hard-coded true** (`actRun.ts:39`).
- **The test harness cannot assault.** `AgentAction` has no assault kind (`src/game-engine/sim/agents/types.ts:21-28`, `harness.ts:149-156`). `actTwoAgent` hands act 3 to the pathfinder (`actTwoPolicy.ts:153`), which never re-tasks crews that drill or plant and let all three pledges decay (`loyalty.ts:150-166`).

## 7. Smallest fixes, as the reports found them

These are probes. The numbers are not decisions.

1. **Open act 3:** let a crew be sent to a place and stand there. The reports' shortest wire counted crews whose order target is the fort (the same pattern as `upkeepRun.ts:22`), but real travel time would be a new mechanic; the slices in 01-slice-plan.md build the march order with travel time. Mark the fort places known at act-3 entry in `runActCheck` (`actRun.ts:95-106`).
2. **The tithe:** one constant, `LATER_CYCLE_GROWTH` (see section 5).
3. **Balance:** the fort divisor at `endgameOps.ts:57` (4 to 6 was tried by one report) or the untutored skill cap at `resolve.ts:16`.
4. **Faster greening:** sell a windtrap and count it as a spring in `upkeepRun.ts:29-33`, which halves greening time; or raise `GROWTH_PER_TEAM_DAY` (`theReturn.ts:10`).
5. **Small defects:** the six in section 6.

## 8. Questions only the owner can answer

- ❓ How do forts 2 to 4 become known?
- ❓ Does a crew sent to a fort leave its home wreck undefended?
- ❓ What does a lost raid cost?
- ❓ How should the tithe grow after act 2?
- ❓ Does the military win stay?
- ❓ Is an ecology win on the first day of act 4 acceptable?

## 9. Not measured

- Whether one player can visit five or six wrecks inside 10 days.
- Whether one disruptor arms every crew present (read in code only).
- The cause of the gap between the two income figures.
- Fort discovery by prospecting (a reading of the code, section 1.2).
- Hard difficulty.
