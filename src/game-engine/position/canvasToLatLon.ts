// src/game-engine/position/canvasToLatLon.ts
// PURE projection from the engine's flat canvas coordinates to degrees on the
// globe. Lives in the engine so the UI and the renderer can share it.

/** A point on the globe, in degrees. */
export interface LatLon {
  lat: number
  lon: number
}

/** Longitude span of the playable band, in degrees. */
const SPAN_LON_DEG = 110
/** Latitude span of the playable band, in degrees. */
const SPAN_LAT_DEG = 64

/**
 * Map the engine's flat canvas coordinates onto a band of the globe.
 *
 * Deliberately not the whole sphere: the playable region occupies a
 * recognisable continent rather than being smeared pole to pole, which would
 * make the far sietches unreachable-looking and distort the map badly at the
 * poles.
 */
export function canvasToLatLon(
  point: { x: number; y: number },
  sourceWidth: number,
  sourceHeight: number,
  spanLonDeg = SPAN_LON_DEG,
  spanLatDeg = SPAN_LAT_DEG,
): LatLon {
  const u = point.x / sourceWidth - 0.5
  const v = point.y / sourceHeight - 0.5
  return { lat: -v * spanLatDeg, lon: u * spanLonDeg }
}
