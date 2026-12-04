# WP04 chunk W4d — published seed sweep report

## Evidence authority

- Commit: 5292630
- Seeds file: `docs/PRD/game-completion/baseline/wp04-sweep/seeds.txt` (100 published seeds)
- Configs: 14 (4 agents x 3 difficulties opening-scope, + recovery-normal, + pathfinder-normal)
- Scope: opening through two tribute cycles (day <=22); recovery config through its own day <=36 window; pathfinder config through day <=44, to see act 1 left.
- Regenerate: `node scripts/run-seed-sweep.mjs`
- Wall clock: 106.8s
- Sampling caveat: min/max stock is sampled once per agent decision-point (every loop iteration of agents/harness.ts's runAgentCampaign), NOT once per calendar day — a multi-day forceAdvance can cross a lower or higher value than either sampled endpoint. Every other number here is exact, read from production state, not estimated.
- Raw traces are regenerable (not committed); this report and seeds.txt are the committed evidence.

## Balance invariant checklist

### Invariant 1: Q1 reserve and investment both viable on Normal

**Status:** HOLDS

reserve cycle-1 full 100%, partial 0%, short 0% (of 100); capacity cycle-1 full 100%, partial 0%, short 0% (of 100). Viable == both agents reach 'full' on every seed: true (progress.md Round 14's own reading: reserve lands PARTIAL, capacity's un-bridged invest line lands SHORT).

### Invariant 2: Recovery from patience 1 survives two settlements

**Status:** HOLDS

100/100 seeds reached the window end (day 36) with no ending; cycle-1(day 28) band split full 0, partial 100, short 0, none 0; cycle-2(day 36) full 0, partial 100, short 0, none 0.

### Invariant 3: Act 1 can be left (most pathfinder runs reach act 2)

**Status:** HOLDS

100/100 pathfinder-normal runs left act 1 by day 44 (seeds: 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99, 100).

### Invariant 6: Difficulty changes margins, not rules (full-band rate monotonic Easy>=Normal>=Hard, cycles 1 and 2)

**Status:** HOLDS

reserve: full-rate-cycle-1 Easy 100% / Normal 100% / Hard 100%, full-rate-cycle-2 Easy 100% / Normal 100% / Hard 0% (monotonic); capacity: full-rate-cycle-1 Easy 100% / Normal 100% / Hard 100%, full-rate-cycle-2 Easy 100% / Normal 100% / Hard 0% (monotonic); reactive: full-rate-cycle-1 Easy 100% / Normal 100% / Hard 100%, full-rate-cycle-2 Easy 100% / Normal 100% / Hard 0% (monotonic); novice: full-rate-cycle-1 Easy 100% / Normal 100% / Hard 100%, full-rate-cycle-2 Easy 100% / Normal 100% / Hard 0% (monotonic)

### Invariant 7: Dominance (opening-scope proxy: share of seeds with both cycles full, Normal)

**Status:** DESCRIPTIVE

No campaign reaches an ending within this sweep's own day<=22 window, so 07's 80%/20% win-rate test does not apply here — reported descriptively instead: reserve: 100% (100/100); capacity: 100% (100/100); reactive: 100% (100/100); novice: 100% (100/100).

### Invariant 9: RNG decides nothing before a readable warning (opening-scope)

**Status:** HOLDS

Act 1 raidInterval is null (combat/resolve.ts) — no raid rng in this window. The sole rng consumers through day 22 are the daily storm draws (runner.determinism.test.ts's own proven claim: fixed draw count per day regardless of the roll's value). A storm buries only harvester crews on its path, shown on the map a day before it first moves; a burial costs a fifth of one crew and idles it, which decides no run. Hand crews, the opening's, are never buried. Scope: the opening configs only; pathfinder-normal plays on to day 44 with seeded prospecting and, once in act 2, raid draws, which this verdict does not audit.

### Invariant 10: Refusing an optional gift stays completable (reserve/novice vs capacity/reactive)

**Status:** HOLDS

reserve+novice total gifts across 200 Normal runs: 0 (must be 0 — 07's own agent table). Reached both cycle settlements: reserve+novice 200/200; capacity 100/100; reactive 100/100.


## Distributions and outliers, by cohort

### reserve-easy (100 seeds)

| cycle | full | partial | short | none |
|---|---|---|---|---|
| 1 | 100 | 0 | 0 | 0 |
| 2 | 100 | 0 | 0 | 0 |

Patience after cycle 1: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3]

Patience after cycle 2: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3]

Stock (decision-point sampled): min p10=20.0 p50=20.0 p90=20.0; max p50=301.0.

Mean per run: gifts=2.00, pledges=2.00, crews=2.00, fields-assigned=1.00, idle-decisions=23.00.

Endings: none (still in progress at window end)=100.

Both-cycles-full share: 100%.

Outliers: none (every seed matches the cohort mode outcome).

### reserve-normal (100 seeds)

| cycle | full | partial | short | none |
|---|---|---|---|---|
| 1 | 100 | 0 | 0 | 0 |
| 2 | 100 | 0 | 0 | 0 |

Patience after cycle 1: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3]

Patience after cycle 2: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3]

Stock (decision-point sampled): min p10=18.2 p50=18.2 p90=18.2; max p50=149.7.

Mean per run: gifts=0.00, pledges=1.00, crews=1.00, fields-assigned=1.00, idle-decisions=23.00.

Endings: none (still in progress at window end)=100.

Both-cycles-full share: 100%.

Outliers: none (every seed matches the cohort mode outcome).

### reserve-hard (100 seeds)

| cycle | full | partial | short | none |
|---|---|---|---|---|
| 1 | 100 | 0 | 0 | 0 |
| 2 | 0 | 0 | 100 | 0 |

Patience after cycle 1: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3]

Patience after cycle 2: [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2]

Stock (decision-point sampled): min p10=0.0 p50=0.0 p90=0.0; max p50=127.3.

Mean per run: gifts=0.00, pledges=1.00, crews=1.00, fields-assigned=1.00, idle-decisions=23.00.

Endings: none (still in progress at window end)=100.

Both-cycles-full share: 0%.

Outliers: none (every seed matches the cohort mode outcome).

### capacity-easy (100 seeds)

| cycle | full | partial | short | none |
|---|---|---|---|---|
| 1 | 100 | 0 | 0 | 0 |
| 2 | 100 | 0 | 0 | 0 |

Patience after cycle 1: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3]

Patience after cycle 2: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3]

Stock (decision-point sampled): min p10=20.0 p50=20.0 p90=20.0; max p50=396.7.

Mean per run: gifts=2.00, pledges=2.00, crews=2.00, fields-assigned=2.00, idle-decisions=23.00.

Endings: none (still in progress at window end)=100.

Both-cycles-full share: 100%.

Outliers: none (every seed matches the cohort mode outcome).

### capacity-normal (100 seeds)

| cycle | full | partial | short | none |
|---|---|---|---|---|
| 1 | 100 | 0 | 0 | 0 |
| 2 | 100 | 0 | 0 | 0 |

Patience after cycle 1: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3]

Patience after cycle 2: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3]

Stock (decision-point sampled): min p10=20.0 p50=20.0 p90=20.0; max p50=226.5.

Mean per run: gifts=2.00, pledges=2.00, crews=2.00, fields-assigned=2.00, idle-decisions=23.00.

Endings: none (still in progress at window end)=100.

Both-cycles-full share: 100%.

Outliers: none (every seed matches the cohort mode outcome).

### capacity-hard (100 seeds)

| cycle | full | partial | short | none |
|---|---|---|---|---|
| 1 | 100 | 0 | 0 | 0 |
| 2 | 0 | 100 | 0 | 0 |

Patience after cycle 1: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3]

Patience after cycle 2: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3]

Stock (decision-point sampled): min p10=0.0 p50=0.0 p90=0.0; max p50=154.6.

Mean per run: gifts=2.00, pledges=2.00, crews=2.00, fields-assigned=2.00, idle-decisions=23.00.

Endings: none (still in progress at window end)=100.

Both-cycles-full share: 0%.

Outliers: none (every seed matches the cohort mode outcome).

### reactive-easy (100 seeds)

| cycle | full | partial | short | none |
|---|---|---|---|---|
| 1 | 100 | 0 | 0 | 0 |
| 2 | 100 | 0 | 0 | 0 |

Patience after cycle 1: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3]

Patience after cycle 2: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3]

Stock (decision-point sampled): min p10=20.0 p50=20.0 p90=20.0; max p50=396.7.

Mean per run: gifts=2.00, pledges=2.00, crews=2.00, fields-assigned=2.00, idle-decisions=23.00.

Endings: none (still in progress at window end)=100.

Both-cycles-full share: 100%.

Outliers: none (every seed matches the cohort mode outcome).

### reactive-normal (100 seeds)

| cycle | full | partial | short | none |
|---|---|---|---|---|
| 1 | 100 | 0 | 0 | 0 |
| 2 | 100 | 0 | 0 | 0 |

Patience after cycle 1: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3]

Patience after cycle 2: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3]

Stock (decision-point sampled): min p10=20.0 p50=20.0 p90=20.0; max p50=226.5.

Mean per run: gifts=2.00, pledges=2.00, crews=2.00, fields-assigned=2.00, idle-decisions=23.00.

Endings: none (still in progress at window end)=100.

Both-cycles-full share: 100%.

Outliers: none (every seed matches the cohort mode outcome).

### reactive-hard (100 seeds)

| cycle | full | partial | short | none |
|---|---|---|---|---|
| 1 | 100 | 0 | 0 | 0 |
| 2 | 0 | 100 | 0 | 0 |

Patience after cycle 1: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3]

Patience after cycle 2: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3]

Stock (decision-point sampled): min p10=0.0 p50=0.0 p90=0.0; max p50=154.6.

Mean per run: gifts=2.00, pledges=2.00, crews=2.00, fields-assigned=2.00, idle-decisions=23.00.

Endings: none (still in progress at window end)=100.

Both-cycles-full share: 0%.

Outliers: none (every seed matches the cohort mode outcome).

### novice-easy (100 seeds)

| cycle | full | partial | short | none |
|---|---|---|---|---|
| 1 | 100 | 0 | 0 | 0 |
| 2 | 100 | 0 | 0 | 0 |

Patience after cycle 1: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3]

Patience after cycle 2: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3]

Stock (decision-point sampled): min p10=60.0 p50=60.0 p90=60.0; max p50=214.4.

Mean per run: gifts=0.00, pledges=1.00, crews=1.00, fields-assigned=1.00, idle-decisions=23.00.

Endings: none (still in progress at window end)=100.

Both-cycles-full share: 100%.

Outliers: none (every seed matches the cohort mode outcome).

### novice-normal (100 seeds)

| cycle | full | partial | short | none |
|---|---|---|---|---|
| 1 | 100 | 0 | 0 | 0 |
| 2 | 100 | 0 | 0 | 0 |

Patience after cycle 1: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3]

Patience after cycle 2: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3]

Stock (decision-point sampled): min p10=18.2 p50=18.2 p90=18.2; max p50=149.7.

Mean per run: gifts=0.00, pledges=1.00, crews=1.00, fields-assigned=1.00, idle-decisions=23.00.

Endings: none (still in progress at window end)=100.

Both-cycles-full share: 100%.

Outliers: none (every seed matches the cohort mode outcome).

### novice-hard (100 seeds)

| cycle | full | partial | short | none |
|---|---|---|---|---|
| 1 | 100 | 0 | 0 | 0 |
| 2 | 0 | 0 | 100 | 0 |

Patience after cycle 1: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3]

Patience after cycle 2: [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2]

Stock (decision-point sampled): min p10=0.0 p50=0.0 p90=0.0; max p50=127.3.

Mean per run: gifts=0.00, pledges=1.00, crews=1.00, fields-assigned=1.00, idle-decisions=23.00.

Endings: none (still in progress at window end)=100.

Both-cycles-full share: 0%.

Outliers: none (every seed matches the cohort mode outcome).

### recovery-normal (100 seeds)

| cycle | full | partial | short | none |
|---|---|---|---|---|
| 1 | 0 | 100 | 0 | 0 |
| 2 | 0 | 100 | 0 | 0 |

Patience after cycle 1: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]

Patience after cycle 2: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]

Stock (decision-point sampled): min p10=28.9 p50=28.9 p90=28.9; max p50=92.6.

Mean per run: gifts=3.00, pledges=1.00, crews=1.00, fields-assigned=1.00, idle-decisions=17.00.

Endings: none (still in progress at window end)=100.

Both-cycles-full share: 0%.

Outliers: none (every seed matches the cohort mode outcome).

### pathfinder-normal (100 seeds)

| cycle | full | partial | short | none |
|---|---|---|---|---|
| 1 | 100 | 0 | 0 | 0 |
| 2 | 100 | 0 | 0 | 0 |

Patience after cycle 1: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3]

Patience after cycle 2: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3]

Stock (decision-point sampled): min p10=0.0 p50=5.9 p90=9.9; max p50=226.5.

Mean per run: gifts=6.19, pledges=3.00, crews=3.00, fields-assigned=1.62, idle-decisions=45.00.

Endings: none (still in progress at window end)=100.

Both-cycles-full share: 100%.

Outliers: none (every seed matches the cohort mode outcome).

## Determinism spot-audit

Re-ran 5 of the published seeds twice, independently, and compared final hashState() and parityHash byte-for-byte.

| config | seed | hash match | parityHash match |
|---|---|---|---|
| reserve-easy | 1 | true | true |
| reserve-normal | 18 | true | true |
| reserve-hard | 35 | true | true |
| capacity-easy | 52 | true | true |
| capacity-normal | 69 | true | true |

Result: all 5 audited runs were byte-identical on re-run.

## Save/reload parity spot-check

140 of 1400 runs (~1 in 10) saved mid-run, reloaded, and continued — final parityHash compared against a straight run of the identical config+seed with no reload.

Result: all 140 spot-checked runs matched.
