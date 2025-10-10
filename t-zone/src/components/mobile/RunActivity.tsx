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
  LinearProgress,
  useMediaQuery,
  useTheme
} from '@mui/material'
import { 
  ArrowBackIosNew, 
  Share, 
  History,
  PlayArrow,
  Pause,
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
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      {/* Header */}
      <Stack direction="row" alignItems="center" spacing={1} sx={{ p: 0, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        <IconButton color="inherit" onClick={() => navigate(-1)}>
          <ArrowBackIosNew fontSize="small" />
        </IconButton>
        <Typography variant="h6" fontWeight={800} sx={{ flex: 1 }}>Chạy bộ</Typography>
        <IconButton color="inherit"><Share /></IconButton>
        <IconButton color="inherit" onClick={() => navigate('/runhistory')}>
          <History/>
        </IconButton>
      </Stack>

      <Container maxWidth={false} sx={{ px: 0, py: 2 }}>
        {/* Top Stats Grid 2x2 */}
        <Paper variant="outlined" sx={{ p: 2, borderRadius: 3, mb: 2, bgcolor: 'rgba(22,163,74,0.05)' }}>
          <Stack spacing={2}>
            {/* First Row */}
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Stack alignItems="center" spacing={0.5} sx={{ flex: 1 }}>
                <Speed fontSize="small" color="primary" />
                <Typography variant="caption" color="text.secondary">Thời gian</Typography>
                <Typography variant="h6" fontWeight={700}>{runData.time}</Typography>
              </Stack>
              <Stack alignItems="center" spacing={0.5} sx={{ flex: 1 }}>
                <LocationOn fontSize="small" color="primary" />
                <Typography variant="caption" color="text.secondary">Quãng đường</Typography>
                <Typography variant="h6" fontWeight={700}>{runData.distance}</Typography>
              </Stack>
            </Stack>
            
            {/* Second Row */}
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Stack alignItems="center" spacing={0.5} sx={{ flex: 1 }}>
                <Speed fontSize="small" color="primary" />
                <Typography variant="caption" color="text.secondary">Pace</Typography>
                <Typography variant="h6" fontWeight={700} color="primary.main">{runData.pace}</Typography>
              </Stack>
              <Stack alignItems="center" spacing={0.5} sx={{ flex: 1 }}>
                <TrendingUp fontSize="small" color="error" />
                <Typography variant="caption" color="text.secondary">Nhịp tim</Typography>
                <Typography variant="h6" fontWeight={700} color="error.main">{runData.heartRate}</Typography>
              </Stack>
            </Stack>
          </Stack>
        </Paper>

        {/* Map Area */}
        <Paper 
          variant="outlined" 
          sx={{ 
            height: isMobile ? '40vh' : '300px', 
            borderRadius: 3, 
            mb: 2, 
            position: 'relative',
            overflow: 'hidden',
            cursor: 'pointer',
            bgcolor: 'rgba(22,163,74,0.02)',
            border: '2px dashed rgba(22,163,74,0.3)'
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
                <LocationOn sx={{ fontSize: 48, color: 'primary.main', opacity: 0.6 }} />
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                  Bản đồ GPS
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
                    fontSize: 48, 
                    color: 'primary.main', 
                    opacity: 0.6,
                    animation: 'pulse 2s infinite'
                  }} />
                  <Box sx={{
                    position: 'absolute',
                    width: 60,
                    height: 60,
                    border: '2px solid rgba(22,163,74,0.3)',
                    borderRadius: '50%',
                    borderTop: '2px solid #16a34a',
                    animation: 'spin 1s linear infinite',
                    '@keyframes spin': {
                      '0%': { transform: 'rotate(0deg)' },
                      '100%': { transform: 'rotate(360deg)' }
                    }
                  }} />
                </Box>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                  Đang kết nối GPS...
                </Typography>
                <LinearProgress sx={{ width: '60%', mt: 1 }} />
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
                bgcolor: 'success.main', 
                color: 'white', 
                borderRadius: '50%', 
                p: 0.5 
              }}>
                <LocationOn fontSize="small" />
              </Box>
              <Box sx={{ 
                position: 'absolute', 
                bottom: 20, 
                right: 20, 
                bgcolor: 'error.main', 
                color: 'white', 
                borderRadius: '50%', 
                p: 0.5 
              }}>
                <LocationOn fontSize="small" />
              </Box>
            </>
          )}
        </Paper>

        {/* Center Control Button */}
        <Stack alignItems="center" sx={{ mb: 3 }}>
          <Box
            sx={{
              width: 80,
              height: 80,
              borderRadius: '50%',
              bgcolor: !isRunning ? 'success.main' : (isPaused ? 'warning.main' : 'success.main'),
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              transition: 'all 0.3s ease',
              boxShadow: isRunning && !isPaused ? '0 0 20px rgba(22,163,74,0.5)' : '0 4px 12px rgba(0,0,0,0.3)',
              animation: isRunning && !isPaused ? 'pulse 2s infinite' : 'none',
              '@keyframes pulse': {
                '0%': { transform: 'scale(1)', boxShadow: '0 0 20px rgba(22,163,74,0.5)' },
                '50%': { transform: 'scale(1.05)', boxShadow: '0 0 30px rgba(22,163,74,0.8)' },
                '100%': { transform: 'scale(1)', boxShadow: '0 0 20px rgba(22,163,74,0.5)' }
              }
            }}
            onClick={!isRunning ? handleStart : (isPaused ? handlePause : handlePause)}
          >
            {!isRunning ? (
              <PlayArrow sx={{ fontSize: 32, color: 'white' }} />
            ) : isPaused ? (
              <PlayArrow sx={{ fontSize: 32, color: 'white' }} />
            ) : (
              <Pause sx={{ fontSize: 32, color: 'white' }} />
            )}
          </Box>
          
          {isRunning && !isPaused && (
            <Chip 
              label="LIVE" 
              color="success" 
              size="small" 
              sx={{ mt: 1, animation: 'blink 1s infinite' }}
            />
          )}
        </Stack>

        {/* Live Stats Panel */}
        {isRunning && (
          <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 3, mb: 2 }}>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>Thống kê trực tiếp</Typography>
            <Stack direction="row" spacing={1} sx={{ overflowX: 'auto', pb: 1 }}>
              <Paper sx={{ p: 1, minWidth: 80, textAlign: 'center', bgcolor: 'rgba(22,163,74,0.05)' }}>
                <Speed fontSize="small" color="primary" />
                <Typography variant="caption" display="block">{runData.cadence}</Typography>
                <Typography variant="caption" color="text.secondary">Cadence</Typography>
              </Paper>
              <Paper sx={{ p: 1, minWidth: 80, textAlign: 'center', bgcolor: 'rgba(22,163,74,0.05)' }}>
                <TrendingUp fontSize="small" color="primary" />
                <Typography variant="caption" display="block">{runData.elevation}</Typography>
                <Typography variant="caption" color="text.secondary">Độ cao</Typography>
              </Paper>
              <Paper sx={{ p: 1, minWidth: 80, textAlign: 'center', bgcolor: 'rgba(22,163,74,0.05)' }}>
                <LocalFireDepartment fontSize="small" color="error" />
                <Typography variant="caption" display="block">{runData.calories}</Typography>
                <Typography variant="caption" color="text.secondary">Calo</Typography>
              </Paper>
            </Stack>
          </Paper>
        )}

        {/* Bottom Controls - Only show when paused */}
        {isPaused && (
          <Stack direction="row" spacing={2} sx={{ mb: 2 }}>
            <Button
              variant="contained"
              color="success"
              startIcon={<PlayArrow />}
              onClick={handlePause}
              sx={{ flex: 1 }}
            >
              Tiếp tục
            </Button>
            <Button
              variant="contained"
              color="error"
              startIcon={<Close />}
              onClick={handleStop}
              sx={{ flex: 1 }}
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
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle>
          Tóm tắt buổi chạy
        </DialogTitle>
        <DialogContent>
          <Stack spacing={3} sx={{ mt: 1 }}>
            {/* Main Stats Grid */}
            <Stack direction="row" spacing={2}>
              <Stack alignItems="center" sx={{ flex: 1 }}>
                <Typography variant="caption" color="text.secondary">Thời gian</Typography>
                <Typography variant="h6" fontWeight={700}>{runData.time}</Typography>
              </Stack>
              <Stack alignItems="center" sx={{ flex: 1 }}>
                <Typography variant="caption" color="text.secondary">Quãng đường</Typography>
                <Typography variant="h6" fontWeight={700}>{runData.distance}</Typography>
              </Stack>
            </Stack>
            
            <Stack direction="row" spacing={2}>
              <Stack alignItems="center" sx={{ flex: 1 }}>
                <Typography variant="caption" color="text.secondary">Pace</Typography>
                <Typography variant="h6" fontWeight={700} color="primary.main">{runData.pace}</Typography>
              </Stack>
              <Stack alignItems="center" sx={{ flex: 1 }}>
                <Typography variant="caption" color="text.secondary">Nhịp tim</Typography>
                <Typography variant="h6" fontWeight={700} color="error.main">{runData.heartRate}</Typography>
              </Stack>
            </Stack>

            {/* Additional Stats */}
            <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
              <Stack direction="row" justifyContent="space-between" sx={{ mb: 1 }}>
                <Typography variant="body2">Calo đốt cháy:</Typography>
                <Typography variant="body2" fontWeight={600}>{runData.calories}</Typography>
              </Stack>
              <Stack direction="row" justifyContent="space-between">
                <Typography variant="body2">Cadence:</Typography>
                <Typography variant="body2" fontWeight={600}>{runData.cadence}</Typography>
              </Stack>
            </Paper>
            
            {/* Map placeholder */}
            <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, bgcolor: 'rgba(22,163,74,0.02)', textAlign: 'center' }}>
              <LocationOn sx={{ fontSize: 32, color: 'primary.main', opacity: 0.6, mb: 1 }} />
              <Typography variant="body2" color="text.secondary">
                Bản đồ tuyến đường
              </Typography>
            </Paper>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowSummary(false)}>Hủy</Button>
          <Button variant="contained" color="success" startIcon={<Save />}>
            Lưu hoạt động
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
