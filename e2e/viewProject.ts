// e2e/viewProject.ts
// Saltglass S17: the second Playwright project runs every spec on the 2D
// view. Kept apart from helpers.ts so playwright.config.ts can import the
// project name without loading @playwright/test's test runner.

/** The project that runs every spec with ?view=2d (playwright.config.ts). */
export const VIEW_2D_PROJECT = 'view-2d'

/** App.tsx's own query flag: ?view=2d swaps the 3D renderer for the 2D map. */
const VIEW_PARAM = 'view'
const VIEW_2D = '2d'
/** Any origin works: only the path and query of the result are used. */
const PARSE_BASE = 'http://localhost'

/** The same path and query with ?view=2d set when `projectName` is the 2D project. */
export function withProjectView(path: string, projectName: string): string {
  if (projectName !== VIEW_2D_PROJECT) return path
  const url = new URL(path, PARSE_BASE)
  url.searchParams.set(VIEW_PARAM, VIEW_2D)
  return `${url.pathname}${url.search}`
}
