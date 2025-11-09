import type { LatLngTuple } from 'leaflet'

const OSRM_BASE = 'https://router.project-osrm.org'

function toLngLat(points: LatLngTuple[]): string {
  return points.map(p => `${p[1].toFixed(6)},${p[0].toFixed(6)}`).join(';')
}

/**
 * Calculate distance between two points in meters using Haversine formula
 */
function distanceInMeters(p1: LatLngTuple, p2: LatLngTuple): number {
  const R = 6371000 // Earth radius in meters
  const dLat = (p2[0] - p1[0]) * Math.PI / 180
  const dLon = (p2[1] - p1[1]) * Math.PI / 180
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(p1[0] * Math.PI / 180) * Math.cos(p2[0] * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}

/**
 * Filter out duplicate or very close consecutive points
 * OSRM match API requires distinct points
 */
function filterDuplicatePoints(points: LatLngTuple[], minDistanceMeters: number = 1): LatLngTuple[] {
  if (points.length <= 1) return points
  
  const filtered: LatLngTuple[] = [points[0]]
  
  for (let i = 1; i < points.length; i++) {
    const lastPoint = filtered[filtered.length - 1]
    const currentPoint = points[i]
    const distance = distanceInMeters(lastPoint, currentPoint)
    
    // Only add point if it's far enough from the previous one
    if (distance >= minDistanceMeters) {
      filtered.push(currentPoint)
    }
  }
  
  return filtered
}

export async function snapToRoads(points: LatLngTuple[]): Promise<LatLngTuple[] | null> {
  try {
    if (typeof fetch === 'undefined') return null
    if (!points || points.length < 2) return null

    // Early check: if all points are identical, abort immediately
    const firstPoint = points[0]
    const allSame = points.every(p => p[0] === firstPoint[0] && p[1] === firstPoint[1])
    if (allSame) {
      console.debug('snapToRoads: All points are identical - aborting', {
        pointCount: points.length,
        coordinate: `${firstPoint[1]},${firstPoint[0]}`
      })
      return null
    }

    // Filter out duplicate or very close points (OSRM requires distinct points)
    const filteredPoints = filterDuplicatePoints(points, 1) // Minimum 1 meter apart
    
    // Need at least 2 distinct points after filtering
    if (filteredPoints.length < 2) {
      console.debug('snapToRoads: Not enough distinct points after filtering', {
        original: points.length,
        filtered: filteredPoints.length
      })
      return null
    }

    // Convert to coordinate strings and remove duplicates
    const coords = toLngLat(filteredPoints)
    const coordArray = coords.split(';')
    const uniqueCoords = [...new Set(coordArray)]
    
    // CRITICAL: OSRM requires at least 2 distinct coordinates
    // If we only have 1 unique coordinate (all points were duplicates), abort
    if (uniqueCoords.length < 2) {
      console.debug('snapToRoads: Only one unique coordinate after deduplication - aborting API call', {
        originalPoints: points.length,
        filteredPoints: filteredPoints.length,
        uniqueCoords: uniqueCoords.length,
        coords
      })
      return null
    }

    // Use unique coordinates
    const finalCoords = uniqueCoords.join(';')
    
    // Final safety check: ensure URL doesn't contain duplicate coordinates
    const finalCoordArray = finalCoords.split(';')
    if (finalCoordArray.length !== uniqueCoords.length) {
      console.warn('snapToRoads: Duplicate coordinates still present in final URL - aborting', finalCoords)
      return null
    }
    
    // Additional validation: check for duplicates in the final string
    const finalUnique = [...new Set(finalCoordArray)]
    if (finalUnique.length < 2) {
      console.warn('snapToRoads: Final coordinate string has less than 2 unique values - aborting', {
        finalCoords,
        uniqueCount: finalUnique.length
      })
      return null
    }
    
    // Ensure we're using the deduplicated version
    const safeCoords = finalUnique.join(';')
    const url = `${OSRM_BASE}/match/v1/foot/${safeCoords}?geometries=geojson&overview=full&tidy=true`
    
    console.debug('snapToRoads: Making API call with', {
      originalPoints: points.length,
      filteredPoints: filteredPoints.length,
      uniqueCoords: uniqueCoords.length,
      finalCoords: safeCoords
    })
    
    // Add timeout to prevent hanging requests (10 seconds)
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 10000)
    
    try {
      const res = await fetch(url, { 
        signal: controller.signal,
        // Add headers to help with CORS if needed
        headers: {
          'Accept': 'application/json'
        }
      })
      
      clearTimeout(timeoutId)
      
      if (!res.ok) {
        // Log error details for debugging
        const errorText = await res.text().catch(() => 'Unable to read error response')
        console.warn(`OSRM match API error (${res.status}):`, errorText, 'URL:', url)
        return null
      }
      
      const data = await res.json()
      const geometry = data?.matchings?.[0]?.geometry?.coordinates as [number, number][] | undefined
      if (!geometry || geometry.length === 0) return null
      // Convert [lng,lat] -> [lat,lng]
      return geometry.map(([lng, lat]) => [lat, lng])
    } catch (fetchError: any) {
      clearTimeout(timeoutId)
      
      if (fetchError.name === 'AbortError') {
        console.warn('snapToRoads: Request timeout after 10 seconds', url)
      } else if (fetchError.message?.includes('timeout') || fetchError.message?.includes('TIMED_OUT')) {
        console.warn('snapToRoads: Connection timeout', url)
      } else {
        console.warn('snapToRoads: Fetch error:', fetchError.message || fetchError, 'URL:', url)
      }
      return null
    }
  } catch (error) {
    console.warn('Error in snapToRoads:', error)
    return null
  }
}


