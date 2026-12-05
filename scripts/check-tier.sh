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
    # The shop resolves three and typescript from the root, so a root
    # dependency or tsconfig change can break it (S165 review).
    package.json|package-lock.json|tsconfig*.json) add "$LINT" "$TYPES" "$SHOP" "$UNIT" "$BUILD" "$E2E" ;;
    src/game-engine/*|src/data/*|*.test.ts) add "$LINT" "$TYPES" "$UNIT" ;;
    *) add "$LINT" "$TYPES" "$UNIT" "$BUILD" "$E2E" ;;
  esac
done

printf '%s' "$needs" | tr ' ' '\n' | sed '/^$/d' | sort -u
