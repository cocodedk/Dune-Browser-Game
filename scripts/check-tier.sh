#!/bin/sh
# Reads staged paths on stdin and prints the checks they need, one per line.
# Docs need nothing beyond the length check; engine, data and unit tests skip
# build and Playwright; only the shop adds its own type check; anything else
# runs lint, types, unit, build and Playwright.
set -eu

LINT=lint
TYPES=types
UNIT=unit
SHOP=shop
BUILD=build
E2E=e2e

needs=""
add() { needs="${needs}$*
"; }

while IFS= read -r path; do
  [ -z "$path" ] && continue
  case "$path" in
    *.md|docs/*) ;;
    vehicle-shop/*) add "$LINT" "$TYPES" "$SHOP" "$UNIT" ;;
    src/game-engine/*|src/data/*|*.test.ts) add "$LINT" "$TYPES" "$UNIT" ;;
    *) add "$LINT" "$TYPES" "$UNIT" "$BUILD" "$E2E" ;;
  esac
done

printf '%s' "$needs" | tr ' ' '\n' | sed '/^$/d' | sort -u
