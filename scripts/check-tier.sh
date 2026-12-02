#!/bin/sh
# Reads staged paths on stdin and prints the checks they need, one per line.
# Docs need nothing beyond the length check; engine and data skip build and
# Playwright; shops add their own type check; anything else runs everything.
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
    vehicle-shop/*|character-shop/*|landscape-shop/*) add "$LINT" "$TYPES" "$SHOP" "$UNIT" ;;
    src/game-engine/*|src/data/*) add "$LINT" "$TYPES" "$UNIT" ;;
    *) add "$LINT" "$TYPES" "$SHOP" "$UNIT" "$BUILD" "$E2E" ;;
  esac
done

printf '%s' "$needs" | tr ' ' '\n' | sed '/^$/d' | sort -u
