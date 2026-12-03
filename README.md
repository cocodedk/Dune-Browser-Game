# Saltglass

![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)

Saltglass is a free strategy and adventure game you play in your browser. Nothing to install.

Three hundred years ago the Inner Sea dried up. Its bed is now a wide plain of salt and stranded
ships. Storms that cross the salt leave behind saltglass, a crystal that burns bright and clean.
You play Ren Orrin, the youngest heir of a small trading house. The Lumen Charter Company gives
your house the right to harvest saltglass at Port Lumen, and demands a tithe (a regular payment)
in return. Miss it, and the rival House Malvane takes the right back.

## Play

[**Play Saltglass**](https://dune.cocode.dk/app/) in your browser. The game's website is at
[dune.cocode.dk](https://dune.cocode.dk/), in English and
[Persian (فارسی)](https://dune.cocode.dk/fa/).

The game is still being built. Some pictures are placeholders until the final pixel art is drawn.

## What you do

- **Travel** across a top-down map of the old sea floor and visit the wreck clans, the people who
  live in the stranded ships.
- **Talk** to the people you meet and choose your replies.
- **Earn trust** with the clans through your choices and gifts.
- **Send crews** to cut saltglass from the fields that storms leave behind.
- **Trade** at the market.
- **Pay the Company tithe** each time it falls due, or face the cost of not paying.
- **Watch the storms** as they cross the map.

## Run your own copy

Download the latest release:
[**Dune-Browser-Game.zip**](https://github.com/cocodedk/Dune-Browser-Game/releases/latest/download/Dune-Browser-Game.zip)

Or run it with Docker:

```bash
docker pull ghcr.io/cocodedk/dune-browser-game:latest
docker run -p 8080:80 ghcr.io/cocodedk/dune-browser-game:latest
```

Then open http://localhost:8080. The repository and web address keep their old names for now.

## Build from source

**You need:** Node.js 20 or newer, and npm.

```bash
git clone https://github.com/cocodedk/Dune-Browser-Game.git
cd Dune-Browser-Game
npm install
./scripts/install-hooks.sh   # install the pre-commit hook (runs the checks below)
npm run dev                  # development server → http://localhost:5173
```

**Play a production build locally** (what release testing uses):

```bash
npm run build                # production build → dist/, with bundle size limits
npm run preview              # serves dist/ → http://localhost:4173
```

**The full check** (the pre-commit hook runs the parts the staged files need, plus a
200-lines-per-file check, before it accepts a commit):

```bash
npm run lint
npx tsc --noEmit
npm run shop:check           # type-checks the asset workshops
npm run build
npm run test:unit            # Vitest, no browser, no DOM
npm test                     # Playwright end-to-end against a fresh preview build
```

**Balance simulation** (headless campaigns through the real game rules, over a fixed set of
100 seeds):

```bash
npm run sweep                # writes docs/PRD/game-completion/baseline/wp04-sweep/sweep-report.md
```

## Debug and test tools

- `?debug=1` attaches a read-only debug handle to `window` (see
  `src/runtime/debug/DebugHandle.ts`): inspection (`inspect`, `hashState`, `parityHash`,
  `player`) plus labelled test helpers (`setTime`, `teleport`, `replay`). Without the query
  parameter, production builds never attach it.
- `?seed=N` starts a new campaign from a fixed random seed. Without it, the normal seed is used.

## Custom portraits

Put square images at `public/assets/portraits/<characterId>.png` (512×512 suggested) and the
conversation panel shows them instead of the drawn placeholder. The build lists the files it
finds, so rebuild (or restart the dev server) after adding one.
`public/assets/portraits/README.md` lists every character id.

## Architecture

The game is all 2D: React panels and a 2D canvas map. No 3D runs in the game.

```
src/
├── game-engine/    # Simulation: pure rules, commands, seeded random numbers, saves
│   └── sim/        # Headless campaign runner, strategy agents, seed sweep
├── scene/          # Scene modes, atmosphere, place definitions (no drawing)
├── audio/          # Sound
├── ui/             # React panels and the 2D canvas map; EventBus links the map and React
├── runtime/        # Command wiring, game driver, debug handle
└── data/           # Written content: places, conversations, glass fields, characters
vehicle-shop/ character-shop/ landscape-shop/   # Asset workshops, outside the game bundle
website/            # Static website (GitHub Pages)
```

| Layer      | Technology          |
|------------|---------------------|
| UI         | React 18            |
| Drawing    | 2D canvas           |
| Language   | TypeScript 5        |
| Bundler    | Vite 6              |
| Tests      | Vitest + Playwright |
| Container  | nginx (Docker)      |

## Project status and docs

- `CODEX.md`: the repository guide: rules, size limits, enforced checks.
- `docs/PRD/saltglass/02-stage-index.md`: the live status board for Saltglass.
- `docs/PRD/saltglass/00-world-bible.md`: the world, its people and its story.

## Author

**Babak Bandpey** — [cocode.dk](https://cocode.dk) | [LinkedIn](https://linkedin.com/in/babakbandpey) | [GitHub](https://github.com/cocodedk)

## License

Apache-2.0 | © 2026 [Cocode](https://cocode.dk) | Created by [Babak Bandpey](https://linkedin.com/in/babakbandpey)
