#!/bin/sh
# Reads staged paths on stdin and prints the Playwright specs they need, one
# per line. Docs, engine, data, shop and unit-test changes need none: the unit
# tests cover them. The full suite runs with `npm run land` before a merge.
set -eu

SMOKE="e2e/title.spec.ts e2e/game.spec.ts e2e/opening.spec.ts e2e/map2d.spec.ts e2e/map2dLoop.spec.ts e2e/loadClean.spec.ts"
# The map2d specs, plus every spec that imports from the map or the scene.
MAP2D_SPECS="e2e/map2d*.spec.ts $(grep -l -e src/ui/map2d -e src/ui/scene2d e2e/*.spec.ts || true)"
OPENING_SPECS="e2e/opening*.spec.ts"

specs=""
add() { specs="${specs} $*"; }

while IFS= read -r path; do
  [ -z "$path" ] && continue
  case "$path" in
    *.md|docs/*|src/game-engine/*|src/data/*|vehicle-shop/*|*.test.ts) ;;
    src/ui/map2d/*|src/ui/scene2d/*) add $MAP2D_SPECS ;;
    src/ui/opening/*) add $OPENING_SPECS ;;
    e2e/*.spec.ts) [ -f "$path" ] && add "$path" ;;
    *) add $SMOKE ;;
  esac
done

printf '%s\n' $specs | sed '/^$/d' | LC_ALL=C sort -u
