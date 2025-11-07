import type { LatLngTuple } from 'leaflet'

const OSRM_BASE = 'https://router.project-osrm.org'

function toLngLat(points: LatLngTuple[]): string {
  return points.map(p => `${p[1].toFixed(6)},${p[0].toFixed(6)}`).join(';')
}

export async function snapToRoads(points: LatLngTuple[]): Promise<LatLngTuple[] | null> {
  try {
    if (typeof fetch === 'undefined') return null
    if (!points || points.length < 2) return null

    // OSRM match service is designed for noisy GPS traces
    const coords = toLngLat(points)
    const url = `${OSRM_BASE}/match/v1/foot/${coords}?geometries=geojson&overview=full&tidy=true`
    const res = await fetch(url)
    if (!res.ok) return null
    const data = await res.json()
    const geometry = data?.matchings?.[0]?.geometry?.coordinates as [number, number][] | undefined
    if (!geometry || geometry.length === 0) return null
    // Convert [lng,lat] -> [lat,lng]
    return geometry.map(([lng, lat]) => [lat, lng])
  } catch {
    return null
  }
}


