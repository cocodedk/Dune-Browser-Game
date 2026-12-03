// src/ui/viewFlag.ts
// The one reading of the ?view query flag. App.tsx picks the renderer by
// it; ViewHint picks the hint wording by it, so the 2D view never offers the
// 3D view's drag and scroll controls. Saltglass S27: 2D is the default and
// only ?view=3d opens the old 3D path, until S28 removes it.

/** The query parameter that picks the view. */
const VIEW_PARAM = 'view'
/** Its value for the old 3D view. */
const VIEW_3D = '3d'

/** Whether a query string such as `window.location.search` gets the 2D view (anything but ?view=3d). */
export function is2DView(search: string): boolean {
  return new URLSearchParams(search).get(VIEW_PARAM) !== VIEW_3D
}
