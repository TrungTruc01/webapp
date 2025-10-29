import {
  Box,
  Container,
  IconButton,
  Stack,
  Typography,
  Paper,
  Chip,
  Avatar
} from '@mui/material'
import {
  ArrowBackIosNew,
  Share,
  Map,
  Timer,
  Speed,
  LocalFireDepartment
} from '@mui/icons-material'
import { useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { runningService, RunningSession, RoutePoint } from '../../services/runningService'
import { MapContainer, TileLayer, Polyline } from 'react-leaflet'
import { LatLngTuple } from 'leaflet'

export function RunHistory() {
  const navigate = useNavigate()
  const [sessions, setSessions] = useState<RunningSession[]>([])
  const [stats, setStats] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true)
        const userSessions = await runningService.getUserSessions()
        setSessions(userSessions)

        const userStats = await runningService.getUserStats()
        setStats(userStats)
      } catch (error) {
        console.error('Error loading run history:', error)
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [])

  const formatDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60

    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
    } else {
      return `${minutes}:${secs.toString().padStart(2, '0')}`
    }
  }

  const formatDate = (timestamp: any) => {
    return new Date(timestamp.seconds * 1000).toLocaleDateString('vi-VN')
  }

  const getRouteAsLatLng = (route: RoutePoint[]): LatLngTuple[] => {
    return route.map(point => [point.lat, point.lng])
  }

  if (loading) {
    return (
      <Box sx={{ minHeight: '100vh', bgcolor: '#0E0E0E', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Typography variant="h6" sx={{ color: 'white' }}>Đang tải...</Typography>
      </Box>
    )
  }

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#0E0E0E' }}>
      {/* Header */}
      <Stack direction="row" alignItems="center" spacing={1} sx={{ p: 2, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        <IconButton color="inherit" onClick={() => navigate(-1)}>
          <ArrowBackIosNew fontSize="small" />
        </IconButton>
        <Typography variant="h6" fontWeight={800} sx={{ flex: 1 }}>Lịch sử hoạt động</Typography>
        <IconButton color="inherit"><Share /></IconButton>
      </Stack>

      <Container maxWidth={false} sx={{ px: 2, py: 3 }}>
        {/* Stats Overview */}
        {stats && (
          <Paper
            elevation={0}
            sx={{
              background: 'rgba(13, 15, 20, 0.6)',
              backdropFilter: 'blur(20px)',
              borderRadius: '20px',
              p: 3,
              mb: 3,
              border: '1px solid rgba(0, 255, 178, 0.2)'
            }}
          >
            <Typography variant="h6" sx={{ color: 'white', mb: 2, fontWeight: 600 }}>
              📊 Thống kê tổng quát
            </Typography>
            <Stack direction="row" spacing={3} sx={{ overflowX: 'auto', pb: 1 }}>
              <Box sx={{ textAlign: 'center', minWidth: 100 }}>
                <Typography variant="h4" sx={{ color: '#00FFB2', fontWeight: 700 }}>
                  {stats.totalDistance.toFixed(1)}
                </Typography>
                <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)' }}>
                  km đã chạy
                </Typography>
              </Box>
              <Box sx={{ textAlign: 'center', minWidth: 100 }}>
                <Typography variant="h4" sx={{ color: '#00FFB2', fontWeight: 700 }}>
                  {stats.totalSessions}
                </Typography>
                <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)' }}>
                  buổi chạy
                </Typography>
              </Box>
              <Box sx={{ textAlign: 'center', minWidth: 100 }}>
                <Typography variant="h4" sx={{ color: '#00FFB2', fontWeight: 700 }}>
                  {formatDuration(stats.totalDuration)}
                </Typography>
                <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)' }}>
                  thời gian
                </Typography>
              </Box>
              <Box sx={{ textAlign: 'center', minWidth: 100 }}>
                <Typography variant="h4" sx={{ color: '#00FFB2', fontWeight: 700 }}>
                  {stats.totalCalories}
                </Typography>
                <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)' }}>
                  calories
                </Typography>
              </Box>
            </Stack>
          </Paper>
        )}

        {/* Recent Sessions */}
        <Typography variant="h6" sx={{ color: 'white', mb: 2, fontWeight: 600 }}>
          🏃‍♂️ Hoạt động gần đây
        </Typography>

        {sessions.length === 0 ? (
          <Paper
            elevation={0}
            sx={{
              background: 'rgba(13, 15, 20, 0.6)',
              backdropFilter: 'blur(20px)',
              borderRadius: '20px',
              p: 4,
              textAlign: 'center',
              border: '1px solid rgba(0, 255, 178, 0.2)'
            }}
          >
            <Typography variant="h6" sx={{ color: 'rgba(255,255,255,0.7)', mb: 2 }}>
              Chưa có buổi chạy nào
            </Typography>
            <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.5)' }}>
              Hãy bắt đầu buổi chạy đầu tiên của bạn!
            </Typography>
          </Paper>
        ) : (
          sessions.map((session, index) => (
            <Paper
              key={session.id || index}
              elevation={0}
              sx={{
                background: 'rgba(13, 15, 20, 0.6)',
                backdropFilter: 'blur(20px)',
                borderRadius: '20px',
                p: 3,
                mb: 2,
                border: '1px solid rgba(0, 255, 178, 0.2)',
                cursor: 'pointer',
                transition: 'all 0.3s ease',
                '&:hover': {
                  border: '1px solid rgba(0, 255, 178, 0.4)',
                  transform: 'translateY(-2px)'
                }
              }}
            >
              <Stack spacing={2}>
                {/* Header */}
                <Stack direction="row" justifyContent="space-between" alignItems="center">
                  <Stack direction="row" alignItems="center" spacing={2}>
                    <Avatar sx={{ bgcolor: 'rgba(0, 255, 178, 0.2)', width: 48, height: 48 }}>
                      <Speed sx={{ color: '#00FFB2' }} />
                    </Avatar>
                    <Box>
                      <Typography variant="h6" sx={{ color: 'white', fontWeight: 600 }}>
                        Chạy bộ
                      </Typography>
                      <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.6)' }}>
                        {formatDate(session.startTime)}
                      </Typography>
                    </Box>
                  </Stack>
                  <Chip
                    label={session.isCompleted ? 'Hoàn thành' : 'Đang chạy'}
                    color={session.isCompleted ? 'success' : 'warning'}
                    size="small"
                  />
                </Stack>

                {/* Stats */}
                <Stack direction="row" spacing={3}>
                  <Stack direction="row" alignItems="center" spacing={1}>
                    <Map sx={{ color: '#00FFB2', fontSize: 20 }} />
                    <Typography variant="body2" sx={{ color: 'white' }}>
                      {session.distance.toFixed(2)} km
                    </Typography>
                  </Stack>
                  <Stack direction="row" alignItems="center" spacing={1}>
                    <Timer sx={{ color: '#00FFB2', fontSize: 20 }} />
                    <Typography variant="body2" sx={{ color: 'white' }}>
                      {session.duration ? formatDuration(session.duration) : '--:--'}
                    </Typography>
                  </Stack>
                  <Stack direction="row" alignItems="center" spacing={1}>
                    <LocalFireDepartment sx={{ color: '#FF5555', fontSize: 20 }} />
                    <Typography variant="body2" sx={{ color: 'white' }}>
                      {session.calories || 0} cal
                    </Typography>
                  </Stack>
                </Stack>

                {/* Map Preview */}
                {session.route && session.route.length > 0 && (
                  <Box sx={{ height: '120px', borderRadius: '12px', overflow: 'hidden' }}>
                    <MapContainer
                      center={getRouteAsLatLng(session.route)[0] || [10.762622, 106.660172]}
                      zoom={14}
                      style={{ height: '100%', width: '100%' }}
                      zoomControl={false}
                      scrollWheelZoom={false}
                      doubleClickZoom={false}
                      dragging={false}
                    >
                      <TileLayer
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                      />
                      <Polyline
                        positions={getRouteAsLatLng(session.route)}
                        pathOptions={{
                          color: "#00FFB2",
                          weight: 3,
                          opacity: 0.8
                        }}
                      />
                    </MapContainer>
                  </Box>
                )}
              </Stack>
            </Paper>
          ))
        )}
      </Container>
    </Box>
  )
}