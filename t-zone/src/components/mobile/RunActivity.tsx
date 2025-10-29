import { 
  Box, 
  Container, 
  IconButton, 
  Stack, 
  Typography, 
  Paper, 
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Chip,
  useMediaQuery,
  useTheme,
  Alert,
  Snackbar
} from '@mui/material'
import {
  ArrowBackIosNew,
  Share,
  History,
  PlayArrow,
  LocationOn,
  Speed,
  TrendingUp,
  LocalFireDepartment,
  Close
} from '@mui/icons-material'
import { useNavigate } from 'react-router-dom'
import { useState, useEffect, useRef, useCallback } from 'react'
import { MapView } from './MapView'
import { runningService } from '../../services/runningService'
import { LatLngTuple } from 'leaflet'
import { MapContainer, TileLayer, Polyline } from 'react-leaflet'
import { flushSync } from 'react-dom'
import { auth } from '../../lib/firebase'

// Mock data - giờ sử dụng dữ liệu thực từ GPS và tính toán
const INITIAL_RUN_DATA = {
  pace: '--:--',
  time: '00:00:00',
  distance: '0.00 km',
  heartRate: '-- bpm',
  cadence: '-- spm',
  elevation: '-- m',
  calories: '-- kcal'
}


export function RunActivity() {
  const navigate = useNavigate()
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'))
  
  // State management
  const [isRunning, setIsRunning] = useState(false)
  const [isPaused, setIsPaused] = useState(false)
  const [showSummary, setShowSummary] = useState(false)
  const [runData, setRunData] = useState(INITIAL_RUN_DATA)
  const [currentLocation, setCurrentLocation] = useState<LatLngTuple | null>(null)
  const [currentDistance, setCurrentDistance] = useState(0)
  const [route, setRoute] = useState<LatLngTuple[]>([])
  
  const [sessionId, setSessionId] = useState<string | null>(null)
  
  const [snackbar, setSnackbar] = useState<{
    open: boolean
    message: string
    severity: 'success' | 'error' | 'info' | 'warning'
  }>({ open: false, message: '', severity: 'info' })

  // Refs
  const intervalRef = useRef<number | null>(null)
  const startTimeRef = useRef<number | null>(null)
  const lastAltitudeRef = useRef<number | null>(null)

  // Handle start/stop/pause
  const handleStart = async () => {
    try {
      // Kiểm tra authentication trước
      const user = auth.currentUser
      if (!user) {
        setSnackbar({
          open: true,
          message: 'Vui lòng đăng nhập trước khi bắt đầu chạy bộ.',
          severity: 'warning'
        })
        return
      }

      console.log('Starting run for user:', user.uid)

      // Kiểm tra hỗ trợ Geolocation API
      if (!navigator.geolocation) {
        setSnackbar({
          open: true,
          message: 'Trình duyệt không hỗ trợ GPS. Vui lòng sử dụng thiết bị khác.',
          severity: 'error'
        })
        return
      }

      // Nếu chưa có vị trí, thử lấy vị trí hiện tại trước
      if (!currentLocation) {
        setSnackbar({
          open: true,
          message: 'Đang định vị GPS... Vui lòng đợi một chút.',
          severity: 'info'
        })

        // Thử lấy vị trí hiện tại
        navigator.geolocation.getCurrentPosition(
          (position) => {
            const { latitude, longitude } = position.coords
            const newLocation: LatLngTuple = [latitude, longitude]
            setCurrentLocation(newLocation)

            // Sau khi có vị trí, bắt đầu chạy
            startRunningWithLocation(newLocation)
          },
          (error) => {
            console.error('Error getting current position:', error)
            let errorMessage = 'Không thể định vị GPS. '

            switch (error.code) {
              case error.PERMISSION_DENIED:
                errorMessage += 'Vui lòng cấp quyền truy cập vị trí cho ứng dụng.'
                break
              case error.POSITION_UNAVAILABLE:
                errorMessage += 'Vị trí không khả dụng. Vui lòng thử lại ngoài trời.'
                break
              case error.TIMEOUT:
                errorMessage += 'Định vị GPS quá thời gian. Vui lòng thử lại.'
                break
              default:
                errorMessage += 'Lỗi không xác định. Vui lòng thử lại.'
            }

            setSnackbar({
              open: true,
              message: errorMessage,
              severity: 'error'
            })
          },
          {
            enableHighAccuracy: true,
            timeout: 15000,
            maximumAge: 30000
          }
        )
        return
      }

      // Nếu đã có vị trí, bắt đầu chạy luôn
      startRunningWithLocation(currentLocation)
    } catch (error) {
      console.error('Error starting run:', error)
      setSnackbar({
        open: true,
        message: 'Không thể bắt đầu buổi chạy. Vui lòng thử lại.',
        severity: 'error'
      })
    }
  }

  const startRunningWithLocation = async (location: LatLngTuple) => {
    try {
      // Sử dụng flushSync để đồng bộ hóa các setState calls
      flushSync(() => {
        setIsRunning(true)
        setIsPaused(false)
        const now = Date.now()
        startTimeRef.current = now
      })

      // Khởi tạo session trong Firebase
      const newSessionId = await runningService.startSession(location)
      setSessionId(newSessionId)

      // Bắt đầu đếm thời gian
      startTimer()

      setSnackbar({
        open: true,
        message: 'Bắt đầu chạy bộ! Chúc bạn có buổi chạy tuyệt vời! 🏃‍♂️',
        severity: 'success'
      })
    } catch (error) {
      console.error('Error starting run with location:', error)
      setSnackbar({
        open: true,
        message: 'Không thể bắt đầu buổi chạy. Vui lòng thử lại.',
        severity: 'error'
      })
    }
  }

  const handlePause = () => {
    setIsPaused(!isPaused)
    if (isPaused) {
      startTimer() // Tiếp tục đếm thời gian
    } else {
      stopTimer() // Tạm dừng đếm thời gian
    }
  }

  const handleStop = async () => {
    try {
    setIsRunning(false)
    setIsPaused(false)
      stopTimer()
      // Lưu luôn session vào Firestore khi kết thúc
      if (sessionId) {
        const endLoc: [number, number] | null = currentLocation
          ? [currentLocation[0], currentLocation[1]]
          : route.length > 0
            ? [route[route.length - 1][0], route[route.length - 1][1]]
            : null
        const routePoints = route.map(([lat, lng]) => ({ lat, lng }))
        try {
          await runningService.completeSession(sessionId, endLoc ?? [10.762622, 106.660172], {
            distance: currentDistance,
            route: routePoints,
            calories: Math.round(currentDistance * 60),
          })
          // Sau khi lưu, fetch lại từ Firestore để hiển thị tóm tắt chính xác
          const saved = await runningService.getSession(sessionId)
          setRunData(prev => ({
            ...prev,
            time: saved.duration ? formatTime(saved.duration * 1000) : prev.time,
            distance: `${(saved.distance || 0).toFixed(2)} km`,
            calories: saved.calories ? `${saved.calories} kcal` : prev.calories,
          }))
          if (Array.isArray(saved.route)) {
            const savedRoute: [number, number][] = saved.route.map(p => [p.lat, p.lng])
            setRoute(savedRoute)
          }
          // Đã lưu xong
        } finally {
        }
      }

      setShowSummary(true)
    } catch (error) {
      console.error('Error stopping run:', error)
      setSnackbar({
        open: true,
        message: 'Không thể lưu buổi chạy. Vui lòng thử lại.',
        severity: 'error'
      })
    setShowSummary(true)
    }
  }

  // Timer functions
  const startTimer = () => {
    if (intervalRef.current !== null) return
    intervalRef.current = setInterval(() => {
      const startedAt = startTimeRef.current
      if (startedAt) {
        const elapsed = Date.now() - startedAt
        setRunData(prev => ({
          ...prev,
          time: formatTime(elapsed)
        }))
      }
    }, 1000)
  }

  const stopTimer = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
  }

  // Scroll to top when component mounts
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopTimer()
    }
  }, [])

  // Handle location updates from MapView
  const handleLocationUpdate = useCallback((location: GeolocationPosition) => {
    const { latitude, longitude, speed, altitude } = location.coords
    const newLocation: LatLngTuple = [latitude, longitude]

    setCurrentLocation(newLocation)

    // Tính toán pace dựa trên tốc độ hiện tại (nếu có)
    if (speed && speed > 0) {
      const paceMinutes = (1000 / speed) / 60 // Convert m/s to min/km
        setRunData(prev => ({
          ...prev,
        pace: formatPace(paceMinutes)
      }))

      // Ước tính cadence từ tốc độ (m/s) và bước chân ~0.78m
      const assumedStepLengthMeters = 0.78
      const cadenceSpm = Math.round((speed / assumedStepLengthMeters) * 60)
      setRunData(prev => ({
        ...prev,
        cadence: `${cadenceSpm} spm`
      }))
    }

    // Cập nhật độ cao nếu có từ GPS
    if (typeof altitude === 'number') {
      const roundedAlt = Math.round(altitude)
      // Tính tổng độ cao tăng (đơn giản)
      if (lastAltitudeRef.current !== null) {
        const delta = roundedAlt - lastAltitudeRef.current
        if (delta > 0) {
          // hiển thị độ cao hiện tại (m) – có thể đổi sang gain nếu cần
          setRunData(prev => ({ ...prev, elevation: `${roundedAlt} m` }))
        } else {
          setRunData(prev => ({ ...prev, elevation: `${roundedAlt} m` }))
        }
      } else {
        setRunData(prev => ({ ...prev, elevation: `${roundedAlt} m` }))
      }
      lastAltitudeRef.current = roundedAlt
    }
  }, [])

  // Format pace from minutes per km to MM:SS/km
  const formatPace = (paceMinutes: number): string => {
    if (!paceMinutes || paceMinutes <= 0) return '--:--'

    const minutes = Math.floor(paceMinutes)
    const seconds = Math.floor((paceMinutes - minutes) * 60)

    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
  }

  // Handle distance updates from MapView
  const handleDistanceUpdate = useCallback((distance: number) => {
    setCurrentDistance(distance)
    setRunData(prev => ({
      ...prev,
      distance: `${distance.toFixed(2)} km`
    }))
  }, [])

  // Handle route updates from MapView
  const handleRouteUpdate = useCallback((newRoute: LatLngTuple[]) => {
    setRoute(newRoute)
  }, [])

  // Calculate calories based on distance and estimated MET value for running
  useEffect(() => {
    if (currentDistance > 0) {
      const estimatedCalories = Math.round(currentDistance * 60) // Rough estimate: 60 cal per km
      setRunData(prev => ({
        ...prev,
        calories: `${estimatedCalories} kcal`
      }))
    }
  }, [currentDistance])

  // Reset data when starting new run (đừng reset khi đang hiển thị tóm tắt)
  useEffect(() => {
    if (!isRunning && !isPaused && !showSummary) {
      setRunData(INITIAL_RUN_DATA)
      setCurrentDistance(0)
      setRoute([])
      startTimeRef.current = null
      setSessionId(null)
    }
  }, [isRunning, isPaused, showSummary])

  const formatTime = (ms: number) => {
    const seconds = Math.floor(ms / 1000)
    const minutes = Math.floor(seconds / 60)
    const hours = Math.floor(minutes / 60)
    return `${hours.toString().padStart(2, '0')}:${(minutes % 60).toString().padStart(2, '0')}:${(seconds % 60).toString().padStart(2, '0')}`
  }

  return (
    <Box sx={{ 
      minHeight: '100vh', 
      width: '100vw',
      bgcolor: '#0D0F14',
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      overflow: 'hidden',
      '&::before': {
        content: '""',
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'radial-gradient(circle at 30% 20%, rgba(0, 255, 178, 0.08) 0%, transparent 50%), radial-gradient(circle at 70% 80%, rgba(0, 255, 198, 0.05) 0%, transparent 50%)',
        pointerEvents: 'none',
        zIndex: 0
      }
    }}>
      {/* Header */}
      <Stack 
        direction="row" 
        alignItems="center" 
        spacing={2} 
        sx={{ 
          p: 2, 
          position: 'relative',
          zIndex: 1,
          background: 'rgba(13, 15, 20, 0.9)',
          backdropFilter: 'blur(30px)',
          borderBottom: '1px solid rgba(0, 255, 178, 0.1)',
          width: '100%'
        }}
      >
        <IconButton 
          onClick={() => navigate(-1)}
          sx={{
            color: '#F0F0F0',
            '&:hover': {
              background: 'rgba(0, 255, 178, 0.1)',
              boxShadow: '0 0 12px rgba(0, 255, 178, 0.3)'
            }
          }}
        >
          <ArrowBackIosNew fontSize="small" />
        </IconButton>
        <Typography 
          variant="h5" 
          sx={{ 
            flex: 1, 
            fontWeight: 700,
            fontFamily: 'Poppins, Inter, sans-serif',
            background: 'linear-gradient(135deg, #F0F0F0, rgba(240, 240, 240, 0.8))',
            backgroundClip: 'text',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}
        >
          🏃 Chạy bộ
        </Typography>
        <IconButton 
          sx={{
            color: '#F0F0F0',
            '&:hover': {
              background: 'rgba(0, 255, 178, 0.1)',
              boxShadow: '0 0 12px rgba(0, 255, 178, 0.3)'
            }
          }}
        >
          <Share />
        </IconButton>
        <IconButton 
          onClick={() => navigate('/runhistory')}
          sx={{
            color: '#F0F0F0',
            '&:hover': {
              background: 'rgba(0, 255, 178, 0.1)',
              boxShadow: '0 0 12px rgba(0, 255, 178, 0.3)'
            }
          }}
        >
          <History/>
        </IconButton>
      </Stack>

      <Container maxWidth={false} sx={{ px: 2, py: 2, position: 'relative', zIndex: 1, height: 'calc(100vh - 80px)', overflow: 'auto', pb: 4 }}>
        {/* Main Stats Card with Progress Ring */}
        <Paper 
          elevation={0}
          sx={{ 
            p: 3, 
            mb: 3, 
            borderRadius: '28px',
            background: 'rgba(13, 15, 20, 0.6)',
            backdropFilter: 'blur(30px)',
            border: '1px solid rgba(0, 255, 178, 0.3)',
            position: 'relative',
            overflow: 'hidden',
            '&::before': {
              content: '""',
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: isRunning ? 'conic-gradient(from 0deg, rgba(0, 255, 178, 0.3), rgba(0, 255, 178, 0.1), rgba(0, 255, 178, 0.3))' : 'none',
              borderRadius: '28px',
              padding: '2px',
              mask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
              maskComposite: 'xor',
              WebkitMaskComposite: 'xor',
              animation: isRunning ? 'progressRing 2s linear infinite' : 'none',
              '@keyframes progressRing': {
                '0%': { transform: 'rotate(0deg)' },
                '100%': { transform: 'rotate(360deg)' }
              }
            }
          }}
        >
          <Stack spacing={3}>
            {/* First Row - Time & Distance */}
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Stack alignItems="flex-start" spacing={1} sx={{ flex: 1 }}>
                <Stack direction="row" alignItems="center" spacing={1}>
                  <Box sx={{
                    width: 32,
                    height: 32,
                    borderRadius: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: 'rgba(0, 255, 178, 0.15)',
                    border: '1px solid rgba(0, 255, 178, 0.3)',
                  }}>
                    <Speed sx={{ fontSize: 18, color: '#00FFB2' }} />
                  </Box>
                  <Typography 
                    variant="caption" 
                    sx={{ 
                      color: 'rgba(240, 240, 240, 0.7)', 
                      fontSize: '12px',
                      fontFamily: 'Poppins, Inter, sans-serif',
                      fontWeight: 500
                    }}
                  >
                    ⏱️ Thời gian
                  </Typography>
                </Stack>
                <Typography 
                  variant="h4" 
                  sx={{ 
                    fontWeight: 700,
                    fontSize: '30px',
                    fontFamily: 'Poppins, Inter, sans-serif',
                    color: '#F0F0F0',
                    textShadow: '0 0 20px rgba(0, 255, 178, 0.3)',
                    animation: isRunning ? 'numberGlow 2s ease-in-out infinite' : 'none',
                    '@keyframes numberGlow': {
                      '0%, 100%': { textShadow: '0 0 20px rgba(0, 255, 178, 0.3)' },
                      '50%': { textShadow: '0 0 30px rgba(0, 255, 178, 0.6)' }
                    }
                  }}
                >
                  {runData.time}
                </Typography>
              </Stack>
              
              <Stack alignItems="flex-end" spacing={1} sx={{ flex: 1 }}>
                <Stack direction="row" alignItems="center" spacing={1}>
                  <Typography 
                    variant="caption" 
                    sx={{ 
                      color: 'rgba(240, 240, 240, 0.7)', 
                      fontSize: '12px',
                      fontFamily: 'Poppins, Inter, sans-serif',
                      fontWeight: 500
                    }}
                  >
                    📍 Quãng đường
                  </Typography>
                  <Box sx={{
                    width: 32,
                    height: 32,
                    borderRadius: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: 'rgba(0, 255, 198, 0.15)',
                    border: '1px solid rgba(0, 255, 198, 0.3)',
                  }}>
                    <LocationOn sx={{ fontSize: 18, color: '#00FFC6' }} />
                  </Box>
                </Stack>
                <Typography 
                  variant="h5" 
                  sx={{ 
                    fontWeight: 700,
                    fontSize: '26px',
                    fontFamily: 'Poppins, Inter, sans-serif',
                    color: '#00FFC6',
                    textShadow: '0 0 15px rgba(0, 255, 198, 0.4)'
                  }}
                >
                  {runData.distance}
                </Typography>
              </Stack>
            </Stack>
            
            {/* Second Row - Pace & Heart Rate */}
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Stack alignItems="flex-start" spacing={1} sx={{ flex: 1 }}>
                <Stack direction="row" alignItems="center" spacing={1}>
                  <Box sx={{
                    width: 32,
                    height: 32,
                    borderRadius: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: 'rgba(91, 192, 235, 0.15)',
                    border: '1px solid rgba(91, 192, 235, 0.3)',
                  }}>
                    <Speed sx={{ fontSize: 18, color: '#5BC0EB' }} />
                  </Box>
                  <Typography 
                    variant="caption" 
                    sx={{ 
                      color: 'rgba(240, 240, 240, 0.7)', 
                      fontSize: '12px',
                      fontFamily: 'Poppins, Inter, sans-serif',
                      fontWeight: 500
                    }}
                  >
                    🕓 Pace
                  </Typography>
                </Stack>
                <Typography 
                  variant="h5" 
                  sx={{ 
                    fontWeight: 700,
                    fontSize: '24px',
                    fontFamily: 'Poppins, Inter, sans-serif',
                    color: '#5BC0EB',
                    textShadow: '0 0 15px rgba(91, 192, 235, 0.4)'
                  }}
                >
                  {runData.pace}
                </Typography>
              </Stack>
              
              <Stack alignItems="flex-end" spacing={1} sx={{ flex: 1 }}>
                <Stack direction="row" alignItems="center" spacing={1}>
                  <Typography 
                    variant="caption" 
                    sx={{ 
                      color: 'rgba(240, 240, 240, 0.7)', 
                      fontSize: '12px',
                      fontFamily: 'Poppins, Inter, sans-serif',
                      fontWeight: 500
                    }}
                  >
                    ❤️ Nhịp tim
                  </Typography>
                  <Box sx={{
                    width: 32,
                    height: 32,
                    borderRadius: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: 'rgba(255, 85, 85, 0.15)',
                    border: '1px solid rgba(255, 85, 85, 0.3)',
                    animation: isRunning ? 'heartbeat 1.5s ease-in-out infinite' : 'none',
                    '@keyframes heartbeat': {
                      '0%, 100%': { transform: 'scale(1)' },
                      '50%': { transform: 'scale(1.1)' }
                    }
                  }}>
                    <TrendingUp sx={{ fontSize: 18, color: '#FF5555' }} />
                  </Box>
                </Stack>
                <Typography 
                  variant="h5" 
                  sx={{ 
                    fontWeight: 700,
                    fontSize: '24px',
                    fontFamily: 'Poppins, Inter, sans-serif',
                    color: '#FF5555',
                    textShadow: '0 0 15px rgba(255, 85, 85, 0.4)',
                    animation: isRunning ? 'heartbeat 1.5s ease-in-out infinite' : 'none',
                    '@keyframes heartbeat': {
                      '0%, 100%': { transform: 'scale(1)' },
                      '50%': { transform: 'scale(1.05)' }
                    }
                  }}
                >
                  {runData.heartRate}
                </Typography>
              </Stack>
            </Stack>
          </Stack>
        </Paper>

        {/* MapView Component - chiếm toàn bộ không gian */}
        <Paper 
          elevation={0}
          sx={{ 
            height: isMobile ? '45vh' : '380px',
            borderRadius: '28px', 
            mb: 3, 
            position: 'relative',
            overflow: 'hidden',
            background: 'rgba(13, 15, 20, 0.6)',
            backdropFilter: 'blur(30px)',
            border: '1px solid rgba(0, 255, 178, 0.2)',
            transition: 'all 0.3s ease',
            '&:hover': {
              border: '1px solid rgba(0, 255, 178, 0.4)',
              boxShadow: '0 8px 32px rgba(0, 255, 178, 0.15)'
            }
          }}
        >
          <MapView
            isRunning={isRunning}
            onLocationUpdate={handleLocationUpdate}
            onDistanceUpdate={handleDistanceUpdate}
            onRouteUpdate={handleRouteUpdate}
          />

          {/* Firebase Test Button - moved to top left */}
          <IconButton
            sx={{
              position: 'absolute',
              top: 8,
              left: 8,
              background: 'rgba(13, 15, 20, 0.8)',
              backdropFilter: 'blur(20px)',
              border: '1px solid rgba(255, 85, 85, 0.5)',
              color: '#FF5555',
              width: 32,
              height: 32,
              '&:hover': {
                background: 'rgba(255, 85, 85, 0.1)',
                boxShadow: '0 0 12px rgba(255, 85, 85, 0.3)'
              },
              zIndex: 1000
            }}
            size="small"
            onClick={async () => {
              try {
                const user = auth.currentUser
                if (!user) {
                  setSnackbar({
                    open: true,
                    message: 'Vui lòng đăng nhập trước khi test Firebase.',
                    severity: 'warning'
                  })
                  return
                }

                setSnackbar({
                  open: true,
                  message: 'Đang test Firebase permissions...',
                  severity: 'info'
                })

                await runningService.startSession([10.762622, 106.660172])

                setSnackbar({
                  open: true,
                  message: '✅ Firebase hoạt động bình thường! Bạn có thể bắt đầu chạy bộ.',
                  severity: 'success'
                })
              } catch (error) {
                console.error('Firebase test error:', error)
                const errorMessage = error instanceof Error ? error.message : String(error)
                setSnackbar({
                  open: true,
                  message: `❌ Firebase lỗi: ${errorMessage}. Kiểm tra console để xem chi tiết.`,
                  severity: 'error'
                })
              }
            }}
            title="Test Firebase Connection"
          >
            <span style={{ fontSize: '16px', fontWeight: 'bold' }}>🔥</span>
          </IconButton>

          {/* Enhanced GPS Status - moved to top center */}
          <Box
                  sx={{
              position: 'absolute',
              top: 8,
              left: '50%',
              transform: 'translateX(-50%)',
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
              {currentLocation ? 'GPS hoạt động' : 'Đang kết nối GPS...'}
            </Typography>
          </Box>

          {/* User Status Indicator */}
          <Box
            sx={{
              position: 'absolute',
              bottom: 8,
              right: 8,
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
              background: auth.currentUser ? '#00FF7F' : '#FFA94D',
              animation: auth.currentUser ? 'authPulse 2s ease-in-out infinite' : 'authSearching 1s ease-in-out infinite',
              '@keyframes authPulse': {
                '0%, 100%': { opacity: 1, transform: 'scale(1)' },
                '50%': { opacity: 0.6, transform: 'scale(1.2)' }
              },
              '@keyframes authSearching': {
                '0%, 100%': { opacity: 0.4 },
                '50%': { opacity: 1 }
              }
            }} />
            <Typography variant="caption" sx={{ color: '#F0F0F0', fontSize: '10px', fontWeight: 500 }}>
              {auth.currentUser ? `👤 ${auth.currentUser.email?.split('@')[0] || 'User'}` : 'Chưa đăng nhập'}
            </Typography>
          </Box>
        </Paper>

        {/* Center Control Button */}
        <Stack alignItems="center" sx={{ mb: 2 }}>
          <Box
            sx={{
              width: 200,
              height: 60,
              borderRadius: '30px',
              background: !isRunning 
                ? 'linear-gradient(135deg, #00FF7F, #00DFA2)' 
                : isPaused 
                  ? 'linear-gradient(135deg, #FFA94D, #FFB366)'
                  : 'linear-gradient(135deg, #00FF7F, #00DFA2)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
              boxShadow: isRunning && !isPaused 
                ? '0 0 40px rgba(0, 255, 127, 0.6), 0 0 80px rgba(0, 255, 127, 0.3)' 
                : '0 8px 32px rgba(0, 0, 0, 0.4)',
              animation: isRunning && !isPaused ? 'pulseGlow 2s ease-in-out infinite' : 'none',
              '&:hover': {
                transform: 'scale(1.05)',
                boxShadow: isRunning && !isPaused 
                  ? '0 0 50px rgba(0, 255, 127, 0.8), 0 0 100px rgba(0, 255, 127, 0.4)' 
                  : '0 12px 40px rgba(0, 0, 0, 0.5)'
              },
              '&:active': {
                transform: 'scale(0.95)'
              },
              '@keyframes pulseGlow': {
                '0%': { 
                  transform: 'scale(1)', 
                  boxShadow: '0 0 40px rgba(0, 255, 127, 0.6), 0 0 80px rgba(0, 255, 127, 0.3)' 
                },
                '50%': { 
                  transform: 'scale(1.05)', 
                  boxShadow: '0 0 60px rgba(0, 255, 127, 0.8), 0 0 120px rgba(0, 255, 127, 0.5)' 
                },
                '100%': { 
                  transform: 'scale(1)', 
                  boxShadow: '0 0 40px rgba(0, 255, 127, 0.6), 0 0 80px rgba(0, 255, 127, 0.3)' 
                }
              }
            }}
            onClick={!isRunning ? handleStart : (isPaused ? handlePause : handlePause)}
          >
             <Typography
               sx={{
                 fontSize: '18px',
                 fontWeight: 700,
                 color: 'white',
                 fontFamily: 'Poppins, Inter, sans-serif',
                 textShadow: '0 0 8px rgba(255, 255, 255, 0.3)',
                 letterSpacing: '1px'
               }}
             >
               {!isRunning ? 'BẮT ĐẦU' : isPaused ? 'TIẾP TỤC' : 'TẠM DỪNG'}
             </Typography>
          </Box>
          
          {isRunning && !isPaused && (
            <Chip 
              label="LIVE" 
              sx={{ 
                mt: 2,
                background: 'linear-gradient(135deg, #00FF7F, #00FFB2)',
                color: 'white',
                fontWeight: 700,
                fontSize: '12px',
                fontFamily: 'Poppins, Inter, sans-serif',
                animation: 'liveBlink 1.5s ease-in-out infinite',
                boxShadow: '0 4px 16px rgba(0, 255, 127, 0.4)',
                '@keyframes liveBlink': {
                  '0%, 100%': { opacity: 1, transform: 'scale(1)' },
                  '50%': { opacity: 0.7, transform: 'scale(1.05)' }
                }
              }}
            />
          )}
        </Stack>

        {/* Live Stats Panel */}
        {isRunning && (
          <Paper 
            elevation={0}
            sx={{ 
              p: 2.5, 
              borderRadius: '28px', 
              mb: 2,
              background: 'rgba(13, 15, 20, 0.6)',
              backdropFilter: 'blur(30px)',
              border: '1px solid rgba(0, 255, 178, 0.2)'
            }}
          >
            <Typography 
              variant="h6" 
              sx={{ 
                mb: 2,
                color: '#F0F0F0',
                fontFamily: 'Poppins, Inter, sans-serif',
                fontWeight: 600,
                textAlign: 'center'
              }}
            >
              📊 Thống kê trực tiếp
            </Typography>
            <Stack direction="row" spacing={2} sx={{ overflowX: 'auto', pb: 1 }}>
              <Paper 
                elevation={0}
                sx={{ 
                  p: 2, 
                  minWidth: 100, 
                  textAlign: 'center', 
                  background: 'rgba(0, 255, 178, 0.1)',
                  borderRadius: '16px',
                  border: '1px solid rgba(0, 255, 178, 0.2)',
                  transition: 'all 0.3s ease',
                  '&:hover': {
                    border: '1px solid rgba(0, 255, 178, 0.4)',
                    boxShadow: '0 4px 16px rgba(0, 255, 178, 0.2)'
                  }
                }}
              >
                <Speed sx={{ fontSize: 24, color: '#00FFB2', mb: 1 }} />
                <Typography 
                  variant="h6" 
                  sx={{ 
                    color: '#F0F0F0',
                    fontFamily: 'Poppins, Inter, sans-serif',
                    fontWeight: 700,
                    mb: 0.5
                  }}
                >
                  {runData.cadence}
                </Typography>
                <Typography 
                  variant="caption" 
                  sx={{ 
                    color: 'rgba(240, 240, 240, 0.7)',
                    fontFamily: 'Poppins, Inter, sans-serif',
                    fontSize: '11px'
                  }}
                >
                  Cadence
                </Typography>
              </Paper>
              
              <Paper 
                elevation={0}
                sx={{ 
                  p: 2, 
                  minWidth: 100, 
                  textAlign: 'center', 
                  background: 'rgba(91, 192, 235, 0.1)',
                  borderRadius: '16px',
                  border: '1px solid rgba(91, 192, 235, 0.2)',
                  transition: 'all 0.3s ease',
                  '&:hover': {
                    border: '1px solid rgba(91, 192, 235, 0.4)',
                    boxShadow: '0 4px 16px rgba(91, 192, 235, 0.2)'
                  }
                }}
              >
                <TrendingUp sx={{ fontSize: 24, color: '#5BC0EB', mb: 1 }} />
                <Typography 
                  variant="h6" 
                  sx={{ 
                    color: '#F0F0F0',
                    fontFamily: 'Poppins, Inter, sans-serif',
                    fontWeight: 700,
                    mb: 0.5
                  }}
                >
                  {runData.elevation}
                </Typography>
                <Typography 
                  variant="caption" 
                  sx={{ 
                    color: 'rgba(240, 240, 240, 0.7)',
                    fontFamily: 'Poppins, Inter, sans-serif',
                    fontSize: '11px'
                  }}
                >
                  Độ cao
                </Typography>
              </Paper>
              
              <Paper 
                elevation={0}
                sx={{ 
                  p: 2, 
                  minWidth: 100, 
                  textAlign: 'center', 
                  background: 'rgba(255, 85, 85, 0.1)',
                  borderRadius: '16px',
                  border: '1px solid rgba(255, 85, 85, 0.2)',
                  transition: 'all 0.3s ease',
                  '&:hover': {
                    border: '1px solid rgba(255, 85, 85, 0.4)',
                    boxShadow: '0 4px 16px rgba(255, 85, 85, 0.2)'
                  }
                }}
              >
                <LocalFireDepartment sx={{ fontSize: 24, color: '#FF5555', mb: 1 }} />
                <Typography 
                  variant="h6" 
                  sx={{ 
                    color: '#F0F0F0',
                    fontFamily: 'Poppins, Inter, sans-serif',
                    fontWeight: 700,
                    mb: 0.5
                  }}
                >
                  {runData.calories}
                </Typography>
                <Typography 
                  variant="caption" 
                  sx={{ 
                    color: 'rgba(240, 240, 240, 0.7)',
                    fontFamily: 'Poppins, Inter, sans-serif',
                    fontSize: '11px'
                  }}
                >
                  Calo
                </Typography>
              </Paper>
            </Stack>
          </Paper>
        )}

        {/* Bottom Controls - Only show when paused */}
        {isPaused && (
          <Stack direction="row" spacing={3} sx={{ mb: 2 }}>
            <Button
              variant="contained"
              startIcon={<PlayArrow />}
              onClick={handlePause}
              sx={{ 
                flex: 1,
                py: 1.5,
                borderRadius: '20px',
                background: 'linear-gradient(135deg, #00FF7F, #00DFA2)',
                fontWeight: 700,
                fontSize: '16px',
                textTransform: 'none',
                fontFamily: 'Poppins, Inter, sans-serif',
                boxShadow: '0 8px 24px rgba(0, 255, 127, 0.4)',
                '&:hover': {
                  background: 'linear-gradient(135deg, #00E66B, #00C88A)',
                  boxShadow: '0 12px 32px rgba(0, 255, 127, 0.6)',
                  transform: 'translateY(-2px)'
                },
                transition: 'all 0.3s ease'
              }}
            >
              Tiếp tục
            </Button>
            <Button
              variant="contained"
              startIcon={<Close />}
              onClick={handleStop}
              sx={{ 
                flex: 1,
                py: 1.5,
                borderRadius: '20px',
                background: 'linear-gradient(135deg, #FF5555, #FF7777)',
                fontWeight: 700,
                fontSize: '16px',
                textTransform: 'none',
                fontFamily: 'Poppins, Inter, sans-serif',
                boxShadow: '0 8px 24px rgba(255, 85, 85, 0.4)',
                '&:hover': {
                  background: 'linear-gradient(135deg, #E64444, #E66666)',
                  boxShadow: '0 12px 32px rgba(255, 85, 85, 0.6)',
                  transform: 'translateY(-2px)'
                },
                transition: 'all 0.3s ease'
              }}
            >
              Kết thúc
            </Button>
          </Stack>
        )}
      </Container>

      {/* Summary Modal */}
      <Dialog 
        open={showSummary} 
        onClose={() => setShowSummary(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{ 
          sx: { 
            borderRadius: '28px',
            background: 'rgba(13, 15, 20, 0.95)',
            backdropFilter: 'blur(30px)',
            border: '1px solid rgba(0, 255, 178, 0.3)',
            boxShadow: '0 20px 60px rgba(0, 0, 0, 0.5)'
          } 
        }}
      >
        <DialogTitle sx={{ 
          color: '#F0F0F0',
          fontFamily: 'Poppins, Inter, sans-serif',
          fontWeight: 700,
          fontSize: '20px',
          textAlign: 'center',
          background: 'linear-gradient(135deg, #F0F0F0, rgba(240, 240, 240, 0.8))',
          backgroundClip: 'text',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent'
        }}>
          🏃‍♂️ Tóm tắt buổi chạy
        </DialogTitle>
        <DialogContent>
          <Stack spacing={3} sx={{ mt: 2 }}>
            {/* Main Stats Grid */}
            <Stack direction="row" spacing={2}>
              <Stack alignItems="center" sx={{ flex: 1 }}>
                <Typography 
                  variant="caption" 
                  sx={{ 
                    color: 'rgba(240, 240, 240, 0.7)',
                    fontFamily: 'Poppins, Inter, sans-serif',
                    fontSize: '12px',
                    mb: 1
                  }}
                >
                  ⏱️ Thời gian
                </Typography>
                <Typography 
                  variant="h5" 
                  sx={{ 
                    fontWeight: 700,
                    color: '#F0F0F0',
                    fontFamily: 'Poppins, Inter, sans-serif',
                    textShadow: '0 0 15px rgba(0, 255, 178, 0.3)'
                  }}
                >
                  {runData.time}
                </Typography>
              </Stack>
              <Stack alignItems="center" sx={{ flex: 1 }}>
                <Typography 
                  variant="caption" 
                  sx={{ 
                    color: 'rgba(240, 240, 240, 0.7)',
                    fontFamily: 'Poppins, Inter, sans-serif',
                    fontSize: '12px',
                    mb: 1
                  }}
                >
                  📍 Quãng đường
                </Typography>
                <Typography 
                  variant="h5" 
                  sx={{ 
                    fontWeight: 700,
                    color: '#00FFC6',
                    fontFamily: 'Poppins, Inter, sans-serif',
                    textShadow: '0 0 15px rgba(0, 255, 198, 0.4)'
                  }}
                >
                  {currentDistance > 0 ? `${currentDistance.toFixed(2)} km` : runData.distance}
                </Typography>
              </Stack>
            </Stack>
            
            <Stack direction="row" spacing={2}>
              <Stack alignItems="center" sx={{ flex: 1 }}>
                <Typography 
                  variant="caption" 
                  sx={{ 
                    color: 'rgba(240, 240, 240, 0.7)',
                    fontFamily: 'Poppins, Inter, sans-serif',
                    fontSize: '12px',
                    mb: 1
                  }}
                >
                  🕓 Pace
                </Typography>
                <Typography 
                  variant="h5" 
                  sx={{ 
                    fontWeight: 700,
                    color: '#5BC0EB',
                    fontFamily: 'Poppins, Inter, sans-serif',
                    textShadow: '0 0 15px rgba(91, 192, 235, 0.4)'
                  }}
                >
                  {runData.pace}
                </Typography>
              </Stack>
              <Stack alignItems="center" sx={{ flex: 1 }}>
                <Typography 
                  variant="caption" 
                  sx={{ 
                    color: 'rgba(240, 240, 240, 0.7)',
                    fontFamily: 'Poppins, Inter, sans-serif',
                    fontSize: '12px',
                    mb: 1
                  }}
                >
                  🔥 Calo
                </Typography>
                <Typography 
                  variant="h5" 
                  sx={{ 
                    fontWeight: 700,
                    color: '#FF5555',
                    fontFamily: 'Poppins, Inter, sans-serif',
                    textShadow: '0 0 15px rgba(255, 85, 85, 0.4)'
                  }}
                >
                  {runData.calories}
                </Typography>
              </Stack>
            </Stack>

            {/* Additional Stats */}
            <Paper 
              elevation={0}
              sx={{ 
                p: 2.5, 
                borderRadius: '20px',
                background: 'rgba(0, 255, 178, 0.05)',
                border: '1px solid rgba(0, 255, 178, 0.2)'
              }}
            >
              <Stack direction="row" justifyContent="space-between" sx={{ mb: 2 }}>
                <Typography 
                  variant="body2"
                  sx={{ 
                    color: 'rgba(240, 240, 240, 0.8)',
                    fontFamily: 'Poppins, Inter, sans-serif',
                    fontWeight: 500
                  }}
                >
                  🔥 Calo đốt cháy:
                </Typography>
                <Typography 
                  variant="body2" 
                  sx={{ 
                    fontWeight: 700,
                    color: '#FF5555',
                    fontFamily: 'Poppins, Inter, sans-serif'
                  }}
                >
                  {runData.calories}
                </Typography>
              </Stack>
              <Stack direction="row" justifyContent="space-between">
                <Typography 
                  variant="body2"
                  sx={{ 
                    color: 'rgba(240, 240, 240, 0.8)',
                    fontFamily: 'Poppins, Inter, sans-serif',
                    fontWeight: 500
                  }}
                >
                  🏃‍♂️ Cadence:
                </Typography>
                <Typography 
                  variant="body2" 
                  sx={{ 
                    fontWeight: 700,
                    color: '#00FFB2',
                    fontFamily: 'Poppins, Inter, sans-serif'
                  }}
                >
                  {runData.cadence}
                </Typography>
              </Stack>
            </Paper>
            
            {/* Route Map */}
            <Paper 
              elevation={0}
              sx={{ 
                p: 3, 
                borderRadius: '20px', 
                background: 'rgba(13, 15, 20, 0.6)',
                backdropFilter: 'blur(20px)',
                border: '1px solid rgba(0, 255, 178, 0.2)',
                textAlign: 'center',
                minHeight: '200px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              {route.length > 0 ? (
                <Box sx={{ width: '100%', height: '150px' }}>
                  <MapContainer
                    center={route[0] || [10.762622, 106.660172]}
                    zoom={15}
                    style={{ height: '100%', width: '100%', borderRadius: '12px' }}
                    zoomControl={false}
                    scrollWheelZoom={false}
                    doubleClickZoom={false}
                    dragging={false}
                  >
                    <TileLayer
                      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    />
                    {route.length >= 1 && (
                      <Polyline
                        positions={route}
                        pathOptions={{
                          color: "#00FFB2",
                          weight: 3,
                          opacity: 0.8
                        }}
                      />
                    )}
                  </MapContainer>
                </Box>
              ) : (
                <>
              <LocationOn sx={{ 
                fontSize: 48, 
                color: '#00FFB2', 
                opacity: 0.6, 
                mb: 2,
                filter: 'drop-shadow(0 0 15px rgba(0, 255, 178, 0.3))'
              }} />
              <Typography 
                variant="body1"
                sx={{ 
                  color: 'rgba(240, 240, 240, 0.7)',
                  fontFamily: 'Poppins, Inter, sans-serif',
                  fontWeight: 500
                }}
              >
                    🗺️ Tuyến đường chạy bộ
              </Typography>
                  <Typography
                    variant="body2"
                    sx={{
                      color: 'rgba(240, 240, 240, 0.5)',
                      fontFamily: 'Poppins, Inter, sans-serif',
                      mt: 1
                    }}
                  >
                    {route.length > 0 ? `${route.length} điểm được ghi lại` : 'Không có dữ liệu tuyến đường'}
                  </Typography>
                </>
              )}
            </Paper>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 3, gap: 2 }}>
          <Button 
            variant="contained"
            onClick={() => setShowSummary(false)}
            sx={{
              py: 1.5,
              px: 3,
              borderRadius: '16px',
              background: 'linear-gradient(135deg, #00FF7F, #00DFA2)',
              fontWeight: 700,
              fontSize: '14px',
              textTransform: 'none',
              fontFamily: 'Poppins, Inter, sans-serif',
              boxShadow: '0 8px 24px rgba(0, 255, 127, 0.4)',
              '&:hover': {
                background: 'linear-gradient(135deg, #00E66B, #00C88A)',
                boxShadow: '0 12px 32px rgba(0, 255, 127, 0.6)',
                transform: 'translateY(-2px)'
              },
              transition: 'all 0.3s ease'
            }}
          >
            Đồng ý
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar for notifications */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar(prev => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          onClose={() => setSnackbar(prev => ({ ...prev, open: false }))}
          severity={snackbar.severity}
          variant="filled"
          sx={{
            background: snackbar.severity === 'success'
              ? 'linear-gradient(135deg, #00FF7F, #00DFA2)'
              : snackbar.severity === 'error'
                ? 'linear-gradient(135deg, #FF5555, #FF7777)'
                : snackbar.severity === 'warning'
                  ? 'linear-gradient(135deg, #FFA94D, #FFB366)'
                  : 'linear-gradient(135deg, #00BFFF, #0099CC)',
            color: 'white',
            fontWeight: 600,
            borderRadius: '12px',
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)',
            '& .MuiAlert-icon': {
              color: 'white'
            }
          }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  )
}
