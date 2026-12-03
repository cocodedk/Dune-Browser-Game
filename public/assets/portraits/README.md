# Character portraits — drop-in slot

The dialogue panel shows a small portrait next to whoever is speaking. By
default it draws a coloured frame with the speaker's initials. Drop a real image in here
and the game will use it instead, automatically — no code change needed.

## Where to put a file

```
public/assets/portraits/<characterId>.png
```

`<characterId>` is the internal id from `src/data/characters.ts`, **not**
the character's display name. See the table below.

## Framing spec

- **Format:** PNG.
- **Shape:** square. **512×512** is the suggested size (any square works;
  the game renders it at 64×64 in the dialogue panel, scaled down).
- **Framing:** face-centered, head and shoulders, filling most of the
  frame — the image is cropped to a square with `object-fit: cover`, so
  anything near the edges may be trimmed.
- **Background:** anything; a plain or softly blurred background reads
  best at the small size the panel actually shows.

## What happens if a file is missing or fails to load

Nothing breaks. The game tries the image first; if it 404s (which is the
normal case — this folder ships empty), it falls back to the existing
procedural portrait automatically. Add files whenever you have them, in
any order, one at a time.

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

A speaker who is a kind of person rather than a named character, with
nobody from the roster behind them, uses the label in lower case with
hyphens: `village-elder`, `clan-elder`, `orrin-envoy`,
`malvane-overseer`, `company-agent`, `runner-chief`.

## Not covered by this slot

The seven generic faction conversations (harkonnen stronghold, fremen
sietch, and so on) draw an archetype box, not a named character's
portrait — they represent "whoever is currently in charge here," which
has no fixed face. This slot is for the named cast only.
