// e2e/viewProject.ts
// Saltglass S27: the default project runs every spec on the 2D view (the
// app's default); this second project runs them again on ?view=3d until S28
// removes the 3D path. Kept apart from helpers.ts so playwright.config.ts can
// import the project name without loading @playwright/test's test runner.

/** The project that runs every spec with ?view=3d (playwright.config.ts). */
export const VIEW_3D_PROJECT = 'view-3d'

/** App.tsx's own query flag: ?view=3d opens the old 3D renderer. */
const VIEW_PARAM = 'view'
const VIEW_3D = '3d'
/** Any origin works: only the path and query of the result are used. */
const PARSE_BASE = 'http://localhost'

/**
 * The same path and query with ?view=3d set when `projectName` is the 3D
 * project. A path that already names its view (the 2D-only specs open
 * ?view=2d) keeps it.
 */
export function withProjectView(path: string, projectName: string): string {
  if (projectName !== VIEW_3D_PROJECT) return path
  const url = new URL(path, PARSE_BASE)
  if (url.searchParams.has(VIEW_PARAM)) return path
  url.searchParams.set(VIEW_PARAM, VIEW_3D)
  return `${url.pathname}${url.search}`
}
