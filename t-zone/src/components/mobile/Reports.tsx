import { Box, Chip, Container, IconButton, Paper, Stack, Typography, ToggleButtonGroup, ToggleButton, Button, LinearProgress } from '@mui/material'
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth'
import IosShareIcon from '@mui/icons-material/IosShare'
import FavoriteIcon from '@mui/icons-material/Favorite'
import DirectionsRunIcon from '@mui/icons-material/DirectionsRun'
import DirectionsWalkIcon from '@mui/icons-material/DirectionsWalk'
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, BarChart, Bar } from 'recharts'
import { useMemo, useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
// Firebase imports removed - using API data only
import { useUserData } from '../../services/userData'
import jsPDF from 'jspdf'
import 'jspdf-autotable'

// Add CSS animation for spinner
const spinnerStyle = `
  @keyframes spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
  }
`

// API service for reports data
const fetchReportsData = async (username: string, scope: 'week' | 'month') => {
  try {
    if (!username || username === 'test_user_data') {
      return { weekData: [], monthData: [], categories: [] }
    }
    const API_BASE = (import.meta as any)?.env?.VITE_API_BASE || (window.location.hostname === 'localhost' ? 'http://localhost:3000' : '')
    if (!API_BASE) {
      return { weekData: [], monthData: [], categories: [] }
    }
    const response = await fetch(`${API_BASE}/api/reports/${username}?scope=${scope}`);
    if (!response.ok) {
      if (response.status === 404) return { weekData: [], monthData: [], categories: [] }
      throw new Error('Failed to fetch reports data');
    }
    const data = await response.json();
    return data;
  } catch (error) {
    return { weekData: [], monthData: [], categories: [] };
  }
};

// API service for user goals
const fetchUserGoals = async (username: string) => {
  try {
    if (!username || username === 'test_user_data') {
      return {
        daily_steps_goal: 10000,
        weekly_minutes_goal: 300,
        monthly_minutes_goal: 900,
        running_goal_minutes: 150,
        meditation_goal_minutes: 100,
        workout_goal_minutes: 100
      }
    }
    const API_BASE = (import.meta as any)?.env?.VITE_API_BASE || (window.location.hostname === 'localhost' ? 'http://localhost:3000' : '')
    if (!API_BASE) {
      return {
        daily_steps_goal: 10000,
        weekly_minutes_goal: 300,
        monthly_minutes_goal: 900,
        running_goal_minutes: 150,
        meditation_goal_minutes: 100,
        workout_goal_minutes: 100
      }
    }
    const response = await fetch(`${API_BASE}/api/goals/${username}`);
    if (!response.ok) {
      if (response.status === 404) {
        return {
          daily_steps_goal: 10000,
          weekly_minutes_goal: 300,
          monthly_minutes_goal: 900,
          running_goal_minutes: 150,
          meditation_goal_minutes: 100,
          workout_goal_minutes: 100
        }
      }
      throw new Error('Failed to fetch user goals');
    }
    const data = await response.json();
    return data;
  } catch (error) {
    return {
      daily_steps_goal: 10000,
      weekly_minutes_goal: 300,
      monthly_minutes_goal: 900,
      running_goal_minutes: 150,
      meditation_goal_minutes: 100,
      workout_goal_minutes: 100
    };
  }
};

// API service for health data
const fetchHealthData = async (username: string) => {
  try {
    const empty = {
      heartRate: { current: 0, resting: 0, max: 0, chartData: [] },
      steps: { total: 0, today: 0, goal: 10000 },
      other: { calories: 0, minutes: 0 }
    }
    if (!username || username === 'test_user_data') return empty
    const API_BASE = (import.meta as any)?.env?.VITE_API_BASE || (window.location.hostname === 'localhost' ? 'http://localhost:3000' : '')
    if (!API_BASE) return empty
    const response = await fetch(`${API_BASE}/api/health/${username}`);
    if (!response.ok) {
      if (response.status === 404) return empty
      throw new Error('Failed to fetch health data');
    }
    const data = await response.json();
    return data;
  } catch (error) {
    return {
      heartRate: { current: 0, resting: 0, max: 0, chartData: [] },
      steps: { total: 0, today: 0, goal: 10000 },
      other: { calories: 0, minutes: 0 }
    };
  }
};

export function Reports() {
  const navigate = useNavigate()
  const { data: userData } = useUserData()
  
  // Get username from localStorage or use fallback
  const username = localStorage.getItem('currentUser') || 'test_user_data'

  // API data
  const [weekData, setWeekData] = useState<any[]>([])
  const [monthData, setMonthData] = useState<any[]>([])
  const [categories, setCategories] = useState<any[]>([])
  const [goals, setGoals] = useState<any>(null)
  const [healthData, setHealthData] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  // UI state
  const [scope, setScope] = useState<'week' | 'month'>('week')
  const [tip, setTip] = useState<any>(null)
  const [hrAvailable, setHrAvailable] = useState(false)
  const [metric, setMetric] = useState<'steps' | 'distance' | 'time'>('steps')

  // Scroll to top when component mounts
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  // Fetch data from API and Firebase
  useEffect(() => {
    async function fetchData() {
      if (!username) return
      
      setLoading(true)
      try {
        // Fetch reports data, goals, and health data from API
        const [reportsData, goalsData, healthDataResult] = await Promise.all([
          fetchReportsData(username, scope),
          fetchUserGoals(username),
          fetchHealthData(username)
        ])
        setWeekData(reportsData.weekData || [])
        setMonthData(reportsData.monthData || [])
        setCategories(reportsData.categories || [])
        setGoals(goalsData)
        setHealthData(healthDataResult)
        
        // Activities data is now handled by API categories
      } catch (error) {
        console.error('Error fetching data:', error)
      } finally {
        setLoading(false)
      }
    }
    
    fetchData()
  }, [username, scope])
  
  // Calculate activities by type from API data
  const activitiesByType = useMemo(() => {
    const types: any = {
      running: { 
        label: 'Chạy bộ', 
        icon: '🏃', 
        duration: 0, 
        goal: goals?.running_goal_minutes || 150, 
        color: '#22c55e' 
      },
      meditation: { 
        label: 'Thiền', 
        icon: '🧘', 
        duration: 0, 
        goal: goals?.meditation_goal_minutes || 100, 
        color: '#f59e0b' 
      },
      workout: { 
        label: 'Yoga', 
        icon: '🧍', 
        duration: 0, 
        goal: goals?.workout_goal_minutes || 100, 
        color: '#3b82f6' 
      }
    }
    
    // Use categories data from API instead of Firebase activities
    categories.forEach(category => {
      const label = category.label.toLowerCase()
      if (label.includes('chạy') || label.includes('🏃')) {
        types.running.duration = category.min || 0
      } else if (label.includes('thiền') || label.includes('🧘')) {
        types.meditation.duration = category.min || 0
      } else if (label.includes('yoga') || label.includes('🧍')) {
        types.workout.duration = category.min || 0
      }
    })
    
    return Object.values(types).map((t: any) => {
      const percentage = t.goal > 0 ? (t.duration / t.goal) * 100 : 0;
      return {
        ...t,
        percent: Math.min(100, Math.floor(percentage))
      };
    })
  }, [categories, goals])

  // Computed values
  const data = scope === 'week' ? weekData : monthData
  const totalMinutes = useMemo(() => {
    return data.reduce((sum, d) => sum + d.min, 0)
  }, [data])

  // Export to PDF function
  const exportToPDF = () => {
    const doc = new jsPDF()
    const goal = scope === 'week' ? (goals?.weekly_minutes_goal || 300) : (goals?.monthly_minutes_goal || 900)
    const percent = Math.min(100, Math.round((totalMinutes / goal) * 100))
    
    // Title
    doc.setFontSize(20)
    doc.text('Báo cáo', 14, 20)
    
    // User info
    doc.setFontSize(12)
    doc.text(`Người dùng: ${userData?.name || 'N/A'}`, 14, 30)
    doc.text(`Ngày xuất: ${new Date().toLocaleDateString('vi-VN')}`, 14, 37)
    
    // Summary
    doc.setFontSize(14)
    doc.text('Tổng quan', 14, 50)
    doc.setFontSize(11)
    doc.text(`Tổng thời gian: ${totalMinutes} phút`, 14, 58)
    doc.text(`Mục tiêu: ${goal} phút`, 14, 65)
    doc.text(`Hoàn thành: ${Math.floor(percent)}%`, 14, 72)
    
    // Activities by type
    doc.setFontSize(14)
    doc.text('Hoạt động theo loại', 14, 85)
    
    const tableData = activitiesByType.map(activity => [
      activity.label,
      `${activity.duration} phút`,
      `${Math.floor(activity.percent)}%`
    ])
    
    ;(doc as any).autoTable({
      startY: 90,
      head: [['Loại hoạt động', 'Thời gian', 'Hoàn thành']],
      body: tableData,
    })
    
    // Save the PDF
    doc.save(`bao-cao-${new Date().getTime()}.pdf`)
  }

  // Show loading state
  if (loading) {
    return (
      <Container 
        maxWidth={false} 
        sx={{ 
          px: 2, 
          py: 3, 
          pb: 10, 
          bgcolor: '#0B0C0E',
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}
      >
        <Box sx={{ textAlign: 'center' }}>
          <Typography variant="h6" sx={{ color: '#00FFAA', mb: 2 }}>
            Đang tải dữ liệu...
          </Typography>
          <Box sx={{ 
            width: 40, 
            height: 40, 
            border: '3px solid rgba(0, 255, 170, 0.3)',
            borderTop: '3px solid #00FFAA',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            mx: 'auto'
          }} />
        </Box>
      </Container>
    );
  }

  return (
    <>
      <style>{spinnerStyle}</style>
      <Container 
        maxWidth={false} 
        sx={{ 
          px: 2, 
          py: 3, 
          pb: 10, 
          bgcolor: '#0B0C0E',
          minHeight: '100vh'
        }}
      >
      {/* Modern Header */}
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 3 }}>
        <Box>
          <Typography 
            variant="h5" 
            sx={{ 
              fontWeight: 900, 
              fontSize: '28px', 
              mb: 0.5,
              fontFamily: 'Inter, Poppins, sans-serif',
              background: 'linear-gradient(135deg, #00FFAA, #00FF99)',
              backgroundClip: 'text',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent'
            }}
          >
          Báo cáo 
          </Typography>
          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)', fontSize: '14px' }}>
            Dashboard thể thao thông minh
          </Typography>
        </Box>
        <Stack direction="row" spacing={1}>
          <IconButton 
            aria-label="Xuất báo cáo"
            onClick={exportToPDF}
            sx={{
              bgcolor: 'rgba(0, 255, 170, 0.1)',
              border: '1px solid rgba(0, 255, 170, 0.3)',
              '&:hover': {
                bgcolor: 'rgba(0, 255, 170, 0.2)',
                boxShadow: '0 0 20px rgba(0, 255, 128, 0.4)'
              }
            }}
          >
            <IosShareIcon sx={{ color: '#00FFAA' }} />
          </IconButton>
          <IconButton 
            aria-label="Chọn thời gian" 
            onClick={()=>navigate('/reports/calendar')}
            sx={{
              bgcolor: 'rgba(0, 255, 170, 0.1)',
              border: '1px solid rgba(0, 255, 170, 0.3)',
              '&:hover': {
                bgcolor: 'rgba(0, 255, 170, 0.2)',
                boxShadow: '0 0 20px rgba(0, 255, 128, 0.4)'
              }
            }}
          >
            <CalendarMonthIcon sx={{ color: '#00FFAA' }} />
          </IconButton>
        </Stack>
      </Stack>

      {/* Modern Pill Switch Toggle */}
      <ToggleButtonGroup 
        value={scope} 
        exclusive 
        onChange={(_,v)=> v && setScope(v)} 
        fullWidth
        sx={{ 
          mb: 4,
          bgcolor: 'rgba(255,255,255,0.03)',
          borderRadius: '24px',
          p: 0.75,
          border: '1px solid rgba(255,255,255,0.08)',
          boxShadow: '0 4px 24px rgba(0, 255, 128, 0.1)',
          '& .MuiToggleButton-root': {
            border: 'none',
            borderRadius: '18px',
            py: 1.8,
            fontWeight: 700,
            fontSize: '16px',
            textTransform: 'none',
            color: 'rgba(255,255,255,0.6)',
            transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
            fontFamily: 'Inter, Poppins, sans-serif',
            '&.Mui-selected': {
              bgcolor: 'rgba(0, 255, 170, 0.25)',
              color: '#00FFAA',
              boxShadow: '0 6px 20px rgba(0, 255, 128, 0.35), 0 0 30px rgba(0, 255, 170, 0.2)',
              border: '1px solid rgba(0, 255, 170, 0.4)',
              '&:hover': {
                bgcolor: 'rgba(0, 255, 170, 0.3)'
              }
            },
            '&:hover': {
              bgcolor: 'rgba(255,255,255,0.06)'
            }
          }
        }}
      >
        <ToggleButton value="week">Theo ngày</ToggleButton>
        <ToggleButton value="month">Theo tuần</ToggleButton>
      </ToggleButtonGroup>

      {/* Modern Overview Card - Removed for cleaner design */}

      {/* Chi tiết theo ngày - Modern Chart Card */}
      <Paper 
        elevation={0}
        sx={{ 
          p: 3,
          borderRadius: '24px',
          mb: 3,
          background: '#0D0F10',
          backdropFilter: 'blur(20px)',
          border: '1px solid rgba(0, 255, 170, 0.2)',
          boxShadow: '0 8px 32px rgba(0, 255, 128, 0.15)',
          position: 'relative',
          overflow: 'hidden'
        }}
        onClick={()=> setTip(null)}
      >
        {/* Glow effect */}
        <Box sx={{
          position: 'absolute',
          top: -60,
          right: -60,
          width: 120,
          height: 120,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(0, 255, 170, 0.3) 0%, transparent 70%)',
          filter: 'blur(60px)'
        }} />
        
        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 3, position: 'relative' }}>
          <Typography 
            variant="h6" 
        sx={{ 
              fontWeight: 800, 
              fontSize: '18px',
              fontFamily: 'Inter, Poppins, sans-serif',
              color: '#FFFFFF'
            }}
          >
            📈 Chi tiết {scope === 'week' ? 'theo ngày' : 'theo tuần'}
          </Typography>
          <Chip 
            label={scope === 'week' ? 'Hàng ngày' : 'Hàng tuần'} 
            size="small"
            sx={{
              bgcolor: 'rgba(0, 255, 170, 0.2)',
              color: '#00FFAA',
              fontWeight: 700,
              fontSize: '12px',
              border: '1px solid rgba(0, 255, 170, 0.3)',
              boxShadow: '0 0 12px rgba(0, 255, 170, 0.2)'
            }}
          />
        </Stack>
        <Box sx={{ height: 200, position: 'relative' }} onClick={(e)=>{ if((e.target as HTMLElement).closest('[data-chart]')) return; setTip(null) }}>
          <ResponsiveContainer width="100%" height="100%">
            {scope === 'week' ? (
              <LineChart data={data} margin={{ left: 0, right: 8, top: 10, bottom: 18 }} style={{ pointerEvents: 'auto' }} data-chart>
                <defs>
                  <filter id="neonGlow">
                    <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
                    <feMerge>
                      <feMergeNode in="coloredBlur"/>
                      <feMergeNode in="SourceGraphic"/>
                    </feMerge>
                  </filter>
                </defs>
                <XAxis 
                  dataKey="name" 
                  stroke="rgba(255,255,255,0.4)" 
                  tickLine={false} 
                  axisLine={false} 
                  tickMargin={8}
                  style={{ fontFamily: 'Inter, Poppins, sans-serif', fontSize: '13px' }}
                />
                <YAxis 
                  stroke="rgba(255,255,255,0.4)" 
                  tickLine={false} 
                  axisLine={false} 
                  tickFormatter={(v)=>`${v}p`} 
                  tickMargin={8}
                  style={{ fontFamily: 'Inter, Poppins, sans-serif', fontSize: '12px' }}
                />
                <Line
                  type="monotone"
                  dataKey="min"
                  stroke="#00FFAA"
                  strokeWidth={3}
                  filter="url(#neonGlow)"
                  dot={(p: any) => (
                    <g key={p.index}>
                      <circle cx={p.cx} cy={p.cy} r={20} fill="transparent" style={{ pointerEvents: 'all' }} onClick={(e) => {
                        e.stopPropagation()
                        const d = p && p.payload ? p.payload : null
                        if (!d) { setTip(null); return }
                        setTip({ label: String(d.name), value: Number(d.min), x: p.cx, y: p.cy, kind: 'line' })
                      }} />
                      {/* Glowing dot effect */}
                      <circle cx={p.cx} cy={p.cy} r={8} fill="rgba(0, 255, 170, 0.3)" />
                      <circle cx={p.cx} cy={p.cy} r={5} fill="#00FFAA" stroke="#0D0F10" strokeWidth={2} />
                    </g>
                  )}
                />
              </LineChart>
            ) : (
              <BarChart data={data} margin={{ left: 0, right: 8, top: 10, bottom: 18 }} style={{ pointerEvents: 'auto' }} data-chart onClick={(e:any)=>{
                if (!e || e.activeLabel == null) { setTip(null); return }
                const payload = e.activePayload && e.activePayload[0] ? e.activePayload[0].payload : null
                const val = payload ? Number(payload.min) : 0
                setTip({ label: String(e.activeLabel), value: val, x: e.chartX, y: e.chartY, kind: 'bar' })
              }}>
                <XAxis dataKey="name" stroke="rgba(255,255,255,0.4)" tickLine={false} axisLine={false} tickMargin={8} />
                <YAxis stroke="rgba(255,255,255,0.4)" tickLine={false} axisLine={false} tickFormatter={(v)=>`${v}p`} tickMargin={8} />
                <Bar dataKey="min" fill="#00FFAA" radius={[8,8,0,0]} cursor="pointer" />
              </BarChart>
            )}
          </ResponsiveContainer>
          {tip && (
            <>
              {tip.kind !== 'bar' ? (
                <Box sx={{ position: 'absolute', left: tip.x - 8, top: tip.y - 8, width: 16, height: 16, borderRadius: '999px', border: '2px solid #00FFAA', backgroundColor: 'transparent', pointerEvents: 'none', boxShadow: '0 0 12px rgba(0, 255, 170, 0.6)' }} />
              ) : (
                <Box sx={{ position: 'absolute', left: tip.x - 6, top: tip.y - 2, width: 12, height: 4, borderRadius: 999, backgroundColor: '#00FFAA', pointerEvents: 'none' }} />
              )}
              <Box sx={{ position: 'absolute', left: Math.max(8, tip.x - 50), top: Math.max(8, tip.y - 58), pointerEvents: 'auto' }} onClick={(e)=> e.stopPropagation()}>
                <Box sx={{ bgcolor: '#0D0F10', border: '1px solid rgba(0, 255, 170, 0.4)', borderRadius: 2, px: 1.5, py: 1, boxShadow: '0 4px 16px rgba(0, 255, 170, 0.3)', minWidth: 80, textAlign: 'center' }}>
                  <Typography variant="body2" sx={{ color: '#00FFAA', fontWeight: 800 }}>{tip.value} phút</Typography>
                </Box>
                <Box sx={{ width: 0, height: 0, borderLeft: '6px solid transparent', borderRight: '6px solid transparent', borderTop: '6px solid #0D0F10', mx: 'auto' }} />
              </Box>
            </>
          )}
        </Box>
      </Paper>

      {/* Hoạt động cá nhân */}
      <Box sx={{ mb: 3 }}>
        <Typography 
          variant="h6" 
          sx={{ 
            fontWeight: 800, 
            fontSize: '18px', 
            mb: 2.5,
            fontFamily: 'Inter, Poppins, sans-serif',
            color: '#FFFFFF'
          }}
        >
          💪 Hoạt động cá nhân
        </Typography>
        <Stack spacing={2}>
          {categories.map((c, index) => (
        <Paper 
              key={c.label} 
          elevation={0}
          sx={{ 
            p: 3,
                borderRadius: '24px',
                background: c.gradient,
            backdropFilter: 'blur(20px)',
                border: '1px solid rgba(255,255,255,0.1)',
                boxShadow: '0 8px 24px rgba(0, 0, 0, 0.3)',
            position: 'relative',
            overflow: 'hidden'
          }}
        >
              {/* Glow effect based on activity */}
          <Box sx={{
            position: 'absolute',
                bottom: -40,
                right: -40,
            width: 100,
            height: 100,
            borderRadius: '50%',
                background: index === 0 
                  ? 'radial-gradient(circle, rgba(0, 255, 170, 0.3) 0%, transparent 70%)' 
                  : index === 1 
                  ? 'radial-gradient(circle, rgba(255, 140, 66, 0.3) 0%, transparent 70%)'
                  : 'radial-gradient(circle, rgba(74, 144, 226, 0.3) 0%, transparent 70%)',
            filter: 'blur(40px)'
          }} />
          
              <Stack spacing={2} sx={{ position: 'relative' }}>
                <Stack direction="row" alignItems="center" spacing={2}>
            <Box sx={{ 
                    fontSize: '2.5rem',
                    lineHeight: 1,
                    filter: 'drop-shadow(0 0 8px rgba(255, 255, 255, 0.3))'
                  }}>
                    {c.label.split(' ')[0]}
            </Box>
            <Box sx={{ flex: 1 }}>
              <Typography 
                      variant="h6" 
                sx={{ 
                        fontWeight: 700, 
                        fontSize: '17px',
                        fontFamily: 'Inter, Poppins, sans-serif',
                        color: '#FFFFFF',
                        mb: 0.5
                      }}
                    >
                      {c.label.split(' ').slice(1).join(' ')}
              </Typography>
                  <Typography 
                    variant="body2" 
                    sx={{ 
                        color: 'rgba(255,255,255,0.7)',
                        fontSize: '14px',
                        fontWeight: 500
                      }}
                    >
                      {c.min} phút • {Math.floor(c.percent)}% mục tiêu
                  </Typography>
                </Box>
                  <Chip 
                    label={`${Math.floor(c.percent)}%`}
                    size="small"
                    sx={{
                      bgcolor: 'rgba(255,255,255,0.15)',
                      color: '#FFFFFF',
                      fontWeight: 800,
                      fontSize: '13px',
                      border: '1px solid rgba(255,255,255,0.3)',
                      boxShadow: '0 0 12px rgba(255, 255, 255, 0.2)',
                      minWidth: '60px'
                    }}
                  />
                </Stack>
                
                {/* Progress Bar */}
                <Box>
                  <LinearProgress 
                    variant="determinate" 
                    value={c.percent}
                    sx={{ 
                      height: 10,
                      borderRadius: '24px',
                      bgcolor: 'rgba(0,0,0,0.3)',
                      '& .MuiLinearProgress-bar': {
                        bgcolor: index === 0 
                          ? '#00FFAA' 
                          : index === 1 
                          ? '#FF8C42'
                          : '#4A90E2',
                        borderRadius: '24px',
                        boxShadow: index === 0 
                          ? '0 0 12px rgba(0, 255, 170, 0.6)' 
                          : index === 1 
                          ? '0 0 12px rgba(255, 140, 66, 0.6)'
                          : '0 0 12px rgba(74, 144, 226, 0.6)'
                      }
                    }}
                  />
            </Box>
          </Stack>
        </Paper>
          ))}
        </Stack>
      </Box>

      {/* Premium Modern Design - Bottom Section */}
      <Stack spacing={3} sx={{ mt: 1 }}>
        
        {/* Nhịp tim - Heart Rate Monitor */}
        {hrAvailable ? (
          <Paper 
            elevation={0}
            sx={{ 
              p: 3.5,
              borderRadius: '24px',
              background: '#1A0D0D',
              backdropFilter: 'blur(20px)',
              border: '1px solid rgba(255, 77, 77, 0.3)',
              boxShadow: '0 12px 40px rgba(255, 77, 77, 0.25)',
              position: 'relative',
              overflow: 'hidden'
            }}
          >
            {/* Animated pulse effect */}
            <Box sx={{
              position: 'absolute',
              top: -40,
              right: -40,
              width: 120,
              height: 120,
              borderRadius: '50%',
              background: 'radial-gradient(circle, rgba(255, 77, 77, 0.4) 0%, transparent 70%)',
              filter: 'blur(50px)',
              animation: 'heartbeat 2s ease-in-out infinite'
            }} />
            
            <Stack spacing={3} sx={{ position: 'relative' }}>
              {/* Header */}
              <Stack direction="row" alignItems="center" justifyContent="space-between">
                <Stack direction="row" spacing={2} alignItems="center">
                  <Box sx={{ 
                    width: 56,
                    height: 56,
                    borderRadius: '16px',
                    background: 'linear-gradient(135deg, #FF4D4D, #DC2626)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 6px 24px rgba(255, 77, 77, 0.5)',
                    animation: 'heartbeat 2s ease-in-out infinite'
                  }}>
                    <FavoriteIcon sx={{ color: '#fff', fontSize: 28 }} />
                  </Box>
                  <Box>
                    <Typography 
                      variant="caption" 
                      sx={{ 
                        color: 'rgba(255,255,255,0.5)', 
                        fontSize: '13px',
                        fontWeight: 600,
                        fontFamily: 'Inter, Poppins, sans-serif',
                        letterSpacing: '0.5px'
                      }}
                    >
                      NHỊP TIM HIỆN TẠI
                    </Typography>
                    <Typography 
                      variant="h3" 
                      fontWeight={900} 
                      sx={{ 
                        color: '#FF4D4D', 
                        lineHeight: 1,
                        fontFamily: 'Inter, Poppins, sans-serif',
                        textShadow: '0 0 20px rgba(255, 77, 77, 0.5)'
                      }}
                    >
                      {healthData?.heartRate?.current || 0}
                    </Typography>
                  </Box>
                </Stack>
                
                <Chip 
                  label="BPM" 
                  size="medium"
                  sx={{ 
                    bgcolor: 'rgba(255, 77, 77, 0.25)',
                    color: '#FF4D4D',
                    fontWeight: 800,
                    fontSize: '14px',
                    border: '1px solid rgba(255, 77, 77, 0.5)',
                    boxShadow: '0 0 16px rgba(255, 77, 77, 0.3)',
                    fontFamily: 'Inter, Poppins, sans-serif'
                  }}
                />
              </Stack>

              {/* Stats */}
              <Stack direction="row" spacing={4}>
                <Box>
                  <Typography 
                    variant="caption" 
                    sx={{ 
                      color: 'rgba(255,255,255,0.4)', 
                      fontSize: '11px',
                      fontWeight: 700,
                      letterSpacing: '1px',
                      fontFamily: 'Inter, Poppins, sans-serif'
                    }}
                  >
                    NGHỈ
                  </Typography>
                  <Typography 
                    variant="h6" 
                    fontWeight={700} 
                    sx={{ 
                      color: 'rgba(255,255,255,0.95)',
                      fontFamily: 'Inter, Poppins, sans-serif'
                    }}
                  >
                    {healthData?.heartRate?.resting || 0} bpm
                  </Typography>
                </Box>
                <Box>
                  <Typography 
                    variant="caption" 
                    sx={{ 
                      color: 'rgba(255,255,255,0.4)', 
                      fontSize: '11px',
                      fontWeight: 700,
                      letterSpacing: '1px',
                      fontFamily: 'Inter, Poppins, sans-serif'
                    }}
                  >
                    TỐI ĐA
                  </Typography>
                  <Typography 
                    variant="h6" 
                    fontWeight={700} 
                    sx={{ 
                      color: 'rgba(255,255,255,0.95)',
                      fontFamily: 'Inter, Poppins, sans-serif'
                    }}
                  >
                    {healthData?.heartRate?.max || 0} bpm
                  </Typography>
                </Box>
              </Stack>

              {/* Sparkline */}
              <Box sx={{ height: 70, mt: 1 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={healthData?.heartRate?.chartData || []}>
                    <defs>
                      <filter id="redGlow">
                        <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
                        <feMerge>
                          <feMergeNode in="coloredBlur"/>
                          <feMergeNode in="SourceGraphic"/>
                        </feMerge>
                      </filter>
                    </defs>
                    <Line 
                      type="monotone" 
                      dataKey="y" 
                      stroke="#FF4D4D" 
                      strokeWidth={2.5} 
                      dot={false}
                      filter="url(#redGlow)"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </Box>
            </Stack>
          </Paper>
        ) : (
          <Paper 
            elevation={0}
            sx={{ 
              p: 4,
              borderRadius: '24px',
              background: 'rgba(26, 13, 13, 0.5)',
              backdropFilter: 'blur(20px)',
              border: '2px dashed rgba(255, 77, 77, 0.3)',
              boxShadow: '0 8px 32px rgba(0,0,0,0.3)'
            }}
          >
            <Stack spacing={2.5} alignItems="center" sx={{ textAlign: 'center', py: 2 }}>
              <Box sx={{ 
                width: 80,
                height: 80,
                borderRadius: '20px',
                background: 'linear-gradient(135deg, rgba(255, 77, 77, 0.2), rgba(220, 38, 38, 0.1))',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: '2px dashed rgba(255, 77, 77, 0.4)'
              }}>
                <FavoriteIcon sx={{ color: '#FF4D4D', fontSize: 40 }} />
              </Box>
              
              <Box>
                <Typography 
                  variant="h6" 
                  fontWeight={800} 
                  sx={{ 
                    mb: 1,
                    fontFamily: 'Inter, Poppins, sans-serif',
                    color: '#FFFFFF'
                  }}
                >
                  💓 Theo dõi nhịp tim
                </Typography>
                <Typography 
                  variant="body2" 
                  sx={{ 
                    color: 'rgba(255,255,255,0.6)', 
                    fontSize: '14px',
                    fontFamily: 'Inter, Poppins, sans-serif'
                  }}
                >
                  Kết nối smartwatch để xem dữ liệu realtime
                </Typography>
              </Box>
              
              <Button 
                variant="contained"
                onClick={()=>setHrAvailable(true)}
                sx={{ 
                  mt: 1,
                  px: 5,
                  py: 1.8,
                  borderRadius: '16px',
                  background: 'linear-gradient(135deg, #00FFAA, #00FF99)',
                  color: '#0B0C0E',
                  fontWeight: 800,
                  textTransform: 'none',
                  fontSize: '15px',
                  fontFamily: 'Inter, Poppins, sans-serif',
                  boxShadow: '0 6px 20px rgba(0, 255, 128, 0.4)',
                  '&:hover': {
                    background: 'linear-gradient(135deg, #00FF99, #00E68A)',
                    boxShadow: '0 8px 24px rgba(0, 255, 128, 0.5)'
                  }
                }}
              >
                🔗 Kết nối ngay
              </Button>
            </Stack>
          </Paper>
        )}

        {/* Thống kê tổng hợp - Metrics Switcher */}
        <Paper 
          elevation={0}
          sx={{ 
            p: 3.5,
            borderRadius: '24px',
            background: '#0F1E16',
            backdropFilter: 'blur(20px)',
            border: '1px solid rgba(0, 255, 153, 0.2)',
            boxShadow: '0 12px 40px rgba(0, 255, 128, 0.15)',
            position: 'relative',
            overflow: 'hidden'
          }}
        >
          {/* Glow effect */}
          <Box sx={{
            position: 'absolute',
            bottom: -50,
            left: -50,
            width: 140,
            height: 140,
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(0, 255, 153, 0.3) 0%, transparent 70%)',
            filter: 'blur(60px)'
          }} />
          
          <Stack spacing={3} sx={{ position: 'relative' }}>
            {/* Segmented Control */}
            <ToggleButtonGroup 
              value={metric} 
              exclusive 
              onChange={(_,v)=> v && setMetric(v)}
              fullWidth
              sx={{ 
                bgcolor: 'rgba(0,0,0,0.4)',
                borderRadius: '18px',
                p: 0.75,
                border: 'none',
                boxShadow: 'inset 0 2px 8px rgba(0, 0, 0, 0.3)',
                '& .MuiToggleButton-root': {
                  border: 'none',
                  borderRadius: '14px',
                  py: 1.8,
                  fontWeight: 700,
                  fontSize: '14px',
                  textTransform: 'none',
                  color: 'rgba(255,255,255,0.5)',
                  transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
                  fontFamily: 'Inter, Poppins, sans-serif',
                  '&.Mui-selected': {
                    bgcolor: 'linear-gradient(135deg, #00FFAA, #00FF99)',
                    background: 'linear-gradient(135deg, #00FFAA, #00FF99)',
                    color: '#0B0C0E',
                    boxShadow: '0 6px 20px rgba(0, 255, 128, 0.45)',
                    '&:hover': {
                      bgcolor: 'linear-gradient(135deg, #00FF99, #00E68A)',
                      background: 'linear-gradient(135deg, #00FF99, #00E68A)'
                    }
                  },
                  '&:hover': {
                    bgcolor: 'rgba(255,255,255,0.05)',
                    color: 'rgba(255,255,255,0.8)'
                  }
                }
              }}
            >
              <ToggleButton value="steps">
                <Stack direction="row" spacing={0.8} alignItems="center">
                  <DirectionsWalkIcon sx={{ fontSize: 20 }} />
                  <span>Bước chân</span>
                </Stack>
              </ToggleButton>
              <ToggleButton value="distance">
                <Stack direction="row" spacing={0.8} alignItems="center">
                  <DirectionsRunIcon sx={{ fontSize: 20 }} />
                  <span>Hoạt động</span>
                </Stack>
              </ToggleButton>
              <ToggleButton value="time">
                <Stack direction="row" spacing={0.8} alignItems="center">
                  <CalendarMonthIcon sx={{ fontSize: 20 }} />
                  <span>Lịch</span>
                </Stack>
              </ToggleButton>
            </ToggleButtonGroup>

            {/* Content with smooth transition */}
            <Box sx={{ minHeight: 120 }}>
              {metric === 'steps' && (
                <Stack spacing={2} sx={{ animation: 'fadeIn 0.3s ease-in' }}>
                  <Stack direction="row" alignItems="baseline" spacing={1.5}>
                    <Typography 
                      variant="h2" 
                      fontWeight={900}
                      sx={{ 
                        background: 'linear-gradient(135deg, #00FFAA, #00FF99)',
                        backgroundClip: 'text',
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                        fontFamily: 'Inter, Poppins, sans-serif',
                        textShadow: '0 0 30px rgba(0, 255, 170, 0.3)'
                      }}
                    >
                      {healthData?.steps?.total?.toLocaleString() || 0}
                    </Typography>
                    <Typography 
                      variant="h6" 
                      sx={{ 
                        color: 'rgba(255,255,255,0.6)', 
                        fontWeight: 600,
                        fontFamily: 'Inter, Poppins, sans-serif'
                      }}
                    >
                      bước
                    </Typography>
                  </Stack>
                  <Stack direction="row" spacing={4}>
                    <Box>
                      <Typography 
                        variant="caption" 
                        sx={{ 
                          color: 'rgba(255,255,255,0.4)', 
                          fontSize: '11px',
                          fontWeight: 700,
                          letterSpacing: '1px',
                          fontFamily: 'Inter, Poppins, sans-serif'
                        }}
                      >
                        HÔM NAY
                      </Typography>
                      <Typography 
                        variant="h6" 
                        fontWeight={700} 
                        sx={{ 
                          color: 'rgba(255,255,255,0.95)',
                          fontFamily: 'Inter, Poppins, sans-serif'
                        }}
                      >
                        {healthData?.steps?.today?.toLocaleString() || 0}
                      </Typography>
                    </Box>
                    <Box>
                      <Typography 
                        variant="caption" 
                        sx={{ 
                          color: 'rgba(255,255,255,0.4)', 
                          fontSize: '11px',
                          fontWeight: 700,
                          letterSpacing: '1px',
                          fontFamily: 'Inter, Poppins, sans-serif'
                        }}
                      >
                        MỤC TIÊU
                      </Typography>
                      <Typography 
                        variant="h6" 
                        fontWeight={700} 
                        sx={{ 
                          color: '#00FFAA',
                          fontFamily: 'Inter, Poppins, sans-serif'
                        }}
                      >
                        {healthData?.steps?.goal?.toLocaleString() || 0}
                      </Typography>
                    </Box>
                  </Stack>
                  <LinearProgress 
                    variant="determinate" 
                    value={31.2}
                    sx={{ 
                      height: 10,
                      borderRadius: '24px',
                      bgcolor: 'rgba(0,0,0,0.4)',
                      '& .MuiLinearProgress-bar': {
                        bgcolor: '#00FFAA',
                        borderRadius: '24px',
                        boxShadow: '0 0 12px rgba(0, 255, 170, 0.6)'
                      }
                    }}
                  />
                </Stack>
              )}
              
              {metric === 'distance' && (
                <Stack spacing={2} sx={{ animation: 'fadeIn 0.3s ease-in' }}>
                  <Stack direction="row" alignItems="baseline" spacing={1.5}>
                    <Typography 
                      variant="h2" 
                      fontWeight={900}
                      sx={{ 
                        background: 'linear-gradient(135deg, #00FFAA, #00FF99)',
                        backgroundClip: 'text',
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                        fontFamily: 'Inter, Poppins, sans-serif',
                        textShadow: '0 0 30px rgba(0, 255, 170, 0.3)'
                      }}
                    >
                      {healthData?.other?.calories || 0}
                    </Typography>
                    <Typography 
                      variant="h6" 
                      sx={{ 
                        color: 'rgba(255,255,255,0.6)', 
                        fontWeight: 600,
                        fontFamily: 'Inter, Poppins, sans-serif'
                      }}
                    >
                      phút
                    </Typography>
                  </Stack>
                  <Stack direction="row" spacing={4}>
                    <Box>
                      <Typography 
                        variant="caption" 
                        sx={{ 
                          color: 'rgba(255,255,255,0.4)', 
                          fontSize: '11px',
                          fontWeight: 700,
                          letterSpacing: '1px',
                          fontFamily: 'Inter, Poppins, sans-serif'
                        }}
                      >
                        HÔM NAY
                      </Typography>
                      <Typography 
                        variant="h6" 
                        fontWeight={700} 
                        sx={{ 
                          color: 'rgba(255,255,255,0.95)',
                          fontFamily: 'Inter, Poppins, sans-serif'
                        }}
                      >
                        46 phút
                      </Typography>
                    </Box>
                    <Box>
                      <Typography 
                        variant="caption" 
                        sx={{ 
                          color: 'rgba(255,255,255,0.4)', 
                          fontSize: '11px',
                          fontWeight: 700,
                          letterSpacing: '1px',
                          fontFamily: 'Inter, Poppins, sans-serif'
                        }}
                      >
                        TUẦN NÀY
                      </Typography>
                      <Typography 
                        variant="h6" 
                        fontWeight={700} 
                        sx={{ 
                          color: '#00FFAA',
                          fontFamily: 'Inter, Poppins, sans-serif'
                        }}
                      >
                        {healthData?.other?.minutes || 0} phút
                      </Typography>
                    </Box>
                  </Stack>
                </Stack>
              )}
              
              {metric === 'time' && (
                <Stack spacing={2} sx={{ animation: 'fadeIn 0.3s ease-in' }}>
                  <Stack direction="row" alignItems="baseline" spacing={1.5}>
                    <Typography 
                      variant="h2" 
                      fontWeight={900}
                      sx={{ 
                        background: 'linear-gradient(135deg, #00FFAA, #00FF99)',
                        backgroundClip: 'text',
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                        fontFamily: 'Inter, Poppins, sans-serif',
                        textShadow: '0 0 30px rgba(0, 255, 170, 0.3)'
                      }}
                    >
                      {totalMinutes}
                    </Typography>
                    <Typography 
                      variant="h6" 
                      sx={{ 
                        color: 'rgba(255,255,255,0.6)', 
                        fontWeight: 600,
                        fontFamily: 'Inter, Poppins, sans-serif'
                      }}
                    >
                      phút
                    </Typography>
                  </Stack>
                  <Stack direction="row" spacing={4}>
                    <Box>
                      <Typography 
                        variant="caption" 
                        sx={{ 
                          color: 'rgba(255,255,255,0.4)', 
                          fontSize: '11px',
                          fontWeight: 700,
                          letterSpacing: '1px',
                          fontFamily: 'Inter, Poppins, sans-serif'
                        }}
                      >
                        HÔM NAY
                      </Typography>
                      <Typography 
                        variant="h6" 
                        fontWeight={700} 
                        sx={{ 
                          color: 'rgba(255,255,255,0.95)',
                          fontFamily: 'Inter, Poppins, sans-serif'
                        }}
                      >
                        46 phút
                      </Typography>
                    </Box>
                    <Box>
                      <Typography 
                        variant="caption" 
                        sx={{ 
                          color: 'rgba(255,255,255,0.4)', 
                          fontSize: '11px',
                          fontWeight: 700,
                          letterSpacing: '1px',
                          fontFamily: 'Inter, Poppins, sans-serif'
                        }}
                      >
                        TUẦN NÀY
                      </Typography>
                      <Typography 
                        variant="h6" 
                        fontWeight={700} 
                        sx={{ 
                          color: '#00FFAA',
                          fontFamily: 'Inter, Poppins, sans-serif'
                        }}
                      >
                        {totalMinutes} phút
                      </Typography>
                    </Box>
                  </Stack>
                </Stack>
              )}
            </Box>
          </Stack>
        </Paper>
      </Stack>

      {/* CSS Animations */}
      <style>{`
        @keyframes heartbeat {
          0%, 100% { transform: scale(1); opacity: 0.8; }
          50% { transform: scale(1.05); opacity: 1; }
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
      </Container>
    </>
  )
}


