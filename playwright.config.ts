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

// The act-1 play spec takes about six minutes, so it runs with
// `npm run test:play` when a slice lands, not in every commit's hook.
const SLOW_PLAY_SPECS = ['**/act1.play.spec.ts']
const RUN_SLOW_PLAY = Boolean(process.env.PLAY_ALL)

export default defineConfig({
  testDir: './e2e',
  testIgnore: RUN_SLOW_PLAY ? [] : SLOW_PLAY_SPECS,
  timeout: 30000,
  reporter: [['list'], ['html', { open: 'never' }]],
  // One worker under CI: the cap predates the 2D build.
  workers: process.env.CI ? 1 : LOCAL_WORKERS,
  use: {
    baseURL: 'http://127.0.0.1:4173',
    screenshot: 'only-on-failure',
    ...devices['Desktop Chrome'],
    // No GPU flags: the 2D game renders fine on headless software GL.
    headless: true,
  },
  webServer: {
    // Build first: preview serves dist/, which is gitignored and goes stale.
    command: 'npm run build && npm run preview -- --host 127.0.0.1 --port 4173',
    url: 'http://127.0.0.1:4173',
    // Never reuse: a leftover preview server silently serves a stale dist,
    // and the suite then tests OLD code against NEW expectations — this
    // produced two phantom gate failures (W4b's and W4e's reports both hit
    // it) that vanished the moment the stale server died. The ~1s startup
    // cost buys version coherence on every run.
    reuseExistingServer: false,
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
