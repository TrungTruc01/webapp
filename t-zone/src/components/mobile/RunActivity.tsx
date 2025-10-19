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
  useTheme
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
  Save,
  Close
} from '@mui/icons-material'
import { useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'

// Mock data
const MOCK_RUN_DATA = {
  pace: '5:30',
  time: '00:15:42',
  distance: '2.8 km',
  heartRate: '145 bpm',
  cadence: '165 spm',
  elevation: '+45m',
  calories: '285 kcal'
}


export function RunActivity() {
  const navigate = useNavigate()
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'))
  
  // State management
  const [isRunning, setIsRunning] = useState(false)
  const [isPaused, setIsPaused] = useState(false)
  const [showSummary, setShowSummary] = useState(false)
  const [runData, setRunData] = useState(MOCK_RUN_DATA)

  // Mock GPS connection
  const [gpsConnected] = useState(false)

  // Handle start/stop/pause
  const handleStart = () => {
    setIsRunning(true)
    setIsPaused(false)
  }

  const handlePause = () => {
    setIsPaused(!isPaused)
  }

  const handleStop = () => {
    setIsRunning(false)
    setIsPaused(false)
    setShowSummary(true)
  }

  // Scroll to top when component mounts
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  // Mock live data updates
  useEffect(() => {
    if (isRunning && !isPaused) {
      const interval = setInterval(() => {
        setRunData(prev => ({
          ...prev,
          time: formatTime(Date.now() - Date.now() + 15 * 60 * 1000), // Mock time increment
          distance: `${(2.8 + Math.random() * 0.1).toFixed(1)} km`,
          heartRate: `${145 + Math.floor(Math.random() * 10)} bpm`
        }))
      }, 2000)
      return () => clearInterval(interval)
    }
  }, [isRunning, isPaused])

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

        {/* GPS Tracking Card */}
        <Paper 
          elevation={0}
          sx={{ 
            height: isMobile ? '35vh' : '280px', 
            borderRadius: '28px', 
            mb: 3, 
            position: 'relative',
            overflow: 'hidden',
            cursor: 'pointer',
            background: 'rgba(13, 15, 20, 0.6)',
            backdropFilter: 'blur(30px)',
            border: '1px solid rgba(0, 255, 178, 0.2)',
            transition: 'all 0.3s ease',
            '&:hover': {
              border: '1px solid rgba(0, 255, 178, 0.4)',
              boxShadow: '0 8px 32px rgba(0, 255, 178, 0.15)'
            }
          }}
          onClick={() => {/* TODO: Implement fullscreen map */}}
        >
          <Stack 
            alignItems="center" 
            justifyContent="center" 
            sx={{ height: '100%', position: 'relative' }}
          >
            {gpsConnected ? (
              <>
                <Box sx={{
                  position: 'relative',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <LocationOn sx={{ 
                    fontSize: 64, 
                    color: '#00FFB2', 
                    opacity: 0.8,
                    filter: 'drop-shadow(0 0 20px rgba(0, 255, 178, 0.4))'
                  }} />
                  <Box sx={{
                    position: 'absolute',
                    width: 80,
                    height: 80,
                    border: '2px solid rgba(0, 255, 178, 0.3)',
                    borderRadius: '50%',
                    animation: 'pulse 2s ease-in-out infinite',
                    '@keyframes pulse': {
                      '0%': { transform: 'scale(1)', opacity: 0.7 },
                      '50%': { transform: 'scale(1.2)', opacity: 0.3 },
                      '100%': { transform: 'scale(1.4)', opacity: 0 }
                    }
                  }} />
                </Box>
                <Typography 
                  variant="h6" 
                  sx={{ 
                    mt: 2,
                    color: '#F0F0F0',
                    fontFamily: 'Poppins, Inter, sans-serif',
                    fontWeight: 600,
                    textAlign: 'center'
                  }}
                >
                  🗺️ Bản đồ GPS
                </Typography>
                <Typography 
                  variant="body2" 
                  sx={{ 
                    mt: 1,
                    color: 'rgba(240, 240, 240, 0.7)',
                    fontFamily: 'Poppins, Inter, sans-serif',
                    textAlign: 'center'
                  }}
                >
                  Đã kết nối GPS - Sẵn sàng theo dõi lộ trình
                </Typography>
              </>
            ) : (
              <>
                <Box sx={{ 
                  position: 'relative',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <LocationOn sx={{ 
                    fontSize: 64, 
                    color: '#00FFB2', 
                    opacity: 0.6,
                    animation: 'gpsSpin 2s linear infinite',
                    '@keyframes gpsSpin': {
                      '0%': { transform: 'rotate(0deg)' },
                      '100%': { transform: 'rotate(360deg)' }
                    }
                  }} />
                  <Box sx={{
                    position: 'absolute',
                    width: 80,
                    height: 80,
                    border: '3px solid rgba(0, 255, 178, 0.2)',
                    borderRadius: '50%',
                    borderTop: '3px solid #00FFB2',
                    animation: 'spin 1s linear infinite',
                    '@keyframes spin': {
                      '0%': { transform: 'rotate(0deg)' },
                      '100%': { transform: 'rotate(360deg)' }
                    }
                  }} />
                </Box>
                <Typography 
                  variant="h6" 
                  sx={{ 
                    mt: 2,
                    color: '#F0F0F0',
                    fontFamily: 'Poppins, Inter, sans-serif',
                    fontWeight: 600,
                    textAlign: 'center'
                  }}
                >
                  📡 Đang kết nối GPS...
                </Typography>
                <Box sx={{ 
                  width: '70%', 
                  mt: 2,
                  height: 4,
                  borderRadius: '2px',
                  background: 'rgba(0, 255, 178, 0.1)',
                  overflow: 'hidden'
                }}>
                  <Box sx={{
                    height: '100%',
                    background: 'linear-gradient(90deg, #00FF7F, #00FFB2, #00FFC6)',
                    borderRadius: '2px',
                    animation: 'loadingBar 2s ease-in-out infinite',
                    '@keyframes loadingBar': {
                      '0%': { width: '0%', transform: 'translateX(-100%)' },
                      '50%': { width: '70%', transform: 'translateX(0%)' },
                      '100%': { width: '100%', transform: 'translateX(100%)' }
                    }
                  }} />
                </Box>
                <Typography 
                  variant="body2" 
                  sx={{ 
                    mt: 1,
                    color: 'rgba(240, 240, 240, 0.7)',
                    fontFamily: 'Poppins, Inter, sans-serif',
                    textAlign: 'center'
                  }}
                >
                  Mất tín hiệu, đang thử lại...
                </Typography>
              </>
            )}
          </Stack>
          
          {/* Start/End Markers */}
          {isRunning && (
            <>
              <Box sx={{ 
                position: 'absolute', 
                top: 20, 
                left: 20, 
                background: 'linear-gradient(135deg, #00FF7F, #00FFB2)',
                color: 'white', 
                borderRadius: '50%', 
                p: 1,
                boxShadow: '0 4px 16px rgba(0, 255, 127, 0.4)',
                animation: 'markerPulse 2s ease-in-out infinite',
                '@keyframes markerPulse': {
                  '0%, 100%': { transform: 'scale(1)' },
                  '50%': { transform: 'scale(1.1)' }
                }
              }}>
                <LocationOn fontSize="small" />
              </Box>
              <Box sx={{ 
                position: 'absolute', 
                bottom: 20, 
                right: 20, 
                background: 'linear-gradient(135deg, #FF5555, #FF7777)',
                color: 'white', 
                borderRadius: '50%', 
                p: 1,
                boxShadow: '0 4px 16px rgba(255, 85, 85, 0.4)',
                animation: 'markerPulse 2s ease-in-out infinite',
                '@keyframes markerPulse': {
                  '0%, 100%': { transform: 'scale(1)' },
                  '50%': { transform: 'scale(1.1)' }
                }
              }}>
                <LocationOn fontSize="small" />
              </Box>
            </>
          )}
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
                  {runData.distance}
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
                  ❤️ Nhịp tim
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
                  {runData.heartRate}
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
            
            {/* Map placeholder */}
            <Paper 
              elevation={0}
              sx={{ 
                p: 3, 
                borderRadius: '20px', 
                background: 'rgba(13, 15, 20, 0.6)',
                backdropFilter: 'blur(20px)',
                border: '1px solid rgba(0, 255, 178, 0.2)',
                textAlign: 'center' 
              }}
            >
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
                🗺️ Bản đồ tuyến đường
              </Typography>
            </Paper>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 3, gap: 2 }}>
          <Button 
            onClick={() => setShowSummary(false)}
            sx={{
              py: 1.5,
              px: 3,
              borderRadius: '16px',
              background: 'rgba(240, 240, 240, 0.1)',
              color: '#F0F0F0',
              fontWeight: 600,
              fontSize: '14px',
              textTransform: 'none',
              fontFamily: 'Poppins, Inter, sans-serif',
              border: '1px solid rgba(240, 240, 240, 0.2)',
              '&:hover': {
                background: 'rgba(240, 240, 240, 0.15)',
                border: '1px solid rgba(240, 240, 240, 0.3)'
              }
            }}
          >
            Hủy
          </Button>
          <Button 
            variant="contained" 
            startIcon={<Save />}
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
            Lưu
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
