#!/usr/bin/env node
// scripts/check-shops.mjs
// Type-checks the one remaining shop, the ornithopter the Dragonfly sprite
// bake renders. It has its own tsconfig.json (a separate program from the
// root src/ build), so the root `tsc -b` never sees these files and a
// shop-only break would otherwise slip past `npm run build`.

import { spawnSync } from 'node:child_process'

const SHOP = 'vehicle-shop/ornihopter'

const result = spawnSync('npx', ['tsc', '-p', SHOP, '--noEmit'], { stdio: 'inherit' })

if (result.status !== 0) {
  console.error(`Shop type-check failed: ${SHOP}`)
  process.exit(1)
}

console.log('The ornithopter shop type-checks clean.')
