// src/ui/viewFlag.ts
// The one reading of the ?view=2d query flag. App.tsx picks the renderer by
// it; ViewHint picks the hint wording by it, so the 2D view never offers the
// 3D view's drag and scroll controls.

/** The query parameter that picks the view. */
const VIEW_PARAM = 'view'
/** Its value for the plain 2D map. */
const VIEW_2D = '2d'

/** Whether a query string such as `window.location.search` asks for the 2D view. */
export function is2DView(search: string): boolean {
  return new URLSearchParams(search).get(VIEW_PARAM) === VIEW_2D
}
