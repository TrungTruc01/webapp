import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Box,
  Stack,
  Typography,
  IconButton,
  ToggleButtonGroup,
  ToggleButton,
  Paper,
  CircularProgress,
} from '@mui/material'
import {
  ArrowBackIosNew,
  AccessTime,
  Map as MapIcon,
  LocalFireDepartment,

 
  DirectionsRun,
  ChevronRight,
} from '@mui/icons-material'
import { runningService, RunningSession } from '../../services/runningService'

type SessionDisplay = {
  id: string
  date: Date
  distance: number
  duration: number
  calories: number
}

type PeriodBlock = {
  key: string
  label: string
  totalDistance: number
  totalDuration: number
  totalCalories: number
  sessions: SessionDisplay[]
}

const formatDuration = (seconds: number) => {
  const hrs = Math.floor(seconds / 3600)
  const mins = Math.floor((seconds % 3600) / 60)
  const secs = seconds % 60
  const pad = (val: number) => val.toString().padStart(2, '0')
  return hrs > 0 ? `${hrs}:${pad(mins)}:${pad(secs)}` : `${mins}:${pad(secs)}`
}

const formatDateShort = (date: Date) => {
  return date.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit'
  })
}

const startOfWeek = (date: Date) => {
  const d = new Date(date)
  const diff = (d.getDay() + 6) % 7
  d.setDate(d.getDate() - diff)
  d.setHours(0, 0, 0, 0)
  return d
}

const startOfMonth = (date: Date) => {
  const d = new Date(date.getFullYear(), date.getMonth(), 1)
  d.setHours(0, 0, 0, 0)
  return d
}

const formatWeekLabel = (start: Date) => {
  const end = new Date(start)
  end.setDate(start.getDate() + 6)
  return `${start.toLocaleDateString('vi-VN', { day: 'numeric', month: 'numeric' })} - ${end.toLocaleDateString('vi-VN', { day: 'numeric', month: 'numeric' })}`
}

const formatMonthLabel = (start: Date) => {
  return start.toLocaleDateString('vi-VN', { month: 'long', year: 'numeric' })
}

const buildBlocks = (sessions: SessionDisplay[], mode: 'week' | 'month'): PeriodBlock[] => {
  const map = new Map<string, PeriodBlock>()
  sessions.forEach(session => {
    const keyDate = mode === 'week' ? startOfWeek(session.date) : startOfMonth(session.date)
    const key = `${mode}-${keyDate.toISOString()}`
    if (!map.has(key)) {
      map.set(key, {
        key,
        label: mode === 'week' ? formatWeekLabel(keyDate) : formatMonthLabel(keyDate),
        totalDistance: 0,
        totalDuration: 0,
        totalCalories: 0,
        sessions: [],
      })
    }
    const block = map.get(key)!
    block.sessions.push(session)
    block.totalDistance += session.distance
    block.totalDuration += session.duration
    block.totalCalories += session.calories
  })

  return Array.from(map.values()).sort((a, b) => {
    const aDate = new Date(a.key.split('-')[1] || '')
    const bDate = new Date(b.key.split('-')[1] || '')
    return bDate.getTime() - aDate.getTime()
  })
}

export function RunHistory() {
  const navigate = useNavigate()
  const [sessions, setSessions] = useState<SessionDisplay[]>([])
  const [loading, setLoading] = useState(true)
  const [viewMode, setViewMode] = useState<'week' | 'month'>('week')

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true)
        const userSessions: RunningSession[] = await runningService.getUserSessions()
        const normalized: SessionDisplay[] = userSessions.map((session, idx) => {
          const ts: any = session.startTime
          const date =
            ts?.toDate?.() ||
            (typeof ts?.seconds === 'number' ? new Date(ts.seconds * 1000) : new Date())
          return {
            id: session.id || `session-${idx}`,
            date,
            distance: session.distance || 0,
            duration: session.duration || 0,
            calories: session.calories || 0,
          }
        })
        normalized.sort((a, b) => b.date.getTime() - a.date.getTime())
        setSessions(normalized)
      } catch (err) {
        console.error('Error loading run history:', err)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const groupedBlocks = useMemo(() => buildBlocks(sessions, viewMode), [sessions, viewMode])

  if (loading) {
    return (
      <Box sx={{ minHeight: '100vh', bgcolor: '#0E0E0E', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <CircularProgress color="inherit" />
      </Box>
    )
  }

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#0B0B0F', pb: 4 }}>
      <Stack direction="row" alignItems="center" sx={{ px: 2, pt: 1, pb: 0.5 }} spacing={1.5}>
        <IconButton onClick={() => navigate(-1)} sx={{ color: '#fff' }}>
          <ArrowBackIosNew fontSize="small" />
        </IconButton>
          <Typography sx={{ 
            color: '#fff', 
            fontSize: 17, 
            fontWeight: 600,
            letterSpacing: 0.2
          }}>
            Lịch sử chạy bộ
          </Typography>
      </Stack>
      <Stack direction="row" spacing={1} alignItems="center" sx={{ flex: 1, justifyContent: 'center', px: 2 }}>
          
          <ToggleButtonGroup
            value={viewMode}
            exclusive
            onChange={(_, value) => value && setViewMode(value)}
            sx={{
              borderRadius: 999,
              bgcolor: 'rgba(255,255,255,0.08)',
              '.MuiToggleButtonGroup-grouped': {
                border: 'none',
                textTransform: 'none',
                px: 2.5,
                color: 'rgba(255,255,255,0.6)',
                fontWeight: 600,
              },
              '.Mui-selected': {
                bgcolor: '#1F1F26 !important',
                color: '#fff',
              },
            }}
          >
            <ToggleButton value="week">Các tuần</ToggleButton>
            <ToggleButton value="month">Các tháng</ToggleButton>
          </ToggleButtonGroup>
        </Stack>
      <Box sx={{ px: 2, pt: 2 }}>
        {groupedBlocks.length === 0 ? (
          <Paper sx={{ p: 4, borderRadius: 3, background: 'rgba(255,255,255,0.04)', textAlign: 'center' }}>
            <Typography variant="h6" sx={{ color: 'rgba(255,255,255,0.8)' }}>Chưa có dữ liệu</Typography>
            <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.5)' }}>
              Hãy bắt đầu một buổi chạy để xem lịch sử.
            </Typography>
          </Paper>
        ) : (
          groupedBlocks.map(block => (
            <Stack key={block.key} spacing={1.5} sx={{ mb: 3 }}>
              <Paper
                sx={{
                  p: 2,
                  borderRadius: 1,
                  background: '#050506',
                  border: '1px solid rgba(255,255,255,0.04)',
                  boxShadow: '0 12px 30px rgba(0,0,0,0.45)',
                }}
              >
                <Typography sx={{ color: '#fff', fontWeight: 800, fontSize: 18 }}>{block.label}</Typography>
                <Stack direction="row" spacing={2.5} sx={{ alignItems: 'center', mt: 1.2 }}>
                  <Stack direction="row" spacing={0.7} alignItems="center">
                    <AccessTime sx={{ fontSize: 20, color: '#7CFF90' }} />
                    <Typography sx={{ color: '#7CFF90', fontWeight: 700 }}>
                      {formatDuration(Math.round(block.totalDuration))}
                    </Typography>
                  </Stack>
                  <Stack direction="row" spacing={0.7} alignItems="center">
                    <MapIcon sx={{ fontSize: 20, color: '#F1B56E' }} />
                    <Typography sx={{ color: '#F1B56E', fontWeight: 700 }}>
                      {Math.round(block.totalDistance)} km
                    </Typography>
                  </Stack>
                  <Stack direction="row" spacing={0.7} alignItems="center">
                    <LocalFireDepartment sx={{ fontSize: 20, color: '#FF6B6B' }} />
                    <Typography sx={{ color: '#FF6B6B', fontWeight: 700 }}>
                      {Math.round(block.totalCalories)} cal
                    </Typography>
                  </Stack>
                </Stack>
              </Paper>

              <Paper
                sx={{
                  borderRadius: 1,
                  background: '#040407',
                  border: '1px solid rgba(255,255,255,0.04)',
                  overflow: 'hidden',
                }}
              >
                {block.sessions.map((session, idx) => (
                    <Stack
                      key={session.id + idx}
                      direction="row"
                      alignItems="center"
                      spacing={1.5}
                      sx={{
                        px: 1.6,
                        py: 1.4,
                        borderBottom:
                          idx !== block.sessions.length - 1 ? '1px solid rgba(255,255,255,0.05)' : 'none',
                      }}
                    >
                      <Box
                        sx={{
                          width: 38,
                          height: 38,
                          borderRadius: '50%',
                          bgcolor: '#23C552',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <DirectionsRun sx={{ color: '#021B0E', fontSize: 20 }} />
                      </Box>
                      <Stack spacing={0.2} sx={{ flex: 1 }}>
                        <Typography sx={{ color: '#fff', fontWeight: 800, fontSize: 17, lineHeight: 1 }}>
                          {Math.round(session.distance)} km
                        </Typography>
                        <Typography sx={{ color: '#B8BAC6', fontWeight: 500, lineHeight: 1.2 }}>Chạy bộ</Typography>
                        <Stack direction="row" spacing={2} sx={{ color: '#8A8DA2', fontSize: 13 }}>
                          <Typography>{formatDuration(session.duration)}</Typography>
                          <Typography>{Math.round(session.distance)} km</Typography>
                          <Typography>{Math.round(session.calories)} cal</Typography>
                        </Stack>
                      </Stack>
                      <Stack alignItems="flex-end" spacing={0.4}>
                        <Typography sx={{ color: 'rgba(255,255,255,0.7)', fontWeight: 600 }}>
                          {formatDateShort(session.date)}
                        </Typography>
                        <ChevronRight sx={{ color: 'rgba(255,255,255,0.3)' }} />
                      </Stack>
                    </Stack>
                  ))}
              </Paper>
            </Stack>
          ))
        )}
      </Box>
    </Box>
  )
}

