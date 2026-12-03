import { defineConfig, devices } from '@playwright/test'
import { VIEW_3D_PROJECT } from './e2e/viewProject'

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

// Saltglass S124: specs that open ?view=2d themselves, and the WebMCP play
// scripts (also 2D), would only repeat their 2D run in the 3D project.
const VIEW_2D_ONLY_SPECS = [
  '**/map2d.spec.ts',
  '**/map2dAudio.spec.ts',
  '**/map2dContrast.spec.ts',
  '**/map2dLocation.spec.ts',
  '**/map2dLoop.spec.ts',
  '**/map2dTravel.spec.ts',
  '**/webmcp.spec.ts',
  '**/play/**',
]

export default defineConfig({
  testDir: './e2e',
  timeout: 30000,
  reporter: [['list'], ['html', { open: 'never' }]],
  // CI's runner has no GPU, so the GPU launch flags below route through
  // Mesa's llvmpipe software rasterizer (via the Xvfb display the CI
  // workflow now provides) rather than real hardware. Two llvmpipe
  // instances sharing the runner's ~4 vCPUs is enough contention to push
  // a few specs past their budget or into a genuine timing race
  // (measured: 26/30 at 2 workers, 30/30 at 1, 2026-09-24). One worker in
  // CI removes that contention; locally, with a real GPU, the default
  // (auto-detected) worker count is unaffected.
  workers: process.env.CI ? 1 : undefined,
  use: {
    baseURL: 'http://127.0.0.1:4173',
    screenshot: 'only-on-failure',
    ...devices['Desktop Chrome'],
    headless: true,
    // Headless Chromium falls back to SwiftShader software GL, and the 3D
    // location interiors (landscape-shop sets) saturate the main thread under
    // it — page.evaluate and click handlers starve, and any spec that dwells
    // inside a location hangs to its 30s timeout while the same steps pass
    // headed in ~6s (measured on e2e/opening2.spec.ts, 2026-08-11). Let the
    // headless browser use the real GPU instead.
    launchOptions: {
      args: ['--use-gl=angle', '--use-angle=gl', '--ignore-gpu-blocklist', '--enable-gpu'],
    },
  },
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4173',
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
      // launchOptions inherit from the top-level `use` block above — do not
      // re-spread devices here or the GPU args get clobbered. Runs the
      // app's default view, 2D (Saltglass S27).
      name: 'chromium',
      use: { headless: true },
    },
    {
      // Saltglass S27: every spec again with ?view=3d, appended by
      // e2e/helpers.ts's enterGameFromTitle and projectUrl, until S28
      // removes the 3D path. The 2D-only specs run in chromium alone (S124).
      name: VIEW_3D_PROJECT,
      testIgnore: VIEW_2D_ONLY_SPECS,
      use: { headless: true },
    },
  ],
})
