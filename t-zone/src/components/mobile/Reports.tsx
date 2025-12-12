import { Box, Container, IconButton, Paper, Stack, Typography, ToggleButtonGroup, ToggleButton, LinearProgress, Button } from '@mui/material'
import IosShareIcon from '@mui/icons-material/IosShare'
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth'
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, BarChart, Bar, Tooltip, CartesianGrid, Brush } from 'recharts'
import { motion } from 'framer-motion'
import { useMemo, useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useActivityLogs } from '../../hooks/useFirebase'
import { sendAIMessage } from '../../services/aiChat'
import jsPDF from 'jspdf'
import 'jspdf-autotable'
import TimelineIcon from '@mui/icons-material/Timeline'
export function Reports() {
  const navigate = useNavigate()
  const { logs: activityLogs, loading: logsLoading } = useActivityLogs(120)

  // UI state
  const [scope, setScope] = useState<'week' | 'month'>('week')
  const [chartType, setChartType] = useState<'line' | 'bar'>('line')
  const [metric, setMetric] = useState<'steps' | 'time' | 'distance'>('steps')
  const [aiAdvice, setAiAdvice] = useState<string>('')
  const [aiLoading, setAiLoading] = useState(false)
  const [aiError, setAiError] = useState<string | null>(null)
  const [selectedMonth, setSelectedMonth] = useState<Date>(() => new Date())

  const getAIModePreference = (): 'friendly' | 'strict' | 'cold' => {
    try {
      const prefs = localStorage.getItem('tz-preferences')
      if (prefs) {
        const parsed = JSON.parse(prefs)
        return parsed.aiMode || 'friendly'
      }
    } catch {}
    return 'friendly'
  }

  const buildMessageByMode = (options: { friendly: string; strict: string; cold: string }) => {
    const mode = getAIModePreference()
    if (mode === 'strict') return options.strict
    if (mode === 'cold') return options.cold
    return options.friendly
  }

  const getToneDirective = (mode: 'friendly' | 'strict' | 'cold') => {
    switch (mode) {
      case 'strict':
        return 'Giọng nghiêm khắc, quyết đoán, đưa yêu cầu rõ ràng, không dùng emoji.'
      case 'cold':
        return 'Giọng trung lập, bám dữ liệu, ngắn gọn, không cảm xúc, không emoji.'
      default:
        return 'Giọng ấm áp, động viên tích cực, có thể dùng emoji nhẹ nhàng.'
    }
  }

  const getNoDataAdvice = () =>
    buildMessageByMode({
      friendly: 'AI cần ít nhất một hoạt động gần đây để phân tích. Thử ghi lại một buổi nhé!',
      strict: 'Không có dữ liệu nên AI không phân tích được. Hoàn tất ngay một buổi tập để nhận gợi ý.',
      cold: 'Thiếu bản ghi vận động. Ghi nhận tối thiểu một hoạt động để kích hoạt gợi ý AI.'
    })

  const getEmptyActivityPrompt = () =>
    buildMessageByMode({
      friendly: 'Hãy thêm một vài hoạt động để AI có thể gợi ý chính xác hơn.',
      strict: 'Chưa đủ dữ liệu. Hoàn thành thêm hoạt động rồi bấm “Làm mới”.',
      cold: 'Không có dữ liệu phù hợp. Cần thêm hoạt động để tiếp tục phân tích.'
    })

  const getAiUnavailableMessage = () =>
    buildMessageByMode({
      friendly: 'AI chưa phản hồi, thử lại sau ít phút nhé.',
      strict: 'AI chưa trả lời. Đợi ổn định rồi bấm lại để nhận chỉ dẫn.',
      cold: 'AI không phản hồi. Hãy thử lại khi hệ thống sẵn sàng.'
    })

  const getAiErrorMessage = () =>
    buildMessageByMode({
      friendly: 'AI gặp sự cố kết nối. Thử lại sau một chút nhé.',
      strict: 'Không lấy được dữ liệu từ AI. Kiểm tra mạng và thử lại.',
      cold: 'AI không thể phản hồi lúc này. Vui lòng thử lại sau.'
    })

  // Scroll to top when component mounts
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  // Generate data from Firebase activity logs
  const weekData = useMemo(() => {
    if (!activityLogs.length) {
      // Still generate Mon->Sun labels with zero values
      const labels = ['Th 2','Th 3','Th 4','Th 5','Th 6','Th 7','CN']
      return labels.map(l => ({ date: l, steps: 0, distance: 0, time: 0, calories: 0, sessions: 0 }))
    }

    // Get current week starting Monday
    const now = new Date()
    const weekday = (now.getDay() + 6) % 7 // Monday=0 ... Sunday=6
    const weekStart = new Date(now)
    weekStart.setDate(now.getDate() - weekday)
    weekStart.setHours(0, 0, 0, 0)

    const labels = ['Th 2','Th 3','Th 4','Th 5','Th 6','Th 7','CN']

    return Array.from({ length: 7 }, (_, i) => {
      const date = new Date(weekStart)
      date.setDate(weekStart.getDate() + i)
      const dateKey = date.toISOString().split('T')[0]

      const dayLogs = activityLogs.filter(log => {
        if (!log.date) return false
        const key = new Date(log.date).toISOString().split('T')[0]
        return key === dateKey
      })

      return {
        date: labels[i],
        steps: dayLogs.reduce((sum, log: any) => sum + (typeof log.steps === 'number' ? log.steps : (log.distance ? Math.round(Number(log.distance) * 1300) : 0)), 0),
        distance: dayLogs.reduce((sum, log) => sum + (log.distance || 0), 0),
        time: dayLogs.reduce((sum, log) => sum + (log.duration || 0), 0),
        calories: dayLogs.reduce((sum, log) => sum + (log.calories || 0), 0),
        sessions: dayLogs.length
      }
    })
  }, [activityLogs])

  const monthData = useMemo(() => {
    // Build data for the current calendar month in ascending day order (1..N)
    const target = new Date(selectedMonth)
    const year = target.getFullYear()
    const month = target.getMonth() // 0-based
    const daysInMonth = new Date(year, month + 1, 0).getDate()

    const dataByDay = Array.from({ length: daysInMonth }, (_, i) => {
      const day = i + 1

      const dayLogs = activityLogs.filter(log => {
        if (!log.date) return false
        const d = new Date(log.date)
        return d.getFullYear() === year && d.getMonth() === month && d.getDate() === day
      })

      return {
        date: day, // show day number 1..N on x-axis
        steps: dayLogs.reduce((sum, log: any) => sum + (typeof log.steps === 'number' ? log.steps : (log.distance ? Math.round(Number(log.distance) * 1300) : 0)), 0),
        distance: dayLogs.reduce((sum, log) => sum + (log.distance || 0), 0),
        time: dayLogs.reduce((sum, log) => sum + (log.duration || 0), 0),
        calories: dayLogs.reduce((sum, log) => sum + (log.calories || 0), 0),
        sessions: dayLogs.length
      }
    })

    return dataByDay
  }, [activityLogs, selectedMonth])

  const goals = {
    daily_steps_goal: 10000,
    daily_distance_goal: 5,
    daily_time_goal: 30,
    daily_calories_goal: 500
  }

  const loading = logsLoading

  const currentRange = useMemo(() => {
    const now = new Date()
    if (scope === 'week') {
      const weekday = (now.getDay() + 6) % 7
      const start = new Date(now)
      start.setDate(now.getDate() - weekday)
      start.setHours(0, 0, 0, 0)
      const end = new Date(start)
      end.setDate(start.getDate() + 6)
      end.setHours(23, 59, 59, 999)
      return { start, end }
    }
    const base = new Date(selectedMonth)
    const start = new Date(base.getFullYear(), base.getMonth(), 1)
    const end = new Date(base.getFullYear(), base.getMonth() + 1, 0)
    end.setHours(23, 59, 59, 999)
    return { start, end }
  }, [scope, selectedMonth])

  const scopedActivityLogs = useMemo(() => {
    if (!activityLogs.length) return []
    const startMs = currentRange.start.getTime()
    const endMs = currentRange.end.getTime()
    return activityLogs.filter(log => {
      if (!log.date) return false
      const time = new Date(log.date).getTime()
      return time >= startMs && time <= endMs
    })
  }, [activityLogs, currentRange])

  // Calculate activities by type from Firebase data
  const activitiesByType = useMemo(() => {
    const types: Record<string, { label: string; icon: string; value: number; goal: number; color: string; formatter: (val: number) => string }> = {
      running: { 
        label: 'Chạy bộ', 
        icon: '🏃', 
        value: 0, 
        goal: 20, // km mỗi tuần
        color: '#22c55e',
        formatter: (val) => `${val.toFixed(1)} km`
      },
      meditation: { 
        label: 'Thiền', 
        icon: '🧘', 
        value: 0, 
        goal: 120, // phút
        color: '#f59e0b',
        formatter: (val) => `${Math.round(val)} phút`
      },
      workout: { 
        label: 'Tập luyện', 
        icon: '💪', 
        value: 0, 
        goal: 200, // phút
        color: '#8b5cf6',
        formatter: (val) => `${Math.round(val)} phút`
      },
      nutrition: { 
        label: 'Dinh dưỡng', 
        icon: '🥗', 
        value: 0, 
        goal: 21, // bữa lành mạnh/tuần
        color: '#ef4444',
        formatter: (val) => `${Math.round(val)} bữa`
      }
    }

    // Calculate values from activity logs
    scopedActivityLogs.forEach(log => {
      if (!types[log.type]) return
      if (log.type === 'nutrition') {
        types.nutrition.value += 1
      } else if (log.type === 'running' && typeof log.distance === 'number') {
        types.running.value += log.distance
      } else {
        types[log.type].value += log.duration || 0
      }
    })

    return Object.values(types)
  }, [scopedActivityLogs])

  // Calculate totals
  const totals = useMemo(() => {
    const currentData = scope === 'week' ? weekData : monthData
    return {
      steps: currentData.reduce((sum, day) => sum + day.steps, 0),
      distance: currentData.reduce((sum, day) => sum + day.distance, 0),
      time: currentData.reduce((sum, day) => sum + day.time, 0),
      calories: currentData.reduce((sum, day) => sum + day.calories, 0)
    }
  }, [weekData, monthData, scope])

  const generateAiAdvice = useCallback(async () => {
    if (!scopedActivityLogs.length) {
      setAiAdvice(getNoDataAdvice())
      return
    }

    const currentData = scope === 'week' ? weekData : monthData
    const activeDays = currentData.filter(day => day.sessions > 0).length
    const avgSteps = currentData.length ? Math.round(totals.steps / currentData.length) : 0
    const avgTime = currentData.length ? Math.round(totals.time / currentData.length) : 0
    const topActivity = [...activitiesByType].sort((a, b) => b.value - a.value)[0]
    const typeSummary = activitiesByType
      .map(type => `${type.label}: ${type.formatter(type.value)} (mục tiêu ${type.goal})`)
      .join('\n')
    const aiMode = getAIModePreference()
    const toneDirective = getToneDirective(aiMode)

    const prompt = `
Bạn là AI huấn luyện viên cá nhân của ứng dụng T-Zone. Phân tích dữ liệu ${scope === 'week' ? 'tuần' : 'tháng'} mới nhất của tôi bên dưới và trả lời bằng tiếng Việt, tối đa 3 gợi ý dạng gạch đầu dòng, mỗi gợi ý 1 câu ngắn (≤25 từ).
- Tổng bước: ${totals.steps.toLocaleString()} (${avgSteps}/ngày, ${activeDays}/${currentData.length} ngày hoạt động)
- Tổng thời gian: ${Math.round(totals.time)} phút (trung bình ${avgTime} phút/ngày), quãng đường ${totals.distance.toFixed(1)} km, calories ${Math.round(totals.calories)}
- Hoạt động nổi bật: ${topActivity ? `${topActivity.label} ${topActivity.formatter(topActivity.value)} / mục tiêu ${topActivity.goal}` : 'Chưa có dữ liệu nổi bật'}
- Phân bổ theo loại:
${typeSummary}

Giọng điệu yêu cầu: ${toneDirective}
Yêu cầu: gợi ý phải bám sát dữ liệu trên, bao gồm ít nhất một ý về vận động và một ý về phục hồi/dinh dưỡng/ngủ nghỉ. Luôn nhắc “AI đề xuất” trong câu kết.
    `.trim()

    try {
      setAiLoading(true)
      setAiError(null)
      const { message } = await sendAIMessage(prompt, undefined, 'report')
      setAiAdvice(message?.text?.trim() || getAiUnavailableMessage())
    } catch (err) {
      console.error('AI advice error:', err)
      setAiError(getAiErrorMessage())
    } finally {
      setAiLoading(false)
    }
  }, [scopedActivityLogs, scope, weekData, monthData, totals, activitiesByType])

  useEffect(() => {
    if (!scopedActivityLogs.length) {
      setAiAdvice(getNoDataAdvice())
      return
    }
    generateAiAdvice()
  }, [scopedActivityLogs, generateAiAdvice])

  // Pinch/zoom + pan state (month only)
  const [range, setRange] = useState<{ start: number; end: number }>({ start: 0, end: 0 })
  const monthLength = monthData.length
  useEffect(() => {
    if (scope === 'month') {
      setRange({ start: 0, end: Math.max(0, monthLength - 1) })
    }
  }, [scope, monthLength])

  const clampRange = (start: number, end: number) => {
    if (monthLength === 0) return { start: 0, end: 0 }
    const s = Math.max(0, Math.min(start, monthLength - 1))
    const e = Math.max(s, Math.min(end, monthLength - 1))
    return { start: s, end: e }
  }

  const zoomAround = (centerIdx: number, factor: number) => {
    const length = range.end - range.start + 1
    const newLength = Math.max(5, Math.min(monthLength, Math.round(length / factor)))
    const half = Math.floor(newLength / 2)
    const s = centerIdx - half
    const e = s + newLength - 1
    setRange(clampRange(s, e))
  }

  const panBy = (deltaIdx: number) => {
    setRange(prev => clampRange(prev.start + deltaIdx, prev.end + deltaIdx))
  }

  const touchRef = useRef({ lastX: 0, lastDist: 0, mode: 'none' as 'none' | 'pan' | 'pinch' })

  const onWheel = (e: any) => {
    if (scope !== 'month' || monthLength === 0) return
    const direction = e.deltaY > 0 ? 1 : -1
    const center = Math.round((range.start + range.end) / 2)
    zoomAround(center, direction > 0 ? 0.9 : 1.1)
  }

  const onTouchStart = (e: any) => {
    if (scope !== 'month') return
    if (e.touches.length === 1) {
      touchRef.current.mode = 'pan'
      touchRef.current.lastX = e.touches[0].clientX
    } else if (e.touches.length === 2) {
      touchRef.current.mode = 'pinch'
      const dx = e.touches[0].clientX - e.touches[1].clientX
      const dy = e.touches[0].clientY - e.touches[1].clientY
      touchRef.current.lastDist = Math.hypot(dx, dy)
    }
  }

  const onTouchMove = (e: any) => {
    if (scope !== 'month') return
    if (touchRef.current.mode === 'pan' && e.touches.length === 1) {
      const x = e.touches[0].clientX
      const deltaPx = x - touchRef.current.lastX
      touchRef.current.lastX = x
      if (Math.abs(deltaPx) > 8) panBy(deltaPx > 0 ? -1 : 1)
    } else if (touchRef.current.mode === 'pinch' && e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX
      const dy = e.touches[0].clientY - e.touches[1].clientY
      const dist = Math.hypot(dx, dy)
      const factor = dist / (touchRef.current.lastDist || dist)
      touchRef.current.lastDist = dist
      const center = Math.round((range.start + range.end) / 2)
      zoomAround(center, factor)
    }
  }

  const onTouchEnd = () => {
    touchRef.current.mode = 'none'
  }

  // Common helpers for chart
  const currentData = useMemo(() => {
    if (scope === 'week') return weekData
    if (monthData.length === 0) return monthData
    const { start, end } = range
    return monthData.slice(start, end + 1)
  }, [scope, weekData, monthData, range])
  const maxSteps = useMemo(() => currentData.reduce((m, d) => Math.max(m, d.steps || 0), 0), [currentData])

  const handleMonthNavigate = (direction: 'prev' | 'next') => {
    setSelectedMonth(prev => {
      const next = new Date(prev)
      next.setMonth(prev.getMonth() + (direction === 'prev' ? -1 : 1))
      return next
    })
  }

  const formattedMonthLabel = useMemo(() => {
    if (scope !== 'month') return ''
    return selectedMonth.toLocaleDateString('vi-VN', { month: 'long', year: 'numeric' })
  }, [scope, selectedMonth])

  useEffect(() => {
    if (scope === 'week') {
      setSelectedMonth(new Date())
    }
  }, [scope])

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload || !payload.length) return null
    const item = payload[0]
    const unit = metric === 'steps' ? 'bước' : metric === 'time' ? 'phút' : 'km'
    const value = metric === 'distance' ? (Number(item.value).toFixed(2)) : Math.round(Number(item.value))
    return (
      <Paper
        elevation={0}
        sx={{
          px: 1.5,
          py: 1,
          borderRadius: '12px',
          background: 'rgba(17,24,39,0.7)',
          border: '1px solid rgba(255,255,255,0.12)'
        }}
      >
        <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.8)', display: 'block' }}>{`Ngày: ${label}`}</Typography>
        <Typography variant="caption" sx={{ color: '#a7f3d0', display: 'block' }}>{`Số buổi tập: ${item.payload?.sessions || 0}`}</Typography>
        <Typography variant="caption" sx={{ color: '#86efac' }}>{`Giá trị: ${value} ${unit}`}</Typography>
      </Paper>
    )
  }

  const HighlightDot = (props: any) => {
    const { cx, cy, value } = props
    if (value === maxSteps && value > 0) {
      return (
        <text x={cx} y={cy - 8} textAnchor="middle" fontSize={14}>🔥</text>
      )
    }
    return null
  }

  // Export to PDF
  const handleExportPDF = () => {
    const doc = new jsPDF()
    
    doc.setFontSize(20)
    doc.text('Báo cáo hoạt động', 20, 20)
    
    doc.setFontSize(12)
    doc.text(`Kỳ: ${scope === 'week' ? 'Tuần' : 'Tháng'}`, 20, 35)
    doc.text(`Tổng số bước: ${totals.steps.toLocaleString()}`, 20, 45)
    doc.text(`Tổng quãng đường: ${totals.distance.toFixed(1)} km`, 20, 55)
    doc.text(`Tổng thời gian: ${Math.round(totals.time)} phút`, 20, 65)
    doc.text(`Tổng calories: ${totals.calories.toLocaleString()}`, 20, 75)
    
    doc.save(`bao-cao-hoat-dong-${scope}.pdf`)
  }

  if (loading) {
    return (
      <Container maxWidth="sm" sx={{ py: 4, textAlign: 'center' }}>
        <Typography variant="h6" sx={{ color: 'rgba(255,255,255,0.7)' }}>
          Đang tải báo cáo...
          </Typography>
      </Container>
    )
  }

  return (
    <Container maxWidth={false} disableGutters sx={{ py: 0, pb: 10, px: 0 }}>
      {/* Header */}
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 3 }}>
        <Box>
          <Stack direction="row" alignItems="center" spacing={1}>
            <TimelineIcon sx={{ fontSize: 28, color: '#10b981' }} />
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
              Báo cáo
            </Typography>
          </Stack>
          
          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)', fontSize: '13px' }}>
            Theo dõi tiến độ của bạn
          </Typography>
        </Box>
        <Stack direction="row" spacing={1}>
          <IconButton 
            onClick={() => navigate('/reports/calendar')}
            sx={{
              bgcolor: 'rgba(16, 185, 129, 0.15)',
              border: '1px solid rgba(16, 185, 129, 0.3)',
              '&:hover': {
                bgcolor: 'rgba(16, 185, 129, 0.25)',
                boxShadow: '0 0 20px rgba(16, 185, 129, 0.5)',
                transform: 'scale(1.05)'
              },
              transition: 'all 0.3s ease'
            }}
          >
            <CalendarMonthIcon sx={{ color: '#10b981' }} />
          </IconButton>
          <IconButton 
            onClick={handleExportPDF}
            sx={{
              bgcolor: 'rgba(16, 185, 129, 0.2)',
              border: '1px solid rgba(16, 185, 129, 0.3)',
              '&:hover': {
                bgcolor: 'rgba(16, 185, 129, 0.3)',
                boxShadow: '0 0 20px rgba(16, 185, 129, 0.5)',
                transform: 'scale(1.05)'
              },
              transition: 'all 0.3s ease'
            }}
          >
            <IosShareIcon sx={{ color: '#10b981' }} />
          </IconButton>
        </Stack>
      </Stack>

      {/* Scope Toggle */}
      <Paper 
        elevation={0}
            sx={{
          p: 1, 
          mb: 3, 
          borderRadius: '16px',
          background: 'rgba(255,255,255,0.05)',
          border: '1px solid rgba(255,255,255,0.1)'
        }}
      >
      <ToggleButtonGroup 
        value={scope} 
        exclusive 
          onChange={(_, value) => value && setScope(value)}
          sx={{ width: '100%' }}
        >
          <ToggleButton 
            value="week" 
        sx={{ 
              flex: 1, 
              borderRadius: '12px',
              color: 'rgba(255,255,255,0.7)',
            '&.Mui-selected': {
                background: 'linear-gradient(135deg, #10b981, #14b8a6)',
                color: 'white',
              '&:hover': {
                  background: 'linear-gradient(135deg, #059669, #0d9488)'
                }
              }
            }}
          >
            Tuần
          </ToggleButton>
          <ToggleButton 
            value="month" 
            sx={{ 
              flex: 1, 
              borderRadius: '12px',
              color: 'rgba(255,255,255,0.7)',
              '&.Mui-selected': {
                background: 'linear-gradient(135deg, #10b981, #14b8a6)',
                color: 'white',
            '&:hover': {
                  background: 'linear-gradient(135deg, #059669, #0d9488)'
            }
          }
        }}
      >
            Tháng
          </ToggleButton>
      </ToggleButtonGroup>
      </Paper>

      {/* Summary Cards */}
      <Stack spacing={2} sx={{ mb: 3 }}>
      <Paper 
        elevation={0}
        sx={{ 
            p: 2, 
            borderRadius: '16px',
            background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.1), rgba(20, 184, 166, 0.05))',
            border: '1px solid rgba(16, 185, 129, 0.2)'
          }}
        >
          <Stack direction="row" alignItems="center" spacing={2}>
            <Box sx={{ fontSize: '24px' }}>👟</Box>
            <Box sx={{ flex: 1 }}>
              <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)' }}>
                Tổng số bước
          </Typography>
              <Typography variant="h6" sx={{ fontWeight: 700, color: '#10b981' }}>
                {totals.steps.toLocaleString()}
              </Typography>
                </Box>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)' }}>
              {Math.round((totals.steps / goals.daily_steps_goal) * 100)}%
            </Typography>
          </Stack>
      </Paper>

        <Paper 
          elevation={0}
          sx={{ 
            p: 2, 
            borderRadius: '16px',
            background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.1), rgba(37, 99, 235, 0.05))',
            border: '1px solid rgba(59, 130, 246, 0.2)'
          }}
        >
                <Stack direction="row" alignItems="center" spacing={2}>
            <Box sx={{ fontSize: '24px' }}>⏱️</Box>
            <Box sx={{ flex: 1 }}>
              <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)' }}>
                Tổng thời gian
              </Typography>
              <Typography variant="h6" sx={{ fontWeight: 700, color: '#3b82f6' }}>
                {Math.round(totals.time)} phút
                  </Typography>
                </Box>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)' }}>
              {Math.round((totals.time / goals.daily_time_goal) * 100)}%
            </Typography>
          </Stack>
        </Paper>

          <Paper 
            elevation={0}
            sx={{ 
            p: 2, 
                    borderRadius: '16px',
            background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.1), rgba(220, 38, 38, 0.05))',
            border: '1px solid rgba(239, 68, 68, 0.2)'
          }}
        >
          <Stack direction="row" alignItems="center" spacing={2}>
            <Box sx={{ fontSize: '24px' }}>🔥</Box>
            <Box sx={{ flex: 1 }}>
              <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)' }}>
                Tổng calories
                    </Typography>
              <Typography variant="h6" sx={{ fontWeight: 700, color: '#ef4444' }}>
                {totals.calories.toLocaleString()}
                    </Typography>
                  </Box>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)' }}>
              {Math.round((totals.calories / goals.daily_calories_goal) * 100)}%
            </Typography>
                </Stack>
        </Paper>
              </Stack>

      {/* Chart */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <Paper 
          elevation={0}
          sx={{ 
            p: 2, 
            mb: 3, 
            borderRadius: '16px',
            background: 'rgba(255,255,255,0.06)',
            border: '1px solid rgba(255,255,255,0.12)',
            backdropFilter: 'blur(8px)',
            boxShadow: '0 10px 30px rgba(0,0,0,0.25)'
          }}
        >
          <Stack spacing={1.25} sx={{ mb: 2 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
              Biểu đồ hoạt động
            </Typography>
            {scope === 'month' && (
              <Stack direction="row" spacing={1} alignItems="center">
                <IconButton
                  size="small"
                  sx={{ color: 'rgba(255,255,255,0.7)', border: '1px solid rgba(255,255,255,0.2)' }}
                  onClick={() => handleMonthNavigate('prev')}
                >
                  <ChevronLeftIcon fontSize="small" />
                </IconButton>
                <Typography sx={{ minWidth: 140, textAlign: 'center', fontWeight: 600 }}>
                  {formattedMonthLabel}
                </Typography>
                <IconButton
                  size="small"
                  sx={{ color: 'rgba(255,255,255,0.7)', border: '1px solid rgba(255,255,255,0.2)' }}
                  onClick={() => handleMonthNavigate('next')}
                >
                  <ChevronRightIcon fontSize="small" />
                </IconButton>
              </Stack>
            )}
            <Stack direction="row" spacing={1} flexWrap="wrap" alignItems="center">
              <ToggleButtonGroup value={metric} exclusive onChange={(_, v) => v && setMetric(v)} size="small">
                <ToggleButton value="steps" sx={{ color: 'rgba(255,255,255,0.7)' }}>Bước</ToggleButton>
                <ToggleButton value="time" sx={{ color: 'rgba(255,255,255,0.7)' }}>Phút</ToggleButton>
                <ToggleButton value="distance" sx={{ color: 'rgba(255,255,255,0.7)' }}>Km</ToggleButton>
              </ToggleButtonGroup>
              <ToggleButtonGroup value={chartType} exclusive onChange={(_, v) => v && setChartType(v)} size="small">
                <ToggleButton value="line" sx={{ color: 'rgba(255,255,255,0.7)' }}>Đường</ToggleButton>
                <ToggleButton value="bar" sx={{ color: 'rgba(255,255,255,0.7)' }}>Cột</ToggleButton>
              </ToggleButtonGroup>
            </Stack>
          </Stack>
          <Box
            sx={{
              height: 220,
              width: '100%',
              minWidth: 0,
              overflow: 'hidden',
              overscrollBehavior: 'contain',
              touchAction: 'none'
            }}
            onWheel={onWheel}
            onTouchStart={onTouchStart}
            onTouchMove={onTouchMove}
            onTouchEnd={onTouchEnd}
          >
            <ResponsiveContainer width="100%" height="100%">
              {chartType === 'line' ? (
                <LineChart data={currentData} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="lineGradient" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#4ade80" />
                      <stop offset="100%" stopColor="#22c55e" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                  <XAxis dataKey="date" type="category" scale="band" padding={{ left: 0, right: 0 }} interval={scope==='month' ? 'preserveStartEnd' : 0} allowDuplicatedCategory={false} tickMargin={6} tick={{ fontSize: 12, fill: 'rgba(255,255,255,0.7)' }} axisLine={{ stroke: 'rgba(255,255,255,0.2)' }} />
                  <YAxis width={28} tickMargin={0} allowDecimals={metric !== 'distance'} tickFormatter={(v)=> metric==='distance'? `${Number(v).toFixed(1)}`: `${v}`} tick={{ fontSize: 12, fill: 'rgba(255,255,255,0.7)' }} axisLine={{ stroke: 'rgba(255,255,255,0.2)' }} />
                  <Tooltip content={<CustomTooltip />} cursor={{ stroke: 'rgba(255,255,255,0.15)' }} />
                  <Line type="monotone" dataKey={metric} stroke="url(#lineGradient)" strokeWidth={3} dot={{ r: 3, strokeWidth: 0 }} activeDot={{ r: 5 }} isAnimationActive animationDuration={600} />
                  <Line type="monotone" dataKey={metric} stroke="#0000" dot={<HighlightDot />} />
                  {scope==='month' && (
                    <Brush dataKey="date" height={14} stroke="#22c55e" travellerWidth={10} />
                  )}
                </LineChart>
              ) : (
                <BarChart data={currentData} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#4ade80" />
                      <stop offset="100%" stopColor="#22c55e" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                  <XAxis dataKey="date" scale="band" interval={scope==='month' ? 'preserveStartEnd' : 0} allowDuplicatedCategory={false} tickMargin={6} tick={{ fontSize: 12, fill: 'rgba(255,255,255,0.7)' }} axisLine={{ stroke: 'rgba(255,255,255,0.2)' }} />
                  <YAxis width={28} tickMargin={0} allowDecimals={metric !== 'distance'} tickFormatter={(v)=> metric==='distance'? `${Number(v).toFixed(1)}`: `${v}`} tick={{ fontSize: 12, fill: 'rgba(255,255,255,0.7)' }} axisLine={{ stroke: 'rgba(255,255,255,0.2)' }} />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
                  <Bar dataKey={metric} fill="url(#barGradient)" radius={[8, 8, 4, 4]} isAnimationActive animationDuration={600} />
                  {scope==='month' && (
                    <Brush dataKey="date" height={14} stroke="#22c55e" travellerWidth={10} />
                  )}
                </BarChart>
              )}
            </ResponsiveContainer>
          </Box>
        </Paper>
      </motion.div>

      {/* Activity Types */}
          <Paper 
            elevation={0}
            sx={{ 
          p: 2, 
          mb: 3, 
                  borderRadius: '16px',
          background: 'rgba(255,255,255,0.05)',
          border: '1px solid rgba(255,255,255,0.1)'
        }}
      >
        <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>
          Hoạt động theo loại
                    </Typography>
        <Stack spacing={1.5}>
          {activitiesByType.map((activity: any) => (
            <Box key={activity.label}>
              <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 0.5 }}>
                <Stack direction="row" alignItems="center" spacing={1}>
                  <Box sx={{ fontSize: '16px' }}>{activity.icon}</Box>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {activity.label}
                    </Typography>
                  </Stack>
                <Typography variant="body2" sx={{ color: activity.color, fontWeight: 600 }}>
                  {activity.formatter(activity.value)}
                </Typography>
                  </Stack>
                  <LinearProgress 
                    variant="determinate" 
                value={Math.min(100, (activity.value / activity.goal) * 100)} 
                    sx={{ 
                  height: 6, 
                  borderRadius: 3,
                  backgroundColor: 'rgba(255,255,255,0.1)',
                      '& .MuiLinearProgress-bar': {
                    backgroundColor: activity.color,
                    borderRadius: 3
                      }
                    }}
                  />
                    </Box>
          ))}
                  </Stack>
      </Paper>

      <Paper
        elevation={0}
        sx={{
          p: 2,
          borderRadius: '16px',
          mt: 3,
          background: 'rgba(59,130,246,0.08)',
          border: '1px solid rgba(59,130,246,0.3)'
        }}
      >
        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
            Gợi ý từ AI
          </Typography>
          <Button
            size="small"
            variant="outlined"
            onClick={generateAiAdvice}
            disabled={aiLoading || !scopedActivityLogs.length}
            sx={{
              borderRadius: 999,
              textTransform: 'none',
              fontWeight: 600,
              borderColor: 'rgba(59,130,246,0.5)',
              color: 'rgba(255,255,255,0.9)',
              '&:hover': { borderColor: 'rgba(59,130,246,0.9)' }
            }}
          >
            {aiLoading ? 'Đang phân tích...' : 'Làm mới'}
          </Button>
        </Stack>
        <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.85)', whiteSpace: 'pre-line' }}>
          {aiLoading
            ? 'AI đang phân tích dữ liệu của bạn...'
            : aiAdvice || getEmptyActivityPrompt()}
        </Typography>
        <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)', display: 'block', mt: 1 }}>
          🤖 Gợi ý được tạo tự động bởi AI dựa trên báo cáo của bạn.
        </Typography>
        {aiError && (
          <Typography variant="caption" sx={{ color: '#f87171', mt: 1, display: 'block' }}>
            {aiError}
          </Typography>
        )}
      </Paper>
      </Container>
  )
}