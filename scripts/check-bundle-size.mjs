import { readdir, stat } from 'node:fs/promises'
import path from 'node:path'

const assetsDir = path.resolve('dist/assets')
// The optional sprite atlas (PNG + JSON frame map), budgeted as one total.
const spritesDir = path.resolve('public/assets/sprites')
const SPRITES_MAX_BYTES = 1_000_000
// First matching pattern wins, so keep the catch-all last.
const budgets = [
  { pattern: /^react-vendor-.*\.js$/, maxBytes: 250_000 },
  // The lazy-loaded 2D renderer: the map and its canvas drawing (src/ui/Map2DContainer).
  // Required: a build that stops emitting it (a rename) fails rather than skipping the budget.
  { pattern: /^Map2DContainer-.*\.js$/, maxBytes: 150_000, required: true },
  { pattern: /\.js$/, maxBytes: 500_000 },
]

function formatKiB(bytes) {
  return `${(bytes / 1024).toFixed(1)} KiB`
}

const files = await readdir(assetsDir)
const failures = []

for (const file of files) {
  const budget = budgets.find(entry => entry.pattern.test(file))
  if (!budget) continue

  const filePath = path.join(assetsDir, file)
  const { size } = await stat(filePath)

  if (size > budget.maxBytes) {
    failures.push(
      `${file}: ${formatKiB(size)} exceeds budget ${formatKiB(budget.maxBytes)}`
    )
  }
}

for (const budget of budgets) {
  if (budget.required && !files.some(file => budget.pattern.test(file))) {
    failures.push(`no chunk matches required budget ${budget.pattern}`)
  }
}

const spriteEntries = await readdir(spritesDir, { recursive: true, withFileTypes: true })
  .catch(() => [])
let spriteBytes = 0
for (const entry of spriteEntries) {
  if (entry.isFile()) spriteBytes += (await stat(path.join(entry.parentPath, entry.name))).size
}
if (spriteBytes > SPRITES_MAX_BYTES) {
  failures.push(
    `public/assets/sprites: ${formatKiB(spriteBytes)} exceeds budget ${formatKiB(SPRITES_MAX_BYTES)}`
  )
}

if (failures.length > 0) {
  console.error('Bundle size budget exceeded:')
  for (const failure of failures) {
    console.error(`- ${failure}`)
  }
  process.exit(1)
}

console.log('Bundle size budgets passed.')
