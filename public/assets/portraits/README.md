# Character portraits — drop-in slot

The dialogue panel shows a small portrait next to whoever is speaking. By
default it shows the speaker's hand-drawn 32×32 face from `src/data/faces` at 2×, or,
for a speaker with no drawn face yet, a coloured frame with their initials. Drop a real
image in here and the game will use it instead, automatically — no code change needed.

## Where to put a file

```
public/assets/portraits/<characterId>.png
```

`<characterId>` is the internal id from `src/data/characters.ts`, **not**
the character's display name. See the table below.

## Framing spec

- **Format:** PNG.
- **Shape:** square, shown at 64×64 in the dialogue panel. The panel draws it
  pixelated (crisp, no smoothing), so pixel art at 64×64 or a whole multiple
  of it (128×128) reads best; a large painted image will look jagged.
- **Framing:** face-centered, head and shoulders, filling most of the
  frame — the image is cropped to a square with `object-fit: cover`, so
  anything near the edges may be trimmed.
- **Background:** anything; a plain or softly blurred background reads
  best at the small size the panel actually shows.

## What happens if a file is missing or fails to load

Nothing breaks. The game asks only for the files it found here when it was
built, so rebuild (or restart the dev server) after adding one. A speaker
with no file, or a file that fails to load, gets their hand-drawn face, or the
initials frame when none is drawn yet, automatically. Add files whenever you have them, in any order, one at a time.

## Character id → display name

Only characters who actually speak in dialogue need an entry. The full
roster, from `src/data/characters.ts`:

| characterId | Display name | Where |
|-------------|--------------|-------|
| `aurel` | Lord Aurel Orrin | Port Lumen |
| `brannock` | Castellan Brannock | Port Lumen |
| `venn` | Auditor Sable Venn | Port Lumen |
| `harrow` | Harrow | The Tern's Keel |
| `isra` | Isra | Saint Ebba |
| `wenna` | Old Wenna | Saint Ebba |
| `joss` | Joss | The Morrow |
| `rook` | Tamsin Rook | Port Lumen |
| `marr` | Surveyor Elio Marr | The Morrow |
| `odile` | Odile Orrin | Port Lumen |
| `gorse` | Gorse Malvane | Cinderhold |
| `hesper` | Lady Hesper Malvane | Cinderhold |
| `varga` | Pell Varga | Ninefathom |
| `nima` | Nima | Rakehold |
| `ober` | Ober | Rakehold |
| `dunmore` | Overseer Dunmore | Pale Cistern |
| `dessin` | Factor Dessin | Pale Cistern |
| `zurrah` | Zurrah | Ninefathom |
| `brask` | Sergeant Brask | Cinderhold |
| `sorrel` | Kit Sorrel | Sixth Bell |

Example: to give Lord Aurel Orrin a portrait, add
`public/assets/portraits/aurel.png`.

## Generic speakers

The seven generic conversations speak through a kind of person, not a
named character ("Village Elder", "Clan Elder", and so on). Their file
name is the speaker label in lower case with hyphens: `village-elder`,
`clan-elder`, `orrin-envoy`, `malvane-overseer`, `company-agent`,
`runner-chief`. One file serves every place that speaker appears.
