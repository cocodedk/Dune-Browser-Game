// scripts/bake-dragonfly.mjs
// One-time bake: render the vehicle-shop ornithopter into pixel-art
// Dragonfly frames, palette tokens only, saved as an atlas-format sheet in
// public/assets/sprites (dragonfly.png + dragonfly.json, the FrameMap shape
// src/ui/sprites/frameLookup.ts reads). Also writes a scaled-up contact sheet
// to docs/PRD/saltglass for a person to judge.
//
// Usage: npm run dragonfly:bake   (starts its own Vite server for the shop page)

import { chromium } from '@playwright/test'
import { spawn } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { bakeInPage, verifyInPage } from './bake-dragonfly-page.mjs'

const PORT = 5231
const SHOP = 'vehicle-shop/ornihopter'
const SERVER_TIMEOUT_MS = 60000
const HANDLE_TIMEOUT_MS = 30000
const SETTLE_MS = 1200
const SHEET_PNG = 'public/assets/sprites/dragonfly.png'
const SHEET_JSON = 'public/assets/sprites/dragonfly.json'
const CONTACT_PNG = 'docs/PRD/saltglass/dragonfly-contact-sheet.png'
const GPU_ARGS = ['--use-gl=angle', '--use-angle=gl', '--ignore-gpu-blocklist', '--enable-gpu']

/** Sprite id prefix: one id per heading, e.g. dragonfly-ne. */
const ID_PREFIX = 'dragonfly-'
/** Eight headings, clockwise from north (nose to the top of the screen). */
const HEADINGS = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'].map((id, i) => ({ id, deg: i * 45 }))
/** Wing frames per heading: one full beat at evenly spaced phases. */
const WING_FRAMES = 4
/** Frame side in pixels (art spec: Dragonfly frames are 32x32). */
const FRAME = 32
const SUPERSAMPLE = 8
/** Clear pixels kept round the craft, room for the outline. */
const MARGIN = 1
/** Camera height above the horizon: oblique, so every heading reads differently. */
const ELEVATION_DEG = 60
/** Art-spec palette tokens the craft may use. It is bone-coloured, so only the
 *  salt-to-ink ramp: amber, rust and teal stay free for accents and places. */
const TOKEN_NAMES = ['saltWhite', 'textFaint', 'line', 'ink']
/** The one accent: the canopy glazing, painted so the nose shows the heading. */
const ACCENT_TOKEN = 'amberGlass'
/** Materials more see-through than this are canopy glazing (the shop's main.ts uses the same cut). */
const GLASS_OPACITY = 0.95
/** Mean alpha (0-255) a supersample block needs to become a solid pixel; under half keeps thin wings whole. */
const COVERAGE = 96
const OUTLINE_TOKEN = 'ink'
// The shop's light (vehicle-shop/ornihopter/src/stage/scene.ts), sun from the front left; exposure
// raised from the shop's 1.05 so lit wings reach saltWhite instead of all falling to textFaint.
const LIGHT = {
  exposure: 1.6, sunColor: 0xffe8c4, sunIntensity: 3.1, sunDirection: [-190, 560, 330],
  skyColor: 0xd9b98a, groundColor: 0xa07845, hemiIntensity: 1.15,
}
/** The palette's home. Read as text: importing a .ts file needs Node 22.18+, the repo builds on Node 20. */
const THEME = 'src/ui/theme.ts'
const theme = await readFile(THEME, 'utf-8')
const token = name => {
  const hex = theme.match(new RegExp(`\\b${name}: '(#[0-9a-fA-F]{6})'`))?.[1]
  if (!hex) throw new Error(`${THEME} has no #rrggbb palette.${name}`)
  return hex
}
const CONTACT = { scale: 6, gap: 6, backdrop: token('tealDusk') }
/** Fewer solid pixels than this means the craft missed the frame (edge-on wings seen from behind give the fewest). */
const MIN_OPAQUE = 20

const tokens = TOKEN_NAMES.map(token)
const accent = token(ACCENT_TOKEN)

// Vite's own entry under this node, not npx: killing an npx wrapper leaves its Vite child running.
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', SHOP, '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], {
  stdio: ['ignore', 'pipe', 'pipe'],
})
const stop = () => { try { server.kill('SIGTERM') } catch { /* already gone */ } }
process.on('exit', stop)
const ready = await new Promise(resolve => {
  const timer = setTimeout(() => resolve(false), SERVER_TIMEOUT_MS)
  const watch = chunk => { if (String(chunk).includes(`:${PORT}`)) { clearTimeout(timer); resolve(true) } }
  server.stdout.on('data', watch)
  server.stderr.on('data', watch)
  server.on('exit', () => resolve(false))
})
if (!ready) throw new Error(`vite did not start on :${PORT}`)

const browser = await chromium.launch({ args: GPU_ARGS })
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(String(e)))
  await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'load' })
  await page.waitForFunction(() => Boolean(window.__THOPTER__), null, { timeout: HANDLE_TIMEOUT_MS })
  await page.waitForTimeout(SETTLE_MS)

  const baked = await page.evaluate(bakeInPage, {
    headings: HEADINGS, wingFrames: WING_FRAMES, frame: FRAME, supersample: SUPERSAMPLE, margin: MARGIN,
    elevationDeg: ELEVATION_DEG, tokens, accent, glassOpacity: GLASS_OPACITY, coverage: COVERAGE, outlineToken: TOKEN_NAMES.indexOf(OUTLINE_TOKEN), contact: CONTACT, ...LIGHT,
  })
  const check = await page.evaluate(verifyInPage, { dataUrl: baked.sheet, tokens: [...tokens, accent], frame: FRAME, wingFrames: WING_FRAMES })
  const thin = baked.frames.filter(f => f.opaque < MIN_OPAQUE)
  const problems = [
    ...errors,
    check.partial ? `${check.partial} half-clear pixels` : '',
    check.offPalette ? `${check.offPalette} pixels off the palette` : '',
    check.duplicates ? `${check.duplicates} frames repeat another frame` : '',
    check.columns ? '' : 'sheet width is not the wing-frame count',
    ...thin.map(f => `frame ${f.heading}/${f.wing} has only ${f.opaque} solid pixels`),
  ].filter(Boolean)
  if (problems.length) throw new Error(`bake rejected:\n  ${problems.join('\n  ')}`)

  const frames = {}
  for (const h of HEADINGS) {
    frames[ID_PREFIX + h.id] = baked.frames
      .filter(f => f.heading === h.id)
      .map(({ x, y }) => ({ x, y, w: FRAME, h: FRAME }))
  }
  const png = url => Buffer.from(url.slice(url.indexOf(',') + 1), 'base64')
  for (const path of [SHEET_PNG, CONTACT_PNG]) await mkdir(dirname(path), { recursive: true })
  await writeFile(SHEET_PNG, png(baked.sheet))
  await writeFile(SHEET_JSON, JSON.stringify({ frames }, null, 2) + '\n')
  await writeFile(CONTACT_PNG, png(baked.contact))
  console.log(`baked ${baked.frames.length} frames (${check.width}x${check.height}) to ${SHEET_PNG} and ${SHEET_JSON}`)
  console.log(`contact sheet: ${CONTACT_PNG}`)
} finally {
  await browser.close()
  stop()
}
