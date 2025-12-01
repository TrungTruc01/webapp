import { useEffect, useState, useRef, useCallback } from 'react'
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet'
import { LatLngTuple } from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Box, Typography, Stack } from '@mui/material'
import { Speed } from '@mui/icons-material'
import L from 'leaflet'
import { snapToRoads } from '../../services/routeSnap'

// Fix for default markers in react-leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
})

// Custom marker icons
const startIcon = new L.Icon({
  iconUrl: 'data:image/svg+xml;base64,' + btoa(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#00FF7F" width="32px" height="32px">
      <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
    </svg>
  `),
  iconSize: [32, 32],
  iconAnchor: [16, 32],
  popupAnchor: [0, -32],
})

const endIcon = new L.Icon({
  iconUrl: 'data:image/svg+xml;base64,' + btoa(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#FF5555" width="32px" height="32px">
      <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
    </svg>
  `),
  iconSize: [32, 32],
  iconAnchor: [16, 32],
  popupAnchor: [0, -32],
})

const currentLocationIcon = new L.Icon({
  iconUrl: 'data:image/svg+xml;base64,' + btoa(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#00FFB2" width="24px" height="24px">
      <path d="M12 8c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4-1.79-4-4-4zm8.94 3A8.994 8.994 0 0 0 12 2c-5.52 0-10 4.48-10 10 0 5.52 4.48 10 10 10s10-4.48 10-10A8.994 8.994 0 0 0 20.94 11z"/>
    </svg>
  `),
  iconSize: [24, 24],
  iconAnchor: [12, 12],
  popupAnchor: [0, -12],
})

interface MapViewProps {
  isRunning: boolean
  onLocationUpdate?: (location: GeolocationPosition) => void
  onDistanceUpdate?: (distance: number) => void
  onRouteUpdate?: (route: LatLngTuple[]) => void
  /** pixels of bottom UI covering the map; we offset center by half of this */
  bottomPadding?: number
  /** pixels reserved at the top (badges/status) so marker sits centered visually */
  topPadding?: number
  /** fired when user taps/clicks on map */
  onMapTap?: (e?: any) => void
  /** change this value to force the map to center on current location */
  centerOnUserKey?: number
  /** map visual style */
  mapStyle?: 'standard' | 'satellite'
  /** Controlled center/zoom from parent for cross-view sync */
  controlledCenter?: LatLngTuple | null
  controlledZoom?: number | null
  onViewChange?: (v: { center: LatLngTuple, zoom: number }) => void
  /** callback when location error occurs */
  onLocationError?: (error: GeolocationPositionError) => void
}

// interface RoutePoint {
//   lat: number
//   lng: number
// }

interface LocationState {
  latitude: number
  longitude: number
  accuracy: number
  speed: number | null
  timestamp: number
}

export function MapView({ isRunning, onLocationUpdate, onDistanceUpdate, onRouteUpdate, bottomPadding = 0, topPadding = 0, onMapTap, centerOnUserKey, mapStyle = 'standard', controlledCenter = null, controlledZoom = null, onViewChange, onLocationError }: MapViewProps) {
  const [currentLocation, setCurrentLocation] = useState<LocationState | null>(null)
  const [route, setRoute] = useState<LatLngTuple[]>([])
  const [startLocation, setStartLocation] = useState<LatLngTuple | null>(null)
  const [snappedRoute, setSnappedRoute] = useState<LatLngTuple[]>([])
  const [distance, setDistance] = useState(0)
  const watchIdRef = useRef<number | null>(null)
  const startLocationRef = useRef<LatLngTuple | null>(null)
  const lastAcceptedTimestampRef = useRef<number | null>(null)
  const mapRef = useRef<any>(null)
  const getLocationRetryCountRef = useRef<number>(0)
  const getLocationRetryTimeoutRef = useRef<number | null>(null)
  const isGettingLocationRef = useRef<boolean>(false)

  // Calculate distance between two points using Haversine formula
  const calculateDistance = useCallback((lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371 // Radius of the Earth in kilometers
    const dLat = (lat2 - lat1) * Math.PI / 180
    const dLon = (lon2 - lon1) * Math.PI / 180
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2)
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
    return R * c // Distance in kilometers
  }, [])


  // Watch position for continuous tracking
  const watchPosition = useCallback(() => {
    if (!navigator.geolocation) {
      const errorMsg = 'Trình duyệt không hỗ trợ định vị GPS'
      console.error(errorMsg)
      // Create a mock error object for the callback
      const mockError = {
        code: 0,
        message: errorMsg,
        PERMISSION_DENIED: 1,
        POSITION_UNAVAILABLE: 2,
        TIMEOUT: 3
      } as GeolocationPositionError
      onLocationError?.(mockError)
      return
    }

    const id = navigator.geolocation.watchPosition(
      (position) => {
        const { latitude, longitude, accuracy, speed } = position.coords
        const location: LocationState = {
          latitude,
          longitude,
          accuracy,
          speed,
          timestamp: position.timestamp
        }

        setCurrentLocation(location)
        // Defer notifying parent to avoid render-phase updates
        setTimeout(() => { onLocationUpdate?.(position) }, 0)

        // Update route
        const newPoint: LatLngTuple = [latitude, longitude]
        setRoute(prev => {
          const hasPrev = prev.length > 0
          if (hasPrev) {
            const lastPoint = prev[prev.length - 1]
            const incrementKm = calculateDistance(
              lastPoint[0], lastPoint[1],
              newPoint[0], newPoint[1]
            )
            const incrementMeters = incrementKm * 1000
            const timeDiffSec = lastAcceptedTimestampRef.current !== null
              ? Math.max(0.001, (position.timestamp - lastAcceptedTimestampRef.current) / 1000)
              : null
            const estimatedSpeed = timeDiffSec ? incrementMeters / timeDiffSec : null
            const isLargeJump = incrementMeters > 250
            const isUnrealisticSpeed = estimatedSpeed !== null && estimatedSpeed > 12 // ~43 km/h
            const isLowAccuracy = accuracy > 45

            if ((isLargeJump && (isLowAccuracy || isUnrealisticSpeed)) || incrementMeters > 1500) {
              return prev
            }

            setDistance(prevDistance => prevDistance + incrementKm)
          }

          const nextRoute = [...prev, newPoint]

          if (!hasPrev) {
            startLocationRef.current = newPoint
            setStartLocation(newPoint)
          }

          lastAcceptedTimestampRef.current = position.timestamp
          return nextRoute
        })
      },
      (error) => {
        console.error('Error watching position:', error)
        let errorMessage = 'Không thể lấy vị trí GPS. '
        
        switch (error.code) {
          case error.PERMISSION_DENIED:
            errorMessage += 'Vui lòng cấp quyền truy cập vị trí cho ứng dụng trong cài đặt trình duyệt.'
            break
          case error.POSITION_UNAVAILABLE:
            errorMessage += 'Vị trí không khả dụng. Vui lòng thử lại ở nơi có tín hiệu GPS tốt hơn (ngoài trời).'
            break
          case error.TIMEOUT:
            errorMessage += 'Định vị GPS quá thời gian. Vui lòng kiểm tra kết nối và thử lại.'
            break
          default:
            errorMessage += 'Lỗi không xác định. Vui lòng thử lại.'
        }
        
        onLocationError?.(error)
      },
      {
        enableHighAccuracy: true,
        timeout: 20000, // Tăng timeout lên 20 giây
        maximumAge: 10000 // Cho phép dùng vị trí cũ trong 10 giây
      }
    )

    watchIdRef.current = id
  }, [onLocationUpdate, onDistanceUpdate, onRouteUpdate, calculateDistance, onLocationError])

  // Clear watch
  const clearWatch = useCallback(() => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current)
      watchIdRef.current = null
    }
  }, [])

  // Get current location with retry logic
  const getCurrentLocation = useCallback(() => {
    // Tránh gọi nhiều lần đồng thời
    if (isGettingLocationRef.current) {
      console.log('[MapView] Already getting location, skipping...')
      return
    }

    if (!navigator.geolocation) {
      const errorMsg = 'Trình duyệt không hỗ trợ định vị GPS'
      console.error(errorMsg)
      // Create a mock error object for the callback
      const mockError = {
        code: 0,
        message: errorMsg,
        PERMISSION_DENIED: 1,
        POSITION_UNAVAILABLE: 2,
        TIMEOUT: 3
      } as GeolocationPositionError
      onLocationError?.(mockError)
      return
    }

    // Clear any existing retry timeout
    if (getLocationRetryTimeoutRef.current) {
      clearTimeout(getLocationRetryTimeoutRef.current)
      getLocationRetryTimeoutRef.current = null
    }

    isGettingLocationRef.current = true
    console.log(`[MapView] Getting current location... (attempt ${getLocationRetryCountRef.current + 1})`)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        isGettingLocationRef.current = false
        console.log('[MapView] ✅ Got current location:', position.coords)
        getLocationRetryCountRef.current = 0 // Reset retry count on success
        
        const { latitude, longitude, accuracy, speed } = position.coords
        const location: LocationState = {
          latitude,
          longitude,
          accuracy,
          speed,
          timestamp: position.timestamp
        }
        setCurrentLocation(location)
        
        // Notify parent component about location update
        setTimeout(() => { onLocationUpdate?.(position) }, 0)

        if (!startLocationRef.current && isRunning) {
          const first = [latitude, longitude] as LatLngTuple
          startLocationRef.current = first
          setStartLocation(first)
        }
      },
      (error) => {
        isGettingLocationRef.current = false
        console.error('[MapView] ❌ Error getting location:', error)
        getLocationRetryCountRef.current++
        
        // Retry logic: retry up to 3 times for TIMEOUT or POSITION_UNAVAILABLE
        const shouldRetry = getLocationRetryCountRef.current < 3 && 
                           (error.code === error.TIMEOUT || error.code === error.POSITION_UNAVAILABLE)
        
        if (shouldRetry) {
          const retryDelay = getLocationRetryCountRef.current * 2000 // 2s, 4s, 6s
          console.log(`[MapView] Retrying in ${retryDelay}ms...`)
          getLocationRetryTimeoutRef.current = window.setTimeout(() => {
            isGettingLocationRef.current = false // Reset flag before retry
            getCurrentLocation()
          }, retryDelay)
        } else {
          // Stop retrying and show error
          let errorMessage = 'Không thể lấy vị trí GPS. '
          
          switch (error.code) {
            case error.PERMISSION_DENIED:
              errorMessage += 'Vui lòng cấp quyền truy cập vị trí cho ứng dụng trong cài đặt trình duyệt.'
              break
            case error.POSITION_UNAVAILABLE:
              errorMessage += 'Vị trí không khả dụng. Vui lòng thử lại ở nơi có tín hiệu GPS tốt hơn (ngoài trời).'
              break
            case error.TIMEOUT:
              errorMessage += 'Định vị GPS quá thời gian sau nhiều lần thử. Vui lòng kiểm tra kết nối và thử lại.'
              break
            default:
              errorMessage += 'Lỗi không xác định. Vui lòng thử lại.'
          }
          
          onLocationError?.(error)
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 20000, // Tăng timeout lên 20 giây
        maximumAge: 60000 // Cho phép dùng vị trí cũ trong 60 giây
      }
    )
  }, [isRunning, onLocationError, onLocationUpdate])

  useEffect(() => {
    // Reset retry count when component mounts
    getLocationRetryCountRef.current = 0
    isGettingLocationRef.current = false
    
    // Chỉ gọi getCurrentLocation một lần khi mount
    if (!currentLocation) {
      getCurrentLocation()
    }
    
    // Cleanup retry timeout on unmount
    return () => {
      if (getLocationRetryTimeoutRef.current) {
        clearTimeout(getLocationRetryTimeoutRef.current)
        getLocationRetryTimeoutRef.current = null
      }
      isGettingLocationRef.current = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []) // Chỉ chạy một lần khi mount

  const wasRunningRef = useRef<boolean>(false)
  useEffect(() => {
    if (isRunning && !wasRunningRef.current) {
      setRoute([])
      setSnappedRoute([])
      setDistance(0)
      setStartLocation(null)
      startLocationRef.current = null
      lastAcceptedTimestampRef.current = null
    }
    wasRunningRef.current = isRunning
  }, [isRunning])

  useEffect(() => {
    if (isRunning) {
      watchPosition()
    } else {
      clearWatch()
      // Khi không chạy, vẫn thử lấy vị trí một lần để hiển thị trên map
      // Nhưng chỉ khi chưa có vị trí và chưa đang lấy vị trí
      if (!currentLocation && !isGettingLocationRef.current) {
        getCurrentLocation()
      }
    }

    return () => {
      clearWatch()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRunning, watchPosition, clearWatch]) // Bỏ currentLocation và getCurrentLocation khỏi dependencies

  // Center map from controlled props (parent-driven)
  // Khi controlledCenter thay đổi, update map theo giá trị từ parent
  useEffect(() => {
    if (!mapRef.current || !controlledCenter) return
    
    try {
      const map = mapRef.current
      if (!map) return
      
      const targetZoom = controlledZoom ?? map.getZoom()
      map.setView([controlledCenter[0], controlledCenter[1]], targetZoom)
    } catch (error) {
      console.warn('[MapView] Error setting controlled center:', error)
    }
  }, [controlledCenter, controlledZoom])

  // Center map on current location with vertical offset to account for bottom overlay
  // Luôn center vào vị trí hiện tại mỗi khi currentLocation thay đổi (KHÔNG gọi onViewChange để tránh loop)
  useEffect(() => {
    if (!currentLocation || !mapRef.current) return
    
    try {
      const map = mapRef.current
      if (!map) return
      
      console.log('[MapView] ✅ Centering map on current location:', currentLocation.latitude, currentLocation.longitude, 'accuracy:', currentLocation.accuracy)
      map.setView([currentLocation.latitude, currentLocation.longitude], 16, { animate: true })

      if (bottomPadding > 0 || topPadding > 0) {
        const netPadding = bottomPadding - topPadding
        const offsetY = Math.round((netPadding / 2) * -1)
        map.panBy([0, offsetY], { animate: false })
      }
    } catch (error) {
      console.warn('[MapView] Error centering on location:', error)
    }
  }, [currentLocation, bottomPadding, topPadding])

  // Notify parent about route changes after render
  useEffect(() => {
    if (route.length > 0) {
      onRouteUpdate?.(route)
    }
  }, [route, onRouteUpdate])

  // Debounced map-matching to snap polyline to roads using OSRM
  useEffect(() => {
    let cancelled = false
    if (route.length > 1) {
      const t = setTimeout(async () => {
        const snapped = await snapToRoads(route)
        if (!cancelled && snapped && snapped.length > 1) {
          setSnappedRoute(snapped)
        }
      }, 800)
      return () => { cancelled = true; clearTimeout(t) }
    } else {
      setSnappedRoute([])
    }
  }, [route])

  // Notify parent about distance changes after render
  useEffect(() => {
    onDistanceUpdate?.(distance)
  }, [distance, onDistanceUpdate])

  // Wire click/tap event to parent without blocking gestures
  useEffect(() => {
    const map = mapRef.current
    if (!map || !onMapTap) return
    
    // Track touch start position to detect taps vs drags
    let touchStartPos: { x: number; y: number } | null = null
    let touchMoved = false
    
    // Handle click events (works on desktop and mobile after touch)
    const clickHandler = (e: any) => {
      // Only trigger if it wasn't a drag
      if (!touchMoved) {
        onMapTap(e)
      }
      touchMoved = false
      touchStartPos = null
    }
    
    // For touch devices, track touch to distinguish tap from drag
    const mapElement = map.getContainer()
    const touchStartHandler = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        touchStartPos = { x: e.touches[0].clientX, y: e.touches[0].clientY }
        touchMoved = false
      }
    }
    
    const touchMoveHandler = (e: TouchEvent) => {
      if (touchStartPos && e.touches.length === 1) {
        const dx = Math.abs(e.touches[0].clientX - touchStartPos.x)
        const dy = Math.abs(e.touches[0].clientY - touchStartPos.y)
        // If moved more than 10px, consider it a drag
        if (dx > 10 || dy > 10) {
          touchMoved = true
        }
      }
    }
    
    const touchEndHandler = (e: TouchEvent) => {
      // If it was a tap (not a drag), trigger the handler
      if (!touchMoved && touchStartPos && e.changedTouches.length > 0) {
        // Create a synthetic event for onMapTap
        const touch = e.changedTouches[0]
        const syntheticEvent = {
          originalEvent: e,
          latlng: map.containerPointToLatLng(map.mouseEventToContainerPoint({
            clientX: touch.clientX,
            clientY: touch.clientY
          } as any))
        }
        onMapTap(syntheticEvent)
      }
      touchMoved = false
      touchStartPos = null
    }
    
    map.on('click', clickHandler)
    
    // Add touch event listeners for better mobile support
    if (mapElement) {
      mapElement.addEventListener('touchstart', touchStartHandler, { passive: true })
      mapElement.addEventListener('touchmove', touchMoveHandler, { passive: true })
      mapElement.addEventListener('touchend', touchEndHandler, { passive: true })
    }
    
    return () => {
      map.off('click', clickHandler)
      if (mapElement) {
        mapElement.removeEventListener('touchstart', touchStartHandler)
        mapElement.removeEventListener('touchmove', touchMoveHandler)
        mapElement.removeEventListener('touchend', touchEndHandler)
      }
    }
  }, [onMapTap])

  // Center on user when requested by parent (centerOnUserKey changes)
  // Nếu chưa có currentLocation, sẽ gọi getCurrentLocation để lấy vị trí trước
  // Không gọi onViewChange để tránh loop với parent
  useEffect(() => {
    if (!centerOnUserKey) return

    // Nếu chưa có vị trí thì thử lấy lại
    if (!currentLocation) {
      console.log('[MapView] centerOnUserKey triggered without currentLocation -> calling getCurrentLocation()')
      getCurrentLocation()
      return
    }

    if (!mapRef.current) return

    try {
      const map = mapRef.current
      console.log('[MapView] Center on user via centerOnUserKey:', currentLocation.latitude, currentLocation.longitude)
      map.setView([currentLocation.latitude, currentLocation.longitude], 16, { animate: true })
    } catch (error) {
      console.warn('[MapView] Error centering on user:', error)
    }
  }, [centerOnUserKey, currentLocation, getCurrentLocation])

  // Emit view changes to parent for sync
  useEffect(() => {
    const map = mapRef.current
    if (!map || !onViewChange) return
    
    try {
      // Check if map is still valid
      if (!map._container || !map._container._leaflet_pos) return
      
    const handler = () => {
        try {
          if (!map || !map._container || !map._container._leaflet_pos) return
      const c = map.getCenter()
      onViewChange({ center: [c.lat, c.lng], zoom: map.getZoom() })
        } catch (error) {
          console.warn('[MapView] Error in moveend handler:', error)
        }
    }
    map.on('moveend', handler)
      return () => {
        try {
          if (map && map.off) {
            map.off('moveend', handler)
          }
        } catch (error) {
          console.warn('[MapView] Error removing moveend handler:', error)
        }
      }
    } catch (error) {
      console.warn('[MapView] Error setting up view change handler:', error)
      return () => {}
    }
  }, [onViewChange])

  return (
    <Box sx={{ height: '100%', width: '100%', position: 'relative', touchAction: 'pan-x pan-y', pointerEvents: 'auto' }}>
      <MapContainer
        center={currentLocation ? [currentLocation.latitude, currentLocation.longitude] : [10.762622, 106.660172]}
        zoom={16}
        style={{ height: '100%', width: '100%', touchAction: 'pan-x pan-y' }}
        ref={(map) => {
          if (map) {
            mapRef.current = map
            // Ensure map is properly initialized
            setTimeout(() => {
              try {
                if (map && map.invalidateSize) {
                  map.invalidateSize()
                }
              } catch (error) {
                console.warn('[MapView] Error invalidating size on mount:', error)
              }
            }, 100)
          } else {
            mapRef.current = null
          }
        }}
        attributionControl={false}
        touchZoom={true}
        dragging={true}
        whenReady={() => {
          // Map is ready, ensure it's properly initialized
          if (mapRef.current) {
            try {
              setTimeout(() => {
                if (mapRef.current && mapRef.current.invalidateSize) {
                  mapRef.current.invalidateSize()
                }
              }, 50)
            } catch (error) {
              console.warn('[MapView] Error in whenReady:', error)
            }
          }
        }}
      >
        {mapStyle === 'standard' ? (
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          />
        ) : (
          <TileLayer
            url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
            attribution='Tiles &copy; Esri — Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community'
          />
        )}

        {/* Start marker */}
        {startLocation && (
          <Marker position={startLocation} icon={startIcon}>
            <Popup>
              <Typography variant="body2">Điểm bắt đầu</Typography>
            </Popup>
          </Marker>
        )}

        {/* Current location marker - luôn hiển thị khi có currentLocation */}
        {currentLocation && (
          <Marker
            key={`current-${currentLocation.latitude}-${currentLocation.longitude}`}
            position={[currentLocation.latitude, currentLocation.longitude]}
            icon={currentLocationIcon}
          >
            <Popup>
              <Stack spacing={1}>
                <Typography variant="body2">Vị trí hiện tại của bạn</Typography>
                <Typography variant="caption" color="textSecondary">
                  Lat: {currentLocation.latitude.toFixed(6)}, Lng: {currentLocation.longitude.toFixed(6)}
                </Typography>
                {currentLocation.speed !== null && currentLocation.speed !== undefined && (
                  <Stack direction="row" alignItems="center" spacing={1}>
                    <Speed fontSize="small" />
                    <Typography variant="caption">
                      {Math.round(currentLocation.speed * 3.6)} km/h
                    </Typography>
                  </Stack>
                )}
                <Typography variant="caption" color="textSecondary">
                  Độ chính xác: {Math.round(currentLocation.accuracy)}m
                </Typography>
              </Stack>
            </Popup>
          </Marker>
        )}

        {/* Route polyline (snapped to roads if available) */}
        {(snappedRoute.length > 1 || route.length > 1) && (
          <Polyline
            positions={snappedRoute.length > 1 ? snappedRoute : route}
            color="#00FFB2"
            weight={4}
            opacity={0.8}
          />
        )}

        {/* End marker (when not running) */}
        {!isRunning && route.length > 0 && (
          <Marker position={route[route.length - 1]} icon={endIcon}>
            <Popup>
              <Typography variant="body2">Điểm kết thúc</Typography>
            </Popup>
          </Marker>
        )}
      </MapContainer>

      {/* GPS Status and Distance Info */}
      <Box
        sx={{
          position: 'absolute',
          top: 8,
          left: 8,
          background: 'rgba(13, 15, 20, 0.8)',
          backdropFilter: 'blur(10px)',
          borderRadius: '8px',
          px: 1.5,
          py: 0.5,
          border: '1px solid rgba(0, 255, 178, 0.3)',
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          gap: 1
        }}
      >
        <Box sx={{
          width: 6,
          height: 6,
          borderRadius: '50%',
          background: currentLocation ? '#00FF7F' : '#FFA94D',
          animation: currentLocation ? 'gpsPulse 2s ease-in-out infinite' : 'gpsSearching 1s ease-in-out infinite',
          '@keyframes gpsPulse': {
            '0%, 100%': { opacity: 1, transform: 'scale(1)' },
            '50%': { opacity: 0.6, transform: 'scale(1.2)' }
          },
          '@keyframes gpsSearching': {
            '0%, 100%': { opacity: 0.4 },
            '50%': { opacity: 1 }
          }
        }} />
        <Typography variant="caption" sx={{ color: '#F0F0F0', fontSize: '10px', fontWeight: 500 }}>
          {currentLocation ? `${distance.toFixed(1)} km` : 'Đang tìm GPS...'}
        </Typography>
      </Box>
    </Box>
  )
}

// Component to handle map updates
// function _MapController({ location }: { location: LocationState | null }) {
//   const map = useMap()
//
//   useEffect(() => {
//     if (location) {
//       map.setView([location.latitude, location.longitude], 16)
//     }
//   }, [location, map])
//
//   return null
// }

export default MapView
