import { Box, Chip, Container, IconButton, Paper, Stack, Typography } from '@mui/material'
import ArrowBackIosNewIcon from '@mui/icons-material/ArrowBackIosNew'
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth'
import CircleIcon from '@mui/icons-material/Circle'
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import { useMemo, useState, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

type Workout = { title: string; durationMin: number; kcal: number; percent: number }

const MOCK_BY_DAY: Record<string, Workout[]> = {
  '2025-01-03': [{ title: 'Chạy 3km nhẹ', durationMin: 24, kcal: 220, percent: 35 }],
  '2025-01-05': [{ title: 'Yoga 20p', durationMin: 20, kcal: 120, percent: 20 }, { title: 'Thiền 15p', durationMin: 15, kcal: 60, percent: 10 }],
  '2025-01-08': [{ title: 'HIIT 12p', durationMin: 12, kcal: 180, percent: 25 }],
}

function formatDate(d: Date) {
  const y = d.getFullYear(); const m = String(d.getMonth()+1).padStart(2,'0'); const dd = String(d.getDate()).padStart(2,'0')
  return `${y}-${m}-${dd}`
}

export function ReportsCalendar() {
  const navigate = useNavigate()
  const location = useLocation()
  const [selectedDate, setSelectedDate] = useState<Date>(new Date())
  const [cursorDate, setCursorDate] = useState<Date>(new Date())

  // Scroll to top when component mounts
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  const days = useMemo(() => {
    const year = cursorDate.getFullYear()
    const month = cursorDate.getMonth()
    const first = new Date(year, month, 1)
    const startDay = first.getDay()
    const daysInMonth = new Date(year, month+1, 0).getDate()
    const cells: (Date|null)[] = []
    for (let i=0;i<startDay;i++) cells.push(null)
    for (let d=1; d<=daysInMonth; d++) cells.push(new Date(year, month, d))
    while (cells.length % 7 !== 0) cells.push(null)
    return cells
  }, [cursorDate])

  const weekdays = ['CN','T2','T3','T4','T5','T6','T7']
  const list = MOCK_BY_DAY[formatDate(selectedDate)] || []

  return (
    <Container maxWidth={false} sx={{ px: 0, py: 2, pb: 10 }}>
      <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1.5 }}>
        <IconButton color="inherit" onClick={() => {
          const fromHome = (location.state as any)?.from === 'home'
          navigate(fromHome ? '/' : '/reports')
        }}>
          <ArrowBackIosNewIcon fontSize="small" />
        </IconButton>
        <Typography variant="h6" fontWeight={800}>Báo cáo theo tháng</Typography>
        <CalendarMonthIcon sx={{ ml: 0.5, opacity: 0.7 }} />
      </Stack>

      <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 3, mb: 2 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
          <IconButton color="inherit" onClick={()=>setCursorDate(new Date(cursorDate.getFullYear(), cursorDate.getMonth()-1, Math.min(selectedDate.getDate(), 28)))}>
            <ChevronLeftIcon />
          </IconButton>
          <Typography variant="subtitle2">{`Tháng ${cursorDate.getMonth()+1}/${cursorDate.getFullYear()}`}</Typography>
          <IconButton color="inherit" onClick={()=>setCursorDate(new Date(cursorDate.getFullYear(), cursorDate.getMonth()+1, Math.min(selectedDate.getDate(), 28)))}>
            <ChevronRightIcon />
          </IconButton>
        </Stack>
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 0.5 }}>
          {weekdays.map((w)=> (<Typography key={w} variant="caption" align="center" color="text.secondary">{w}</Typography>))}
          {days.map((d,i)=>{
            const key = d ? formatDate(d) : `empty-${i}`
            const hasWorkout = d ? Boolean(MOCK_BY_DAY[formatDate(d)]) : false
            const isSelected = d ? formatDate(d) === formatDate(selectedDate) : false
            return (
              <Box key={key} onClick={()=> d && setSelectedDate(d)} sx={{
                height: 44, borderRadius: 2, display: 'grid', placeItems: 'center',
                border: isSelected ? '1px solid rgba(34,197,94,0.8)' : '1px solid rgba(255,255,255,0.08)',
                bgcolor: isSelected ? 'rgba(34,197,94,0.12)' : 'transparent', cursor: d ? 'pointer':'default'
              }}>
                {d && (
                  <Stack alignItems="center" spacing={0}>
                    <Typography variant="caption">{d.getDate()}</Typography>
                    {hasWorkout && <CircleIcon sx={{ fontSize: 6, color: 'success.main' }} />}
                  </Stack>
                )}
              </Box>
            )
          })}
        </Box>
      </Paper>

      <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 3 }}>
        <Typography variant="subtitle2" sx={{ mb: 1 }}>Chi tiết ngày {formatDate(selectedDate)}</Typography>
        <Stack spacing={1}>
          {list.map((w, idx) => (
            <Stack key={idx} direction="row" alignItems="center" spacing={1} sx={{ border: '1px solid rgba(255,255,255,0.08)', borderRadius: 2, p: 1 }}>
              <Typography variant="body2" sx={{ flex: 1 }}>{w.title}</Typography>
              <Chip size="small" label={`${w.durationMin}p`} variant="outlined" />
              <Chip size="small" label={`${w.kcal} kcal`} variant="outlined" />
              <Chip size="small" label={`${w.percent}%`} color="success" variant="outlined" />
            </Stack>
          ))}
          {!list.length && (
            <Typography variant="caption" color="text.secondary">Không có hoạt động trong ngày.</Typography>
          )}
        </Stack>
      </Paper>
    </Container>
  )
}


