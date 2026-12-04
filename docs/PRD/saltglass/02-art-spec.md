# Saltglass — art spec (S21)

Status: DRAFT for Babak or an artist to fill in. Nothing here is drawn yet.

**Who makes the art (decided by the advisor, 2026-12-03, Babak delegated):** placeholders ship. The
game keeps its procedural placeholders until Babak supplies or approves art. Only original art goes
into this repo: it is public, so no images from the web, no stock, no third-party packs.

This spec lists every picture the 2D game needs, its size, its frame count and its colours, and where
the file goes so the game picks it up. Every number is marked:

- **code**: read from the source today. Change the code first if you want a different value.
- **proposed**: this spec's choice. Babak or the artist may change it; then change it here too.

## What the loader reads today

- **Sprites (code):** `src/ui/sprites/atlas.ts` loads exactly two files, relative to the site base.
  The build checks for both (`vite.config.ts`); without them the page requests neither, so
  rebuild after dropping them in:
  - `public/assets/sprites/atlas.png`: one image holding every frame.
  - `public/assets/sprites/atlas.json`: the frame map, in this shape:

    ```json
    { "frames": { "wreck": [ { "x": 0, "y": 0, "w": 14, "h": 14 } ], "player": [ ... ] } }
    ```

    Each key is a sprite id; its list holds the frames in animation order, each a rectangle in
    atlas pixels. An id missing from the map, or a frame with zero size, keeps its placeholder.
- **Portraits (code):** `DialoguePortrait` shows `public/assets/portraits/<characterId>.png` when
  the build found that file (S128: rebuild after adding one), else the speaker's hand-drawn 32×32
  face from `src/data/faces` at exactly 2× (SF1), else the initials box (see that folder's README).
- **Nothing else is loaded.** Later slices name separate files (`dragonfly.png/json` in S22,
  `map.png/json` in S23, `camps.png/json` in S24, `parallax/` in S25). The loader does not read
  them. Until a code slice teaches it more sheets, pack every frame into `atlas.png` and list it in
  `atlas.json`.
- **Budget (code):** `scripts/check-bundle-size.mjs` caps everything under `public/assets/sprites/`
  (all subfolders) at `SPRITES_MAX_BYTES` = 1,000,000 bytes. `public/assets/portraits/` has no
  budget.

## Palette

The authority is `palette` in `src/ui/theme.ts` (code). Art uses these colours:

| Token | Hex | Use |
|---|---|---|
| `saltWhite` | `#EDE6D6` | bleached salt ground, pan-town walls |
| `rustRed` | `#9A3F28` | old hulls, wrecks |
| `tealDusk` | `#1F4E55` | dusk skies, the city, storms |
| `amberGlass` | `#E8A53A` | saltglass light, glows, the player; accents only |
| `ink` | `#0d0906` | outlines (1 px), deepest shadow |
| `panel` | `#150f09` | dark fill behind panels |
| `line` | `#3d2b10` | dark warm shade |
| `textFaint` | `#7d6c4d` | undiscovered places, dust |

- **Proposed:** each of the four bible colours may have up to two darker and two lighter steps;
  no more than 32 colours in the whole atlas. No pure grey: shadows lean warm (towards `ink`).
- `src/ui/map2d/drawMap.ts` keeps its own slightly different hexes for the procedural map
  (`#ece6d8`, `#9c4a2c`, `#1f4d55`, `#d99a3e`). Art follows `theme.ts`.

## Map and scene sprites

The sprite ids are the closed list `SPRITE_IDS` in `src/ui/sprites/spriteIds.ts` (code).
`drawSprite` draws a frame into a square of side 2 × radius, so the frame size below equals the
size on screen and draws at 1:1.

| Sprite id | What it is | Drawn at (code) | Frame size | Frames |
|---|---|---|---|---|
| `wreck` | a clan home: an old hull, keel up, half sunk in salt | map marker, radius 7 | 14×14 | 1 |
| `pantown` | a pan town or station: a few square huts | map marker, radius 7 | 14×14 | 1 |
| `city` | Port Lumen or Cinderhold: towers on one base line | map marker, radius 7 | 14×14 | 1 |
| `unknown` | a place not yet found: a plain dot, gives nothing away | map marker, radius 7 | 14×14 | 1 |
| `player` | the player on the map | radius 4 | 8×8 | 1 |
| `hotspot` | a spot in a place scene the player can click | radius 28 | 56×56 | 1 |
| `skiff` | a sand skiff seen from above | not drawn yet | 16×16 proposed | 1 |
| `storm` | a salt storm | not drawn yet | 32×32 proposed | 1 |
| `portraitFrame` | the square frame round a speaker's portrait | not drawn yet | 64×64 proposed | 1 |

- **Frames:** 1 for every id, because `drawSprite` shows frame 0 only (code). Extra frames are
  ignored until animation is wired.
- **Kind to sprite (code, provisional):** clan homes draw `wreck`; the palace and the fort draw
  `city`; stations, the smugglers' den and field camps draw `pantown` (`SPRITE_FOR_KIND`).
- **Dragonfly (S22):** 8 headings × a wing-frame count S22 names, baked from the ornithopter model.
  Not a sprite id yet; listed here so the atlas leaves room for it.

## Map backdrop (proposed)

- **Id:** `mapBackdrop` (proposed; not a sprite id yet).
- **Size:** 400×250, a quarter of the map's 1600×1000 backdrop (code: `BACKDROP_WIDTH`,
  `BACKDROP_HEIGHT` in `drawMap.ts`). 1 frame. The map stretches its backdrop to the live canvas,
  so the on-screen scale depends on the window.
- **Content:** the dead sea floor from above: salt flats, dune bands, old channels. No place
  markers or names (the game draws those).

## Portraits (the 20 cast)

- **File:** `public/assets/portraits/<characterId>.png`, where `<characterId>` is the `id` in
  `src/data/characters.ts` at the time you add the file (code). S51 renames the ids; after it
  lands, use the new ids and its updated README table.
- **Shown at:** 64×64, cropped to a square with `object-fit: cover` (code).
- **Size (proposed):** 128×128 pixel art, head and shoulders, face centred, plain dusk-teal or
  salt background. (The slot draws pixelated, so 128×128 shrinks to the 64×64 slot at an exact
  2:1; the portraits README asks for 64×64 or a whole multiple.)
- **Frames:** 1 (code: a still image).
- **Look:** each character's headgear, hair, beard, age, skin tone and rim colour are already set
  per id in `portraits.cast.ts` and `portraits.fremen.ts` (code: the procedural fallback, types in
  `src/data/portraits.ts`). Art follows those shapes, or those files change with it.

| Id today | Name | File |
|---|---|---|
| `aurel` | Lord Aurel Orrin | `public/assets/portraits/aurel.png` |
| `brannock` | Castellan Brannock | `public/assets/portraits/brannock.png` |
| `venn` | Auditor Sable Venn | `public/assets/portraits/venn.png` |
| `harrow` | Harrow | `public/assets/portraits/harrow.png` |
| `isra` | Isra | `public/assets/portraits/isra.png` |
| `wenna` | Old Wenna | `public/assets/portraits/wenna.png` |
| `joss` | Joss | `public/assets/portraits/joss.png` |
| `rook` | Tamsin Rook | `public/assets/portraits/rook.png` |
| `marr` | Surveyor Elio Marr | `public/assets/portraits/marr.png` |
| `odile` | Odile Orrin | `public/assets/portraits/odile.png` |
| `gorse` | Gorse Malvane | `public/assets/portraits/gorse.png` |
| `hesper` | Lady Hesper Malvane | `public/assets/portraits/hesper.png` |
| `varga` | Pell Varga | `public/assets/portraits/varga.png` |
| `nima` | Nima | `public/assets/portraits/nima.png` |
| `ober` | Ober | `public/assets/portraits/ober.png` |
| `dunmore` | Overseer Dunmore | `public/assets/portraits/dunmore.png` |
| `dessin` | Factor Dessin | `public/assets/portraits/dessin.png` |
| `zurrah` | Zurrah | `public/assets/portraits/zurrah.png` |
| `brask` | Sergeant Brask | `public/assets/portraits/brask.png` |
| `sorrel` | Kit Sorrel | `public/assets/portraits/sorrel.png` |

The seven faction archetype portraits (`src/data/portraitConfig.ts`) are out of scope here: they
stand for "whoever leads here" and have no fixed face.

## Camp backdrops (proposed)

Today the place scene paints one backdrop per **kind of place** (code: `dioramaFor(kind)` in
`src/scene/location/locationDefs.ts`), and conversations show that scene dimmed behind the panel.
So the spec asks for one backdrop per kind.

| Id (proposed) | Kind | Content |
|---|---|---|
| `camp_sietch` | clan home (wreck) | inside a stranded hull: ribs, sailcloth, lamp light |
| `camp_palace` | Port Lumen | the house seat: stone hall, amber lamps |
| `camp_fort` | Cinderhold | Malvane's town: walls, glass kilns |
| `camp_station` | Company or Runner station | a pump house and a weather mast |
| `camp_smuggler_den` | Ninefathom | a covered market under hulls |
| `camp_field_camp` | Rakehold | salt rakes, tents, open flats |

- **Size:** 480×270 (16:9). 1 frame each. The scene canvas takes the window's size, so the
  backdrop is stretched to it.
- Leave the lower third quiet: the dialogue panel and hotspots sit there.

## Parallax layers (proposed)

Each layer is 960×270: twice the width of the view, so it can wrap while it drifts. Layers are
listed back to front; 1 frame each.

- **Opening (S94):** `parallax_sky` (teal dusk, amber sun low), `parallax_dunes` (far dune line),
  `parallax_saltflat` (white flats with cracks), `parallax_wrecks` (a few lonely hulls).
- **Endings (S98):** the four endings reuse `parallax_sky` and `parallax_dunes` and add one
  foreground each:
  - `ending_glass`: the sea floor stays white; a ruined ship, half buried (the Ozymandias image).
  - `ending_glass_isra`: as above, with the strip of sailcloth framed in a window of Port Lumen.
  - `ending_sea`: the first thin sheet of real water over the Deeps.
  - `ending_sea_isra`: the same water, with two figures taking the skiff out on it.
- **Losses:** the game also has three losing endings (code: `loss_patience`, `loss_palace`,
  `loss_abandoned` in `EndingId`). They reuse the opening layers with no new art; S91 and S98
  may add a foreground each later.

## ASCII font

- **Use:** ship logbooks (S95), the Company terminal ledger (S96), ASCII storms (S40).
- **Placeholder (proposed):** the system monospace stack, `ui-monospace, Menlo, Consolas,
  monospace`. Nothing is downloaded.
- **A supplied font must:** be self-hosted in this repo (no Google Fonts or CDN), carry a licence
  that allows a public repo (for example SIL OFL), and cover the 95 printable ASCII characters
  (space to `~`).

## Budget check (proposed sizes)

Rough PNG sizes for pixel art in a 32-colour palette:

| Group | Count | Pixels each | Estimate |
|---|---|---|---|
| map and scene sprites | 9 | up to 64×64 | 20 KB |
| Dragonfly frames (S22) | about 32 | 32×32 | 60 KB |
| map backdrop | 1 | 400×250 | 60 KB |
| camp backdrops | 6 | 480×270 | 180 KB |
| parallax layers | 8 | 960×270 | 480 KB |
| **Total under `public/assets/sprites/`** | | | **about 800 KB of 1,000 KB** |

Portraits (20 × 128×128, about 300 KB) sit outside the sprite budget.

## Open items for code slices (not solved here)

- The loader reads one atlas only; S22–S25 name separate files it does not read. Settle this
  before S23: either a code slice loads more sheets, or S23–S25 deliver into `atlas.png`.
- `drawSprite` stretches every frame into a square, so non-square art (backdrops, parallax)
  distorts if drawn through it as is.
- Atlas art ignores the `colour` argument, so `wreck`, `pantown` and `city` lose their owner
  colour on the map once art exists.
- `SpriteId` is a closed list: `mapBackdrop`, `camp_*`, `parallax_*` and `ending_*` are
  proposals, not ids the game knows.
- Nothing turns off image smoothing, so pixel art scaled up will blur.
- The map and scene canvases take the window's size and stretch their backdrops to it, so
  backdrops and parallax layers distort on windows of another shape.
- `public/assets/portraits/` has no size budget.

## Archetype portraits (added after S92)

Generic conversations use one portrait per archetype, in the same slot and size as the cast:
`public/assets/portraits/<archetype-id>.png` for the six archetype ids in `src/data/portraits.ts`
(for example `village-elder`).
