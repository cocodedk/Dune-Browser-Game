import { createHash } from 'node:crypto'
import { defineConfig, devices } from '@playwright/test'

// Keep the loopback address off any HTTP proxy.
//
// Tooling in this environment (Socket Firewall) exports HTTP_PROXY into every
// npm script but sets no NO_PROXY, so Playwright's health check for the
// preview server was being routed through the proxy, which answers 405 to it
// forever. `npm test` then timed out after two minutes waiting for a server
// that had in fact started immediately — including inside the pre-commit hook.
//
// Prepended rather than assigned, so an existing NO_PROXY is preserved.
const LOOPBACK = '127.0.0.1,localhost,::1'
process.env.NO_PROXY = process.env.NO_PROXY
  ? `${LOOPBACK},${process.env.NO_PROXY}`
  : LOOPBACK
process.env.no_proxy = process.env.NO_PROXY

// Local worker cap: more workers make the machine loud for little gain.
const LOCAL_WORKERS = 4

// The play specs drive a whole stretch of the game through WebMCP (the
// campaign takes about two minutes), so they run with `npm run land` before a merge,
// not in the suite the hook picks from.
const SLOW_PLAY_SPECS = ['**/act1.play.spec.ts', '**/act2.play.spec.ts', '**/opening.play.spec.ts', '**/campaign.play.spec.ts']
const RUN_SLOW_PLAY = Boolean(process.env.PLAY_ALL)

// Each checkout gets its own preview port, so builders in parallel worktrees
// stop fighting over one. E2E_PORT overrides it.
const PORT_BASE = 4200
const PORT_SPAN = 700
const HASH_HEX_DIGITS = 8
const HEX = 16
const cwdHash = createHash('sha1').update(process.cwd()).digest('hex')
const PORT = Number(process.env.E2E_PORT)
  || PORT_BASE + (parseInt(cwdHash.slice(0, HASH_HEX_DIGITS), HEX) % PORT_SPAN)
const BASE_URL = `http://127.0.0.1:${PORT}`

export default defineConfig({
  testDir: './e2e',
  testIgnore: RUN_SLOW_PLAY ? [] : SLOW_PLAY_SPECS,
  timeout: 30000,
  reporter: [['list'], ['html', { open: 'never' }]],
  // One worker under CI: the cap predates the 2D build.
  workers: process.env.CI ? 1 : LOCAL_WORKERS,
  use: {
    baseURL: BASE_URL,
    screenshot: 'only-on-failure',
    ...devices['Desktop Chrome'],
    // No GPU flags: the 2D game renders fine on headless software GL.
    headless: true,
  },
  webServer: {
    // Build first: preview serves dist/, which is gitignored and goes stale.
    // --strictPort: fail rather than drift to another port the url never checks.
    command: `npm run build && npm run preview -- --host 127.0.0.1 --port ${PORT} --strictPort`,
    url: BASE_URL,
    // Never reuse: a leftover preview server silently serves a stale dist,
    // and the suite then tests OLD code against NEW expectations — this
    // produced two phantom gate failures (W4b's and W4e's reports both hit
    // it) that vanished the moment the stale server died. The ~1s startup
    // cost buys version coherence on every run.
    reuseExistingServer: false,
    // Show the build's output: the hook leaves type errors to this build.
    stdout: 'pipe',
    timeout: 120000,
  },
  projects: [
    {
      // Inherits the top-level `use` block above — do not re-spread devices
      // here or its settings get clobbered.
      name: 'chromium',
      use: { headless: true },
    },
  ],
})
