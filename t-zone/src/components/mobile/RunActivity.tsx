import { 
  Box, 
  Container, 
  IconButton, 
  Stack, 
  Typography, 
  Paper, 
  Button,
  Alert,
  Snackbar,
  Menu,
  MenuItem
} from '@mui/material'
import { Remove, Add, KeyboardArrowDown, DirectionsRun, PlaceOutlined, QueueMusic, Close, Layers, MyLocation, ArrowBack, History } from '@mui/icons-material'
// icons removed in simplified UI
import { useState, useEffect, useRef, useCallback, type ChangeEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { MapView } from './MapView'
import { RunDashboard } from './RunDashboard'
import { runningService } from '../../services/runningService'
import firebaseService from '../../services/firebaseService'
import { LatLngTuple } from 'leaflet'
// No inline map preview here; MapView handles the map
import { flushSync } from 'react-dom'
import { auth } from '../../lib/firebase'
import { useUserData } from '../../services/userData'
import { updateAllUserPlansProgress } from '../../services/planProgressService'
import { playCelebrationSound, getRandomCongratulation, speakCongratulation, loadVoices, generateAICongratulation } from '../../utils/soundUtils'

// No detailed stat placeholders in simplified UI


export function RunActivity() {
  const { username } = useUserData() // Lấy username để lưu XP đúng document
  const navigate = useNavigate()
  const CALORIES_PER_KM = 60 // ước tính: 1 km ~ 60 kcal
  
  // State management
  const [isRunning, setIsRunning] = useState(false)
  const [isPaused, setIsPaused] = useState(false)
  // simplified main screen does not show summary or detailed stats
  const [currentLocation, setCurrentLocation] = useState<LatLngTuple | null>(null)
  
  const [goalKm, setGoalKm] = useState<number>(2.75)
  const [goalAnchorEl, setGoalAnchorEl] = useState<null | HTMLElement>(null)
  const [goalType, setGoalType] = useState<'distance' | 'time' | 'calories'>('distance')
  const [activityType, setActivityType] = useState<'run' | 'walk'>('run')
  const [activityAnchorEl, setActivityAnchorEl] = useState<null | HTMLElement>(null)
  const [musicAnchorEl, setMusicAnchorEl] = useState<null | HTMLElement>(null)
  const [selectedMusic, setSelectedMusic] = useState<string>('Chọn nhạc')
  const localMusicInputRef = useRef<HTMLInputElement>(null)

  const [mapExpanded, setMapExpanded] = useState(false)
  const [canCloseMap, setCanCloseMap] = useState(false)
  const [centerKey, setCenterKey] = useState(0)
  const [mapStyle, setMapStyle] = useState<'standard'|'satellite'>('standard')
  const [syncedCenter, setSyncedCenter] = useState<LatLngTuple | null>(null)
  const [syncedZoom, setSyncedZoom] = useState<number>(16)
  const [distanceKm, setDistanceKm] = useState<number>(0)
  const [elapsedSec, setElapsedSec] = useState<number>(0)
  const [sessionId, setSessionId] = useState<string | null>(null)
  
  // session id not displayed on main screen
  
  const [snackbar, setSnackbar] = useState<{
    open: boolean
    message: string
    severity: 'success' | 'error' | 'info' | 'warning'
  }>({ open: false, message: '', severity: 'info' })

  // Refs
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const startTimeRef = useRef<number | null>(null)
  const lastAltitudeRef = useRef<number | null>(null)
  const lastSyncRef = useRef<number>(0)
  const accumulatedSecRef = useRef<number>(0)

  const handleOpenMusicApp = (app: 'spotify' | 'ytmusic' | 'apple' | 'zing') => {
    const mapping: Record<typeof app, { label: string; url: string }> = {
      spotify: { label: 'Spotify', url: 'https://open.spotify.com/' },
      ytmusic: { label: 'YouTube Music', url: 'https://music.youtube.com/' },
      apple: { label: 'Apple Music', url: 'https://music.apple.com/' },
      zing: { label: 'Zing MP3', url: 'https://zingmp3.vn/' }
    }
    const entry = mapping[app]
    setSelectedMusic(entry.label)
    window.open(entry.url, '_blank', 'noopener,noreferrer')
    setMusicAnchorEl(null)
  }

  const handleLocalMusicSelect = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      setSelectedMusic(file.name)
    }
    setMusicAnchorEl(null)
    if (event.target) {
      event.target.value = ''
    }
  }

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

            setSnackbar({ open: true, message: errorMessage, severity: 'error' })
          },
          { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 }
        )
        return
      }

      // Nếu đã có vị trí, bắt đầu chạy luôn
      startRunningWithLocation(currentLocation)
    } catch (error) {
      console.error('Error starting run:', error)
      setSnackbar({ open: true, message: 'Không thể bắt đầu buổi chạy. Vui lòng thử lại.', severity: 'error' })
    }
  }

  const startRunningWithLocation = async (location: LatLngTuple) => {
    try {
      // Prime speech synthesis on user interaction
      // This ensures speech will work later when run completes
      if ('speechSynthesis' in window) {
        try {
          // Create and immediately cancel a silent utterance
          // This "unlocks" speech synthesis for later use
          const silent = new SpeechSynthesisUtterance('')
          silent.volume = 0
          window.speechSynthesis.speak(silent)
          window.speechSynthesis.cancel()
          console.log('🔓 Speech synthesis primed for running completion')
        } catch (e) {
          console.log('Could not prime speech synthesis:', e)
        }
      }

      // Sử dụng flushSync để đồng bộ hóa các setState calls
      flushSync(() => {
        setIsRunning(true)
        setIsPaused(false)
        const now = Date.now()
        startTimeRef.current = now
        accumulatedSecRef.current = 0
        setElapsedSec(0)
      })

      // Khởi tạo session trong Firebase
      const id = await runningService.startSession(location)
      setSessionId(id)
      // Reset per-session metrics
      setDistanceKm(0)
      accumulatedSecRef.current = 0
      setElapsedSec(0)

      // Bắt đầu đếm thời gian
      startTimer()

      setSnackbar({ open: true, message: 'Bắt đầu chạy bộ! Chúc bạn có buổi chạy tuyệt vời! 🏃‍♂️', severity: 'success' })
    } catch (error) {
      console.error('Error starting run with location:', error)
      setSnackbar({ open: true, message: 'Không thể bắt đầu buổi chạy. Vui lòng thử lại.', severity: 'error' })
    }
  }

  const handlePause = () => {
    setIsPaused(prev => {
      if (prev) {
        // resume
        startTimeRef.current = Date.now()
        startTimer()
      } else {
        // pause
        if (startTimeRef.current) {
          const add = Math.floor((Date.now() - startTimeRef.current) / 1000)
          accumulatedSecRef.current += Math.max(0, add)
        }
        stopTimer()
        startTimeRef.current = null
        setElapsedSec(accumulatedSecRef.current)
      }
      return !prev
    })
  }

  const handleStop = async () => {
    try {
      stopTimer()
      // finalize elapsed
      if (startTimeRef.current) {
        const add = Math.floor((Date.now() - startTimeRef.current) / 1000)
        accumulatedSecRef.current += Math.max(0, add)
        setElapsedSec(accumulatedSecRef.current)
      }
      const endLoc = currentLocation ?? syncedCenter
      if (!endLoc) {
        setSnackbar({ open: true, message: 'Không xác định được vị trí kết thúc.', severity: 'error' })
        return
      }
      if (!sessionId) {
        setSnackbar({ open: true, message: 'Không tìm thấy phiên chạy để lưu.', severity: 'error' })
        return
      }
      await runningService.completeSession(sessionId, endLoc, {
        distance: distanceKm,
        isCompleted: true,
        duration: accumulatedSecRef.current
      } as any)
      // Cập nhật XP khi hoàn thành chạy bộ
      // Sử dụng username từ useUserData để đảm bảo XP được lưu đúng document
      const currentUser = auth.currentUser
      if (currentUser?.uid && distanceKm > 0) {
        try {
          const { xpService } = await import('../../services/xpService')
          // Ưu tiên username (document ID), fallback về uid
          const userId = username || currentUser.uid
          const result = await xpService.handleRunningCompletion(userId, distanceKm)
          console.log(`✅ Đã cộng ${result.xpEarned} XP cho chạy bộ (Tổng: ${result.totalXP} XP, User: ${userId})`)
        } catch (xpError) {
          console.error('Error updating XP for running:', xpError)
        }
        
        // Cập nhật tiến độ kế hoạch liên quan đến chạy bộ
        try {
          await updateAllUserPlansProgress(currentUser.uid)
        } catch (planError) {
          console.error('Error updating plan progress:', planError)
        }

        try {
          await firebaseService.applyChallengeActivityProgress({
            userId: currentUser.uid,
            activity: 'running',
            amount: distanceKm
          })
        } catch (challengeErr) {
          console.error('Error syncing running challenge progress:', challengeErr)
        }
      }
      setIsRunning(false)
      setIsPaused(false)
      accumulatedSecRef.current = 0
      startTimeRef.current = null
      setSessionId(null)
      const completedDistance = distanceKm
      const completedDuration = accumulatedSecRef.current
      setDistanceKm(0)
      setElapsedSec(0)
      
      // 🎉 Play celebration sound and speak congratulation message
      console.log('🏃 Running completed! Triggering celebration...')
      
      // Play celebration sound immediately
      playCelebrationSound()
      console.log('🎵 Sound playing...')
      
      // Generate AI congratulation message with context
      const generateAndSpeak = async () => {
        try {
          const context = {
            activityType: 'running' as const,
            distance: completedDistance, // in km
            duration: completedDuration, // in seconds
            calories: Math.round(completedDistance * 60) // estimate
          }
          
          // Generate AI message (with fallback if AI fails)
          const congratulationMsg = await generateAICongratulation(context)
          console.log('💬 AI Message:', congratulationMsg)
          
          // Speak the congratulation message
          setTimeout(() => {
            console.log('🗣️ Starting speech...')
            speakCongratulation(congratulationMsg)
          }, 300)
          
          setSnackbar({ open: true, message: congratulationMsg, severity: 'success' })
        } catch (error) {
          console.error('Error generating AI message:', error)
          // Fallback to random message
          const fallback = getRandomCongratulation()
          setTimeout(() => speakCongratulation(fallback), 300)
          setSnackbar({ open: true, message: fallback, severity: 'success' })
        }
      }
      
      generateAndSpeak()
    } catch (e) {
      console.error('Error completing session', e)
      setSnackbar({ open: true, message: 'Lưu buổi chạy thất bại.', severity: 'error' })
    }
  }

  // Simplified UI does not show stop/summary here

  // Timer functions
  const startTimer = () => {
    if (intervalRef.current !== null) return
    intervalRef.current = setInterval(() => {
      if (startTimeRef.current) {
        const running = Math.floor((Date.now() - startTimeRef.current) / 1000)
        setElapsedSec(accumulatedSecRef.current + running)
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
  useEffect(() => { window.scrollTo(0, 0) }, [])

  // Load speech synthesis voices on component mount
  useEffect(() => {
    loadVoices().then(() => {
      console.log('🗣️ Text-to-speech voices loaded for running')
      
      // Get all available voices for debugging
      const voices = window.speechSynthesis?.getVoices() || []
      console.log(`📢 Total voices available: ${voices.length}`)
      
      // Log Vietnamese voices if any
      const viVoices = voices.filter(v => v.lang.startsWith('vi') || v.lang.includes('VN'))
      if (viVoices.length > 0) {
        console.log('🇻🇳 Vietnamese voices found:', viVoices.map(v => v.name))
      } else {
        console.log('⚠️ No Vietnamese voices found, will use default voice')
      }
    })
    
    // Ensure speech synthesis is ready
    if ('speechSynthesis' in window) {
      // This helps ensure voices are loaded in Chrome/Edge
      window.speechSynthesis.getVoices()
    }
  }, [])

  // Cleanup on unmount
  useEffect(() => () => { stopTimer() }, [])

  // Handle location updates from MapView
  const handleLocationUpdate = useCallback((location: GeolocationPosition) => {
    const { latitude, longitude, altitude } = location.coords
    const newLocation: LatLngTuple = [latitude, longitude]

    setCurrentLocation(newLocation)
    // Sync both maps' view to current GPS location
    setSyncedCenter(newLocation)
    setSyncedZoom(16)

    // Persist live route to Firebase while running
    if (isRunning && sessionId) {
      const now = Date.now()
      if (now - lastSyncRef.current > 2000) { // throttle ~2s
        lastSyncRef.current = now
        runningService.updateSession(sessionId, newLocation, distanceKm).catch(err => {
          console.error('updateSession failed', err)
        })
      }
    }

    // Cập nhật độ cao nếu có từ GPS (không hiển thị nhưng có thể dùng sau)
    if (typeof altitude === 'number') {
      const roundedAlt = Math.round(altitude)
      // Tính tổng độ cao tăng (đơn giản)
      if (lastAltitudeRef.current !== null) {
        const delta = roundedAlt - lastAltitudeRef.current
        if (delta > 0) {
          // keep last altitude only
        } else {
          
        }
      } else {
        
      }
      lastAltitudeRef.current = roundedAlt
    }
  }, [isRunning, sessionId, distanceKm])

  // pace formatting not used

  // Handle distance updates from MapView
  const handleDistanceUpdate = useCallback((_distance: number) => { setDistanceKm(_distance) }, [])

  // Handle location errors from MapView
  const handleLocationError = useCallback((error: GeolocationPositionError) => {
    console.error('Location error in RunActivity:', error)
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
    
    setSnackbar({ open: true, message: errorMessage, severity: 'error' })
  }, [])

  // No need to track full route on main screen

  // No calorie calculation displayed here

  // Reset timer when fully idle
  useEffect(() => { if (!isRunning && !isPaused) { startTimeRef.current = null } }, [isRunning, isPaused])

  // no time formatting used

  // Tiles handled inside MapView

  return (
    <Box sx={{ minHeight: '100vh', width: '100vw', bgcolor: '#000', position: 'fixed', inset: 0, overflow: 'hidden',
      '& .leaflet-control-attribution': { display: 'none !important' }
    }}>
      {/* Header Bar - ẩn khi mở fullscreen map */}
      {!mapExpanded && (
      <Box sx={{ 
        position: 'fixed', 
        top: 0, 
        left: 0, 
        right: 0, 
        height: 56, 
        zIndex: 1300,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        px: 1.5,
        background: '#0a0f0d',
        borderBottom: '1px solid rgba(255, 255, 255, 0.05)'
      }}>
        <IconButton 
          onClick={() => window.history.back()}
          sx={{ 
            color: '#00ff88',
            width: 40,
            height: 40,
            '&:hover': { background: 'rgba(0, 255, 136, 0.1)' }
          }}
        >
          <ArrowBack />
        </IconButton>
        
        <Stack direction="row" alignItems="center" spacing={1}>
          <DirectionsRun sx={{ color: '#fff', fontSize: 22 }} />
          <Typography 
          variant="h5" 
          fontWeight={700} 
          sx={{ 
            flex: 1,
            color: '#F9F9F9',
            fontFamily: 'Poppins, Inter, sans-serif',
            background: 'linear-gradient(135deg, #F9F9F9, #00FFB2)',
            backgroundClip: 'text',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}
        >
            Chạy bộ
          </Typography>
        </Stack>

        <IconButton 
          onClick={() => navigate('/runhistory')}
          sx={{ 
            color: '#00ff88',
            width: 40,
            height: 40,
            '&:hover': { background: 'rgba(0, 255, 136, 0.1)' }
          }}
        >
          <History />
        </IconButton>
      </Box>
      )}

      {/* Background map */}
      <Box sx={{ position: 'absolute', left: 0, right: 0, top: 0, height: '46vh', zIndex: 0, overflow: 'hidden', pointerEvents: 'auto' }}>
        <MapView
          key={sessionId ?? 'idle'}
          isRunning={isRunning}
          onLocationUpdate={handleLocationUpdate}
          onDistanceUpdate={handleDistanceUpdate}
          onLocationError={handleLocationError}
          bottomPadding={0}
          topPadding={0}
          onMapTap={(e:any) => {
            try { e?.originalEvent?.stopPropagation?.() } catch {}
            setMapExpanded(true)
            setCanCloseMap(false)
            setTimeout(() => setCanCloseMap(true), 250)
          }}
          mapStyle={mapStyle}
          controlledCenter={syncedCenter}
          controlledZoom={syncedZoom}
          onViewChange={(v)=>{ setSyncedCenter(v.center); setSyncedZoom(v.zoom) }}
        />
        {/* bottom fade to black to blend with dashboard */}
        <Box sx={{ position: 'absolute', left: 0, right: 0, bottom: -1, height: 28, pointerEvents: 'none', zIndex: 5, background: 'linear-gradient(to bottom, rgba(0,0,0,0) 0%, #000 90%)' }} />
        {/* small expand button without blocking gestures */}
        {!isRunning && (
          <Box sx={{ position: 'absolute', left: '50%', bottom: 8, transform: 'translateX(-50%)', zIndex: 6 }}>
            <IconButton onClick={() => setMapExpanded(true)} sx={{ width: 44, height: 44, borderRadius: '50%', background: 'rgba(13,15,20,0.75)', color: '#fff', backdropFilter: 'blur(8px)', boxShadow: '0 8px 20px rgba(0,0,0,0.4)', '&:hover': { background: 'rgba(13,15,20,0.75)' } }}>
              <Layers />
            </IconButton>
          </Box>
        )}
        {/* top gps badge */}
        {!isRunning && (
          <Box sx={{ position: 'absolute', top: 64, left: '50%', transform: 'translateX(-50%)', background: 'rgba(13,15,20,0.8)', border: '1px solid rgba(0,255,178,0.3)', borderRadius: '8px', px: 1.5, py: 0.5, display: 'flex', alignItems: 'center', gap: 1, zIndex: 1100 }}>
            <Box sx={{ width: 6, height: 6, borderRadius: '50%', background: currentLocation ? '#00FF7F' : '#FFA94D' }} />
            <Typography variant="caption" sx={{ color: '#F0F0F0', fontSize: '10px', fontWeight: 500 }}>{currentLocation ? 'GPS hoạt động' : 'Đang kết nối GPS...'}</Typography>
          </Box>
        )}
      </Box>

      {/* Foreground content (placed below map) */}
      <Container maxWidth={false} sx={{ px: 2, pb: isRunning ? 12 : 6, position: 'absolute', top: '46vh', left: 0, right: 0, zIndex: 1200 }}>

        {/* Running dashboard UI */}
        {isRunning && (
          <RunDashboard
            activity={activityType}
            goalKm={goalKm}
            distanceKm={distanceKm}
            elapsedSec={elapsedSec}
            isPaused={isPaused}
            onTogglePause={handlePause}
            onStop={handleStop}
          />
        )}

        {/* Goal Section like screenshot (hidden while running) */}
        {!isRunning && (
        <Paper
          elevation={0}
          sx={{
            p: 2,
            borderRadius: '14px',
            mb: 1,
            background: 'transparent',
            border: 'none'
          }}
        >
          <Typography
            sx={{
              fontWeight: 800,
              color: '#F0F0F0',
              textAlign: 'center',
              letterSpacing: 0.5,
              mb: 1,
              fontSize: 16
            }}
          >
            MỤC TIÊU CỦA BẠN
          </Typography>
          <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ my: 1 }}>
            <IconButton
              onClick={() => setGoalKm(v => Math.max(0, parseFloat((v - 0.25).toFixed(2))))}
              disableRipple
              disableFocusRipple
              sx={{
                width: 48,
                height: 48,
                borderRadius: '50%',
                background: '#fff',
                color: '#000',
                boxShadow: '0 6px 20px rgba(0,0,0,0.35)',
                '&:hover': { background: '#fff' },
                '&:active': { background: '#fff' }
              }}
            >
              <Remove />
            </IconButton>
            <Stack alignItems="center" spacing={0.5}>
              <Typography sx={{ fontSize: 36, fontWeight: 900, color: '#F0F0F0', letterSpacing: 0.2, lineHeight: 1 }}>
                {goalKm.toLocaleString('vi-VN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} km
              </Typography>
            <Typography sx={{ color: '#9CA3AF', fontSize: 12 }}>
              ≈ {Math.round(goalKm * CALORIES_PER_KM)} kcal
            </Typography>
              {/* Below-number row like screenshot */}
              <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ width: '100%', mt: 0.5 }}>
                <Stack direction="row" alignItems="center" spacing={1} onClick={(e)=> setGoalAnchorEl(e.currentTarget as any)} sx={{ cursor: 'pointer' }}>
                  <PlaceOutlined sx={{ fontSize: 20, color: '#F0F0F0' }} />
                  <Typography sx={{ color: '#F0F0F0', fontWeight: 700 }}>Khoảng cách</Typography>
                </Stack>
                <KeyboardArrowDown sx={{ color: '#F0F0F0' }} />
              </Stack>
            </Stack>
            <IconButton
              onClick={() => setGoalKm(v => parseFloat((v + 0.25).toFixed(2)))}
              disableRipple
              disableFocusRipple
              sx={{
                width: 48,
                height: 48,
                borderRadius: '50%',
                background: '#fff',
                color: '#000',
                boxShadow: '0 6px 20px rgba(0,0,0,0.35)',
                '&:hover': { background: '#fff' },
                '&:active': { background: '#fff' }
              }}
            >
              <Add />
            </IconButton>
          </Stack>
        </Paper>
        )}

        <Menu anchorEl={goalAnchorEl} open={Boolean(goalAnchorEl)} onClose={() => setGoalAnchorEl(null)}>
          <MenuItem selected={goalType==='distance'} onClick={() => { setGoalType('distance'); setGoalAnchorEl(null) }}>Khoảng cách</MenuItem>
          <MenuItem selected={goalType==='time'} onClick={() => { setGoalType('time'); setGoalAnchorEl(null) }}>Thời gian</MenuItem>
          <MenuItem selected={goalType==='calories'} onClick={() => { setGoalType('calories'); setGoalAnchorEl(null) }}>Calo</MenuItem>
        </Menu>

        {/* Activity row */}
        {!isRunning && (
        <Paper
          elevation={0}
          sx={{
            p: 2,
            borderRadius: '20px',
            mb: 1,
            background: 'transparent',
            border: 'none',
            textAlign: 'center'
          }}
        >
          <Stack spacing={1.5} alignItems="center">
            <Stack
              direction="row"
              alignItems="center"
              spacing={0.6}
              onClick={(e) => setActivityAnchorEl(e.currentTarget)}
              sx={{ cursor: 'pointer', px: 1.5, py: 0.5, borderRadius: '999px', '&:hover': { background: 'rgba(255,255,255,0.05)' } }}
            >
              <DirectionsRun sx={{ color: '#F0F0F0' }} />
              <Typography sx={{ color: '#F0F0F0', fontWeight: 900, fontSize: 20 }}>
                {activityType === 'run' ? 'Chạy bộ' : 'Đi bộ'}
              </Typography>
              <KeyboardArrowDown sx={{ color: '#F0F0F0' }} />
            </Stack>
          </Stack>
        </Paper>
        )}

        <Menu anchorEl={activityAnchorEl} open={Boolean(activityAnchorEl)} onClose={() => setActivityAnchorEl(null)}>
          <MenuItem selected={activityType==='run'} onClick={() => { setActivityType('run'); setActivityAnchorEl(null) }}>Chạy bộ</MenuItem>
          <MenuItem selected={activityType==='walk'} onClick={() => { setActivityType('walk'); setActivityAnchorEl(null) }}>Đi bộ</MenuItem>
        </Menu>

        {/* Music row */}
        {!isRunning && (
        <Paper
          elevation={0}
          sx={{
            p: 2,
            borderRadius: '20px',
            mb: 1,
            background: 'transparent',
            border: 'none',
            textAlign: 'center'
          }}
        >
          <Stack spacing={1.5} alignItems="center">
            <Stack
              direction="row"
              alignItems="center"
              spacing={0.6}
              onClick={(e)=>setMusicAnchorEl(e.currentTarget)}
              sx={{ cursor: 'pointer', px: 1.5, py: 0.5, borderRadius: '999px', '&:hover': { background: 'rgba(255,255,255,0.05)' } }}
            >
              <QueueMusic sx={{ color: '#F0F0F0' }} />
              <Typography sx={{ color: 'rgba(240,240,240,0.95)', fontWeight: 900, fontSize: 16 }}>
                {selectedMusic}
              </Typography>
              <KeyboardArrowDown sx={{ color: '#F0F0F0' }} />
            </Stack>
          </Stack>
        </Paper>
        )}

        <Menu anchorEl={musicAnchorEl} open={Boolean(musicAnchorEl)} onClose={()=>setMusicAnchorEl(null)}>
          <MenuItem onClick={()=>{ setSelectedMusic('Không dùng nhạc'); setMusicAnchorEl(null) }}>Không dùng nhạc</MenuItem>
          <MenuItem onClick={()=>handleOpenMusicApp('spotify')}>Mở Spotify</MenuItem>
          <MenuItem onClick={()=>handleOpenMusicApp('ytmusic')}>YouTube Music</MenuItem>
          <MenuItem onClick={()=>handleOpenMusicApp('apple')}>Apple Music</MenuItem>
          <MenuItem onClick={()=>handleOpenMusicApp('zing')}>Zing MP3</MenuItem>
          <MenuItem onClick={() => { localMusicInputRef.current?.click() }}>Chọn nhạc trong máy…</MenuItem>
        </Menu>
        <input
          type="file"
          accept="audio/*"
          ref={localMusicInputRef}
          hidden
          onChange={handleLocalMusicSelect}
        />

        {/* Removed center control; bottom bar is main action */}

        {/* Bottom Start Bar like screenshot */}
        {!isRunning && (
          <Box sx={{ position: 'fixed', left: 0, right: 0, bottom: 12, px: 2, zIndex: 1300 }}>
              <Button
                fullWidth
                onClick={!isRunning ? handleStart : handlePause}
                sx={{
                  py: 2,
                  borderRadius: '16px',
                  background: '#22c55e',
                  color: '#fff',
                  fontWeight: 800,
                  fontSize: '16px',
                  textTransform: 'none',
                  boxShadow: '0 8px 20px rgba(34,197,94,0.45)',
                  '&:hover': { background: '#16a34a' }
                }}
              >
                {!isRunning ? 'Bắt đầu' : (isPaused ? 'Tiếp tục' : 'Tạm dừng')}
              </Button>
          </Box>
        )}

        {/* Live stats removed on main screen */}

        {/* Paused controls hidden in simplified UI */}
      </Container>

      {/* Summary modal removed in simplified UI */}

      {/* Fullscreen Map Overlay */}
      {mapExpanded && (
        <Box sx={{ position: 'fixed', inset: 0, zIndex: 5000, background: '#0b1118' }}>
          <Box sx={{ position: 'absolute', inset: 0 }}>
            <MapView isRunning={isRunning} onLocationUpdate={handleLocationUpdate} onDistanceUpdate={handleDistanceUpdate} onLocationError={handleLocationError} bottomPadding={0} topPadding={0} centerOnUserKey={centerKey} mapStyle={mapStyle} controlledCenter={syncedCenter} controlledZoom={syncedZoom} onViewChange={(v)=>{ setSyncedCenter(v.center); setSyncedZoom(v.zoom) }} />
            {/* Dark tint for night style */}
            <Box sx={{ position: 'absolute', inset: 0, background: 'rgba(8,12,20,0.35)', pointerEvents: 'none' }} />
          </Box>
          {/* Bottom single close button */}
          <Box sx={{ position: 'absolute', left: 0, right: 0, bottom: 'calc(env(safe-area-inset-bottom, 0px) + 28px)', zIndex: 10000, display: 'flex', justifyContent: 'center', gap: 3, pointerEvents: canCloseMap ? 'auto' : 'none', opacity: canCloseMap ? 1 : 0, visibility: canCloseMap ? 'visible' : 'hidden', transition: 'opacity 180ms ease' }}>
            <IconButton onClick={(e)=>{ e.stopPropagation(); setMapStyle(s => s==='standard' ? 'satellite' : 'standard') }} sx={{ width: 60, height: 60, borderRadius: '50%', background: 'rgba(0,0,0,0.65)', color: '#fff', boxShadow: '0 10px 24px rgba(0,0,0,0.5)', border: '1px solid rgba(255,255,255,0.25)', '&:hover': { background: 'rgba(0,0,0,0.65)' } }}>
              <Layers />
            </IconButton>
            <IconButton
              onClick={(e)=>{
                e.stopPropagation()
                // Tăng centerKey để MapView tự xử lý center về currentLocation (hoặc tự lấy GPS nếu chưa có)
                setCenterKey(k => k + 1)
              }}
              sx={{ width: 60, height: 60, borderRadius: '50%', background: 'rgba(0,0,0,0.65)', color: '#fff', boxShadow: '0 10px 24px rgba(0,0,0,0.5)', border: '1px solid rgba(255,255,255,0.25)', '&:hover': { background: 'rgba(0,0,0,0.65)' } }}>
              <MyLocation sx={{ fontSize: 32 }} />
            </IconButton>
            <IconButton onClick={(e)=>{ e.stopPropagation(); setMapExpanded(false) }} sx={{ width: 60, height: 60, borderRadius: '50%', background: 'rgba(0,0,0,0.65)', color: '#fff', boxShadow: '0 10px 24px rgba(0,0,0,0.5)', border: '1px solid rgba(255,255,255,0.25)', '&:hover': { background: 'rgba(0,0,0,0.65)' } }}>
              <Close sx={{ fontSize: 32 }} />
            </IconButton>
          </Box>
        </Box>
      )}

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
