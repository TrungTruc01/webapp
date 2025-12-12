import { Box, Chip, Container, IconButton, Paper, Stack, Typography, CircularProgress } from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import CalendarTodayIcon from '@mui/icons-material/CalendarToday'
import FiberManualRecordIcon from '@mui/icons-material/FiberManualRecord'
import KeyboardArrowLeftIcon from '@mui/icons-material/KeyboardArrowLeft'
import KeyboardArrowRightIcon from '@mui/icons-material/KeyboardArrowRight'
import { useMemo, useState, useEffect, useCallback } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useActivityLogs } from '../../hooks/useFirebase'
import { sendAIMessage } from '../../services/aiChat'

type Workout = { title: string; durationMin: number; kcal: number; percent: number }

// Firebase data will be aggregated per day; fallback mock removed

function formatDate(d: Date) {
  const y = d.getFullYear(); const m = String(d.getMonth()+1).padStart(2,'0'); const dd = String(d.getDate()).padStart(2,'0')
  return `${y}-${m}-${dd}`
}

export function ReportsCalendar() {
  const navigate = useNavigate()
  const location = useLocation()
  const [selectedDate, setSelectedDate] = useState<Date>(new Date())
  const [cursorDate, setCursorDate] = useState<Date>(new Date())
  const { logs: activityLogs } = useActivityLogs(200)
  const [aiReminder, setAiReminder] = useState<string>('')
  const [aiLoading, setAiLoading] = useState(false)
  const [aiError, setAiError] = useState<string | null>(null)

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

  // Build map date -> workouts from Firebase logs
  const workoutsByDay = useMemo(() => {
    const map: Record<string, Workout[]> = {}
    activityLogs.forEach((log: any) => {
      const key = formatDate(new Date(log.date))
      const durationMin = Math.round(Number(log.duration || log.totalDuration || 0))
      const kcal = Math.round(Number(log.calories || 0))
      const title = String(log.title || log.type || 'Hoạt động')
      const percent = Math.min(100, Math.round((durationMin / 60) * 100))
      const item: Workout = { title, durationMin, kcal, percent }
      if (!map[key]) map[key] = []
      map[key].push(item)
    })
    return map
  }, [activityLogs])

  const list = workoutsByDay[formatDate(selectedDate)] || []

  const isToday = (date: Date) => {
    const today = new Date()
    return date.getDate() === today.getDate() && 
           date.getMonth() === today.getMonth() && 
           date.getFullYear() === today.getFullYear()
  }

  const buildDailySummaryPrompt = useCallback(
    (dateKey: string) => {
      const workouts = workoutsByDay[dateKey] || []
      const hasWorkouts = workouts.length > 0
      const dateLabel = dateKey

      if (!hasWorkouts) {
        return `
Bạn là AI Coach của ứng dụng T-Zone.
Hôm nay (${dateLabel}) người dùng chưa có bản ghi hoạt động nào.
Hãy đưa ra tối đa 2 câu gợi ý rất ngắn (≤20 từ/câu), bằng tiếng Việt, khích lệ người dùng vận động nhẹ nhàng hoặc nghỉ ngơi chủ động.
Luôn nhắc “AI gợi ý” trong câu cuối. Không dùng quá nhiều emoji.
        `.trim()
      }

      const totalDuration = workouts.reduce((sum, w) => sum + (w.durationMin || 0), 0)
      const totalKcal = workouts.reduce((sum, w) => sum + (w.kcal || 0), 0)
      const titles = workouts.map(w => w.title).join(', ')

      return `
Bạn là AI Coach của ứng dụng T-Zone.
Phân tích nhanh hoạt động trong ngày ${dateLabel}:
- Tổng thời lượng: khoảng ${totalDuration} phút, tổng năng lượng ${totalKcal} kcal.
- Các buổi chính: ${titles || 'không xác định'}.
Hãy tóm tắt trạng thái ngày này và đưa ra tối đa 2 câu gợi ý rất ngắn (≤20 từ/câu) giúp người dùng cải thiện hoặc duy trì thói quen.
Luôn nhắc “AI gợi ý” trong câu cuối. Không dùng quá nhiều emoji.
      `.trim()
    },
    [workoutsByDay]
  )

  const fetchAiReminder = useCallback(
    async (date: Date) => {
      const dateKey = formatDate(date)
      const workouts = workoutsByDay[dateKey] || []

      // Nếu không có hoạt động trong ngày, dùng nhắc nhở cục bộ, không gọi API AI
      if (!workouts.length) {
        setAiError(null)
        setAiLoading(false)
        setAiReminder(
          'Hôm nay bạn chưa ghi nhận hoạt động nào. Thử đi bộ nhẹ, giãn cơ hoặc nghỉ ngơi chủ động để cơ thể phục hồi tốt hơn (AI gợi ý).'
        )
        return
      }

      const prompt = buildDailySummaryPrompt(dateKey)
      try {
        setAiLoading(true)
        setAiError(null)
        const { message } = await sendAIMessage(prompt, 'Báo cáo - số liệu thống kê', 'report')
        setAiReminder(message?.text?.trim() || '')
      } catch (err) {
        console.error('Daily AI reminder error:', err)
        setAiError('Không lấy được nhắc nhở từ AI, thử lại sau nhé.')
      } finally {
        setAiLoading(false)
      }
    },
    [buildDailySummaryPrompt, workoutsByDay]
  )

  // Debounce khi đổi ngày để tránh spam API (giảm nguy cơ 429 Too Many Requests)
  useEffect(() => {
    setAiLoading(true)
    const timer = setTimeout(() => {
      void fetchAiReminder(selectedDate)
    }, 700)
    return () => {
      clearTimeout(timer)
    }
  }, [selectedDate, fetchAiReminder])

  return (
    <Container 
      maxWidth={false} 
      sx={{ 
        px: 0, 
        py: 0, 
        pb: 0,
        bgcolor: '#0B0C0E',
        minHeight: '100vh'
      }}
    >
      {/* Header */}
      <Stack direction="row" alignItems="center" spacing={2} sx={{ mb: 4, px: 0, pt: 3 }}>
        <IconButton 
          onClick={() => {
          const fromHome = (location.state as any)?.from === 'home'
          navigate(fromHome ? '/' : '/reports')
          }}
          sx={{
            bgcolor: 'rgba(255,255,255,0.05)',
            backdropFilter: 'blur(10px)',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: '12px',
            width: 44,
            height: 44,
            transition: 'all 0.3s ease',
            '&:hover': {
              bgcolor: 'rgba(0, 255, 178, 0.1)',
              border: '1px solid rgba(0, 255, 178, 0.3)',
              transform: 'translateX(-2px)',
              boxShadow: '0 4px 16px rgba(0, 255, 178, 0.2)'
            }
          }}
        >
          <ArrowBackIcon sx={{ color: '#FFFFFF', fontSize: 20 }} />
        </IconButton>
        
        <Stack direction="row" alignItems="center" spacing={1.5} sx={{ flex: 1 }}>
          <Typography 
            variant="h5" 
            sx={{ 
              fontWeight: 900, 
              fontSize: '26px',
              fontFamily: 'Inter, Poppins, sans-serif',
              background: 'linear-gradient(135deg, #FFFFFF, rgba(255,255,255,0.7))',
              backgroundClip: 'text',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent'
            }}
          >
            Báo cáo tháng
          </Typography>
          <CalendarTodayIcon 
            sx={{ 
              color: '#00FFB2', 
              fontSize: 24,
              opacity: 0.8,
              filter: 'drop-shadow(0 0 8px rgba(0, 255, 178, 0.4))'
            }} 
          />
        </Stack>
      </Stack>

      {/* AI Daily Reminder - đặt lên đầu để người dùng thấy ngay */}
      <Paper
        elevation={0}
        sx={{
          mx: 0,
          mb: 3,
          p: 2.5,
          borderRadius: '18px',
          background: 'rgba(37,99,235,0.18)',
          border: '1px solid rgba(59,130,246,0.5)',
          boxShadow: '0 8px 24px rgba(37,99,235,0.35)',
          position: 'relative',
          overflow: 'hidden'
        }}
      >
        <Box
          sx={{
            position: 'absolute',
            top: -60,
            right: -60,
            width: 160,
            height: 160,
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(59,130,246,0.25) 0%, transparent 70%)',
            filter: 'blur(40px)',
            pointerEvents: 'none'
          }}
        />
        <Stack direction="row" alignItems="flex-start" spacing={1.5}>
          <Box
            sx={{
              width: 38,
              height: 38,
              borderRadius: '999px',
              background: 'linear-gradient(135deg, #22c55e, #3b82f6)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 0 18px rgba(59,130,246,0.8)',
              flexShrink: 0
            }}
          >
            <Typography sx={{ fontSize: 20 }}>🤖</Typography>
          </Box>
          <Box sx={{ flex: 1 }}>
            <Typography
              variant="subtitle2"
              sx={{
                mb: 0.5,
                fontWeight: 700,
                fontSize: '15px',
                color: 'rgba(255,255,255,0.95)',
                fontFamily: 'Inter, Poppins, sans-serif'
              }}
            >
              Gợi ý hôm nay từ AI
            </Typography>
            <Typography
              variant="body2"
              sx={{
                color: 'rgba(255,255,255,0.9)',
                fontSize: '13px',
                whiteSpace: 'pre-line',
                fontFamily: 'Inter, Poppins, sans-serif'
              }}
            >
              {aiLoading
                ? ''
                : aiError
                ? aiError
                : aiReminder || 'AI đang chuẩn bị gợi ý cho bạn, vui lòng chờ trong giây lát.'}
            </Typography>
            {aiLoading && (
              <Box sx={{ mt: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
                <CircularProgress size={16} sx={{ color: '#60a5fa' }} />
                <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)' }}>
                  AI đang phân tích dữ liệu ngày này...
                </Typography>
              </Box>
            )}
          </Box>
        </Stack>
      </Paper>

      {/* Calendar Card - Glassmorphism */}
      <Paper 
        elevation={0}
        sx={{ 
          p: 3,
          borderRadius: '18px',
          mb: 3,
          background: 'rgba(42, 42, 42, 0.4)',
          backdropFilter: 'blur(30px)',
          border: '1px solid rgba(255,255,255,0.1)',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3), 0 0 0 1px rgba(255,255,255,0.05)',
          position: 'relative',
          overflow: 'hidden'
        }}
      >
        {/* Subtle glow effect */}
        <Box sx={{
          position: 'absolute',
          top: -100,
          right: -100,
          width: 200,
          height: 200,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(0, 255, 178, 0.1) 0%, transparent 70%)',
          filter: 'blur(60px)',
          pointerEvents: 'none'
        }} />
        
        {/* Month Navigation */}
        <Stack 
          direction="row" 
          justifyContent="space-between" 
          alignItems="center" 
          sx={{ mb: 3, position: 'relative' }}
        >
          <IconButton 
            onClick={()=>setCursorDate(new Date(cursorDate.getFullYear(), cursorDate.getMonth()-1, Math.min(selectedDate.getDate(), 28)))}
            sx={{
              width: 40,
              height: 40,
              bgcolor: 'rgba(255,255,255,0.05)',
              border: '1px solid rgba(255,255,255,0.08)',
              transition: 'all 0.3s ease',
              '&:hover': {
                bgcolor: 'rgba(0, 255, 178, 0.1)',
                border: '1px solid rgba(0, 255, 178, 0.3)',
                transform: 'translateX(-2px)'
              }
            }}
          >
            <KeyboardArrowLeftIcon sx={{ color: '#FFFFFF', fontSize: 24 }} />
          </IconButton>
          
          <Typography 
            variant="h6"
            sx={{
              fontWeight: 700,
              fontSize: '18px',
              fontFamily: 'Inter, Poppins, sans-serif',
              color: '#FFFFFF',
              letterSpacing: '0.5px'
            }}
          >
            Tháng {cursorDate.getMonth()+1} / {cursorDate.getFullYear()}
          </Typography>
          
          <IconButton 
            onClick={()=>setCursorDate(new Date(cursorDate.getFullYear(), cursorDate.getMonth()+1, Math.min(selectedDate.getDate(), 28)))}
            sx={{
              width: 40,
              height: 40,
              bgcolor: 'rgba(255,255,255,0.05)',
              border: '1px solid rgba(255,255,255,0.08)',
              transition: 'all 0.3s ease',
              '&:hover': {
                bgcolor: 'rgba(0, 255, 178, 0.1)',
                border: '1px solid rgba(0, 255, 178, 0.3)',
                transform: 'translateX(2px)'
              }
            }}
          >
            <KeyboardArrowRightIcon sx={{ color: '#FFFFFF', fontSize: 24 }} />
          </IconButton>
        </Stack>

        {/* Calendar Grid */}
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 1, mb: 1 }}>
          {weekdays.map((w)=> (
            <Typography 
              key={w} 
              variant="caption" 
              align="center" 
              sx={{
                color: 'rgba(255,255,255,0.5)',
                fontWeight: 700,
                fontSize: '12px',
                fontFamily: 'Inter, Poppins, sans-serif',
                letterSpacing: '0.5px',
                mb: 1
              }}
            >
              {w}
            </Typography>
          ))}
        </Box>

        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 1 }}>
          {days.map((d,i)=>{
            const key = d ? formatDate(d) : `empty-${i}`
            const hasWorkout = d ? Boolean(workoutsByDay[formatDate(d)]) : false
            const isSelected = d ? formatDate(d) === formatDate(selectedDate) : false
            const isTodayDate = d ? isToday(d) : false
            
            return (
              <Box 
                key={key} 
                onClick={()=> d && setSelectedDate(d)} 
                sx={{
                  height: 48,
                  borderRadius: '12px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  position: 'relative',
                  cursor: d ? 'pointer' : 'default',
                  bgcolor: isSelected 
                    ? 'rgba(0, 255, 178, 0.15)' 
                    : 'transparent',
                  border: isTodayDate && !isSelected
                    ? '2px solid rgba(0, 255, 178, 0.6)'
                    : isSelected
                    ? '2px solid #00FFB2'
                    : '1px solid rgba(255,255,255,0.06)',
                  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                  boxShadow: isSelected 
                    ? '0 4px 16px rgba(0, 255, 178, 0.3), inset 0 0 20px rgba(0, 255, 178, 0.1)' 
                    : isTodayDate
                    ? '0 0 16px rgba(0, 255, 178, 0.2)'
                    : 'none',
                  '&:hover': d ? {
                    bgcolor: isSelected 
                      ? 'rgba(0, 255, 178, 0.2)' 
                      : 'rgba(255,255,255,0.08)',
                    border: isSelected 
                      ? '2px solid #00FFB2'
                      : '1px solid rgba(0, 255, 178, 0.4)',
                    transform: 'translateY(-2px) scale(1.05)',
                    boxShadow: '0 6px 20px rgba(0, 255, 178, 0.2)'
                  } : {}
                }}
              >
                {d && (
                  <>
                    <Typography 
                      variant="body2" 
                      sx={{
                        fontWeight: isSelected || isTodayDate ? 700 : 500,
                        fontSize: '14px',
                        color: isSelected || isTodayDate ? '#00FFB2' : '#FFFFFF',
                        fontFamily: 'Inter, Poppins, sans-serif',
                        textShadow: isSelected ? '0 0 8px rgba(0, 255, 178, 0.5)' : 'none'
                      }}
                    >
                      {d.getDate()}
                    </Typography>
                    {hasWorkout && (
                      <FiberManualRecordIcon 
                        sx={{ 
                          fontSize: 6, 
                          color: '#00FFB2',
                          mt: 0.3,
                          filter: 'drop-shadow(0 0 4px rgba(0, 255, 178, 0.6))'
                        }} 
                      />
                    )}
                  </>
                )}
              </Box>
            )
          })}
        </Box>
      </Paper>

      {/* Day Details Card - Glassmorphism */}
      <Paper 
        elevation={0}
        sx={{ 
          p: 3,
          borderRadius: '18px',
          background: 'rgba(42, 42, 42, 0.4)',
          backdropFilter: 'blur(30px)',
          border: '1px solid rgba(255,255,255,0.1)',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3), 0 0 0 1px rgba(255,255,255,0.05)',
          position: 'relative',
          overflow: 'hidden'
        }}
      >
        {/* Subtle glow effect */}
        <Box sx={{
          position: 'absolute',
          bottom: -80,
          left: -80,
          width: 160,
          height: 160,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(0, 255, 178, 0.08) 0%, transparent 70%)',
          filter: 'blur(60px)',
          pointerEvents: 'none'
        }} />

        <Typography 
          variant="h6" 
          sx={{ 
            mb: 2.5,
            fontWeight: 700,
            fontSize: '17px',
            fontFamily: 'Inter, Poppins, sans-serif',
            color: '#FFFFFF',
            position: 'relative'
          }}
        >
          Chi tiết ngày {formatDate(selectedDate)}
        </Typography>
        
        <Stack spacing={1.5} sx={{ position: 'relative' }}>
          {list.map((w, idx) => (
            <Box 
              key={idx}
              sx={{
                p: 2,
                borderRadius: '16px',
                background: 'rgba(60, 60, 60, 0.3)',
                backdropFilter: 'blur(10px)',
                border: '1px solid rgba(255,255,255,0.08)',
                transition: 'all 0.3s ease',
                '&:hover': {
                  background: 'rgba(60, 60, 60, 0.5)',
                  border: '1px solid rgba(0, 255, 178, 0.3)',
                  transform: 'translateX(4px)',
                  boxShadow: '0 4px 16px rgba(0, 255, 178, 0.15)'
                }
              }}
            >
              <Stack direction="row" alignItems="center" spacing={1.5} flexWrap="wrap">
                <Typography 
                  variant="body2" 
                  sx={{ 
                    flex: 1, 
                    minWidth: '150px',
                    fontWeight: 600,
                    fontSize: '14px',
                    color: '#FFFFFF',
                    fontFamily: 'Inter, Poppins, sans-serif'
                  }}
                >
                  {w.title}
                </Typography>
                <Chip 
                  size="small" 
                  label={`${w.durationMin}p`}
                  sx={{
                    bgcolor: 'rgba(0, 255, 178, 0.1)',
                    color: '#00FFB2',
                    border: '1px solid rgba(0, 255, 178, 0.3)',
                    fontWeight: 600,
                    fontSize: '12px',
                    fontFamily: 'Inter, Poppins, sans-serif'
                  }}
                />
                <Chip 
                  size="small" 
                  label={`${w.kcal} kcal`}
                  sx={{
                    bgcolor: 'rgba(255, 178, 0, 0.1)',
                    color: '#FFB200',
                    border: '1px solid rgba(255, 178, 0, 0.3)',
                    fontWeight: 600,
                    fontSize: '12px',
                    fontFamily: 'Inter, Poppins, sans-serif'
                  }}
                />
                <Chip 
                  size="small" 
                  label={`${w.percent}%`}
                  sx={{
                    bgcolor: 'rgba(0, 255, 178, 0.15)',
                    color: '#00FFB2',
                    border: '1px solid rgba(0, 255, 178, 0.4)',
                    fontWeight: 700,
                    fontSize: '12px',
                    fontFamily: 'Inter, Poppins, sans-serif',
                    boxShadow: '0 0 12px rgba(0, 255, 178, 0.2)'
                  }}
                />
            </Stack>
            </Box>
          ))}
          
          {!list.length && (
            <Box
              sx={{
                p: 4,
                textAlign: 'center',
                borderRadius: '16px',
                background: 'rgba(60, 60, 60, 0.2)',
                border: '1px dashed rgba(255,255,255,0.1)'
              }}
            >
              <Typography 
                variant="body2" 
                sx={{
                  color: 'rgba(255,255,255,0.4)',
                  fontSize: '14px',
                  fontFamily: 'Inter, Poppins, sans-serif',
                  fontStyle: 'italic'
                }}
              >
                Không có hoạt động trong ngày.
              </Typography>
            </Box>
          )}
        </Stack>
      </Paper>
    </Container>
  )
}


