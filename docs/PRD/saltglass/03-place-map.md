# Saltglass — place map (S43)

Status: APPROVED (2026-12-03: Babak delegated the choice, "just do it").

This table renames the 19 places. It changes **names only**: every place stays reachable exactly as
it is today (same act, same story gate, same travel rules). So the first clan you meet is still the
one Harrow leads, now called *The Tern's Keel*, and the other wrecks open when they open today.

- ✳️ = a name invented in the bible's style (the bible has 8 wreck names for 11 clan homes).
- ⚠️ = differs from the bible: the bible makes Isra a pilot of *The Tern's Keel*, but today's data puts
  her (as Chani) at Sietch Tabr with Old Wenna. Keeping her at *Saint Ebba* changes no code; moving her
  to *The Tern's Keel* is a later content slice.
- *Gull Cave* stays a pan-town name for later; *Cave of Birds* becomes *The Widow's Lantern*.

| Id | Old name | Kind | New name | Notes |
|---|---|---|---|---|
| `red_wall_sietch` | Red Wall Sietch | sietch | The Tern's Keel | Harrow's clan, the first clan you meet (as today) |
| `sietch_tabr` | Sietch Tabr | sietch | Saint Ebba | Old Wenna and the logbooks; Isra lives here with her grandmother ⚠️ |
| `hagg` | Hagg | sietch | The Morrow | Nima's trading clan, friendly to House Orrin |
| `habbanya_ridge` | Habbanya Ridge | sietch | Old Ballast | Ober's suspicious clan |
| `sihaya_ridge` | Sihaya Ridge | sietch | Grey Heron |  |
| `red_chasm` | Red Chasm | sietch | Long Patience |  |
| `wind_pass` | Wind Pass | sietch | Sixth Bell |  |
| `cave_of_birds` | Cave of Birds | sietch | The Widow's Lantern | the ghost-skiff legend |
| `great_flat` | The Great Flat | sietch | Stillwater | invented ✳️ |
| `funeral_plain` | Funeral Plain | sietch | Hollow Mast | invented ✳️ |
| `bight_of_cliff` | Bight of the Cliff | sietch | The Cormorant | invented ✳️ |
| `arrakeen` | Arrakeen | palace | Port Lumen | your house seat |
| `carthag` | Carthag | fort | Cinderhold | House Malvane's town |
| `tsimpo` | Tsimpo | smuggler den | Ninefathom | Drift Runners' den and market |
| `cielago_depression` | Cielago Depression | field camp | Rakehold | salt-rake camp |
| `imperial_basin` | Imperial Basin | station | Pale Cistern | Company station |
| `gara_kulon` | Gara Kulon | station | Cutter's Rest | Runner station |
| `plaster_basin` | Plaster Basin | station | Brine Well | Runner station |
| `old_gap` | Old Gap | station | Lowmark | Malvane station |

## Regions

The data has one region per place (19), named after the place, so each region takes its place's new
name. The bible's seven regions (Upper Shelf, Reef Ridge, Coral Waste, Whale Road, the Narrows, the
Deeps, the Far Banks) become map areas that group these places later; they are not used in this slice.
