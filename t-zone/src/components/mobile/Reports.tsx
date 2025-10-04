import { Box, Chip, Container, IconButton, Paper, Stack, ToggleButton, ToggleButtonGroup, Typography, Button, Menu, MenuItem } from '@mui/material'
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth'
 
import IosShareIcon from '@mui/icons-material/IosShare'
import FavoriteIcon from '@mui/icons-material/Favorite'
import LocalFireDepartmentIcon from '@mui/icons-material/LocalFireDepartment'
import DirectionsRunIcon from '@mui/icons-material/DirectionsRun'
import DirectionsWalkIcon from '@mui/icons-material/DirectionsWalk'
import { PieChart, Pie, Cell, ResponsiveContainer, LineChart, Line, XAxis, YAxis, BarChart, Bar } from 'recharts'
import { useMemo, useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

const RING_COLORS = ['#16a34a', 'rgba(255,255,255,0.12)']

const weekData = [
  { name: 'T2', min: 30 },
  { name: 'T3', min: 42 },
  { name: 'T4', min: 18 },
  { name: 'T5', min: 35 },
  { name: 'T6', min: 52 },
  { name: 'T7', min: 60 },
  { name: 'CN', min: 25 },
]
const monthData = [
  { name: 'Tuần 1', min: 180 },
  { name: 'Tuần 2', min: 210 },
  { name: 'Tuần 3', min: 240 },
  { name: 'Tuần 4', min: 195 },
]

const categories = [
  { label: '🏃 Chạy bộ', min: 120, percent: 80, color: '#22c55e' },
  { label: '🧘 Thiền', min: 60, percent: 60, color: '#f59e0b' },
  { label: '🧍 Yoga', min: 45, percent: 45, color: '#3b82f6' },
]

export function Reports() {
  const navigate = useNavigate()
  const [scope, setScope] = useState<'week'|'month'>('week')
  const [hrAvailable, setHrAvailable] = useState<boolean>(true)
  const [metric, setMetric] = useState<'steps'|'distance'|'time'>('steps')
  const [menuAnchor, setMenuAnchor] = useState<null | HTMLElement>(null)
  const [tip, setTip] = useState<null | { label: string; value: number; x: number; y: number; kind?: 'line' | 'bar' }>(null)

  // Scroll to top when component mounts
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])
  
  const data = scope === 'week' ? weekData : monthData
  

  
  const totalMinutes = useMemo(() => data.reduce((s, d) => s + d.min, 0), [data])
  const goalMinutes = scope === 'week' ? 300 : 1200
  const percent = Math.min(100, Math.round((totalMinutes / goalMinutes) * 100))
  const remaining = Math.max(0, goalMinutes - totalMinutes)
  const bestDay = scope === 'week' ? weekData.reduce((a,b)=> a.min>b.min?a:b) : monthData.reduce((a,b)=> a.min>b.min?a:b)

  return (
    <Container maxWidth={false} sx={{ px: 0, py: 2, pb: 10 }}>
      {/* Header */}
        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
        <Typography variant="h6" fontWeight={800}>Báo cáo</Typography>
        <Stack direction="row" spacing={1}>
          <Button 
            variant="outlined" 
            size="small" 
            onClick={() => navigate('/runhistory')}
            sx={{ mr: 1 }}
          >
            Lịch sử
          </Button>
          <IconButton color="inherit" aria-label="Xuất báo cáo"><IosShareIcon /></IconButton>
          <IconButton color="inherit" aria-label="Chọn thời gian" onClick={()=>navigate('/reports/calendar')}>
            <CalendarMonthIcon />
          </IconButton>
        </Stack>
      </Stack>

      <ToggleButtonGroup value={scope} exclusive onChange={(_,v)=> v && setScope(v)} size="small" color="success" sx={{ mb: 1 }}>
        <ToggleButton value="week">Tuần</ToggleButton>
        <ToggleButton value="month">Tháng</ToggleButton>
      </ToggleButtonGroup>

      {/* Overview */}
      <Paper variant="outlined" sx={{ p: 2, borderRadius: 3, mb: 2 }}>
        <Stack direction="row" spacing={2} alignItems="center">
          <Box sx={{ width: 120, height: 120, position: 'relative' }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={[{ value: percent }, { value: 100 - percent }]} dataKey="value" startAngle={90} endAngle={-270} innerRadius={38} outerRadius={56} stroke="none">
                  <Cell fill={RING_COLORS[0]} />
                  <Cell fill={RING_COLORS[1]} />
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <Stack sx={{ position: 'absolute', inset: 0 }} alignItems="center" justifyContent="center" spacing={0}>
              <Typography variant="h6" fontWeight={800}>{totalMinutes}</Typography>
              <Typography variant="caption" color="text.secondary">phút</Typography>
            </Stack>
          </Box>
          <Box sx={{ flex: 1 }}>
            <Typography variant="subtitle2">Mục tiêu tuần</Typography>
            <Typography variant="body2" color="text.secondary">Tổng thời gian: {Math.round(totalMinutes/60)} giờ ({totalMinutes} phút)</Typography>
            <Typography variant="body2" color="text.secondary">Còn lại: {remaining} phút</Typography>
            <Chip size="small" label={`Hoàn thành ${percent}%`} color="success" sx={{ mt: 1 }} />
          </Box>
        </Stack>
      </Paper>

      {/* Detail chart */}
      <Paper variant="outlined" sx={{ p: 2, borderRadius: 3, mb: 2 }} onClick={()=> setTip(null)}>
        <Typography variant="subtitle2" sx={{ mb: 1 }}>Chi tiết {scope === 'week' ? 'theo ngày' : 'theo tuần'}</Typography>
        <Box sx={{ height: 160, position: 'relative' }} onClick={(e)=>{ if((e.target as HTMLElement).closest('[data-chart]')) return; setTip(null) }}>
          <ResponsiveContainer width="100%" height="100%">
            {scope === 'week' ? (
              <LineChart data={data} margin={{ left: 0, right: 8, top: 10, bottom: 18 }} style={{ pointerEvents: 'auto' }} data-chart>
                <XAxis dataKey="name" stroke="rgba(255,255,255,0.5)" tickLine={false} axisLine={false} tickMargin={6} />
                <YAxis stroke="rgba(255,255,255,0.5)" tickLine={false} axisLine={false} tickFormatter={(v)=>`${v}p`} tickMargin={6} />
                {/* dot clickable for all points (mobile friendly) */}
                <Line
                  type="monotone"
                  dataKey="min"
                  stroke="#22c55e"
                  strokeWidth={2}
                  dot={(p: any) => (
                    <g key={p.index}>
                      <circle cx={p.cx} cy={p.cy} r={18} fill="transparent" style={{ pointerEvents: 'all' }} onClick={(e) => {
                        e.stopPropagation()
                        const d = p && p.payload ? p.payload : null
                        if (!d) { setTip(null); return }
                        setTip({ label: String(d.name), value: Number(d.min), x: p.cx, y: p.cy, kind: 'line' })
                      }} />
                      <circle cx={p.cx} cy={p.cy} r={3} fill="#22c55e" stroke="#11161c" strokeWidth={2} />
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
                <XAxis dataKey="name" stroke="rgba(255,255,255,0.5)" tickLine={false} axisLine={false} tickMargin={6} />
                <YAxis stroke="rgba(255,255,255,0.5)" tickLine={false} axisLine={false} tickFormatter={(v)=>`${v}p`} tickMargin={6} />
                {/* tap to show custom tooltip */}
                <Bar dataKey="min" fill="#22c55e" radius={[4,4,0,0]} cursor="pointer" />
              </BarChart>
            )}
          </ResponsiveContainer>
          {tip && (
            <>
              {/* highlight selected point/bar */}
              {tip.kind !== 'bar' ? (
                <Box sx={{ position: 'absolute', left: tip.x - 6, top: tip.y - 6, width: 12, height: 12, borderRadius: '999px', border: '2px solid #22c55e', backgroundColor: 'transparent', pointerEvents: 'none' }} />
              ) : (
                <Box sx={{ position: 'absolute', left: tip.x - 6, top: tip.y - 2, width: 12, height: 4, borderRadius: 999, backgroundColor: '#22c55e', pointerEvents: 'none' }} />
              )}
              {/* chat bubble (previous larger style) */}
              <Box sx={{ position: 'absolute', left: Math.max(8, tip.x - 50), top: Math.max(8, tip.y - 58), pointerEvents: 'auto' }} onClick={(e)=> e.stopPropagation()}>
                <Box sx={{ bgcolor: '#11161c', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 2, px: 1.25, py: 0.75, boxShadow: 3, minWidth: 72, textAlign: 'center' }}>
                  <Typography variant="body2" color="success.main" fontWeight={800}>{tip.value} phút</Typography>
                </Box>
                <Box sx={{ width: 0, height: 0, borderLeft: '6px solid transparent', borderRight: '6px solid transparent', borderTop: '6px solid #11161c', mx: 'auto' }} />
              </Box>
            </>
          )}
        </Box>
      </Paper>

    {/* Monthly Calendar Dialog removed; moved to ReportsCalendar screen */}

      {/* Categories */}
      <Stack spacing={1.5}>
        {categories.map((c) => (
          <Paper key={c.label} variant="outlined" sx={{ p: 1.5, borderRadius: 3 }}>
            <Stack direction="row" alignItems="center" spacing={1.5}>
              <Box sx={{ width: 44, height: 44, borderRadius: 2, bgcolor: c.color + '22', display: 'grid', placeItems: 'center', color: c.color }}>{c.label.split(' ')[0]}</Box>
              <Box sx={{ flex: 1 }}>
                <Typography variant="subtitle2">{c.label}</Typography>
                <Typography variant="caption" color="text.secondary">{c.min} phút • {c.percent}% mục tiêu</Typography>
              </Box>
              <Chip size="small" label={`${c.percent}%`} color="success" variant="outlined" />
            </Stack>
          </Paper>
        ))}
      </Stack>

      {/* Extra info */}
      {/* Streak + Highlights + Tips */}
      <Box sx={{ mt: 2 }}>
        <Stack spacing={1.5}>
          <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 3 }}>
            <Stack direction="row" spacing={1} alignItems="center">
              <LocalFireDepartmentIcon color="warning" />
              <Typography variant="body2">Streak: 6 ngày liên tiếp</Typography>
            </Stack>
          </Paper>
          <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 3 }}>
            <Typography variant="subtitle2" sx={{ mb: 0.5 }}>Thành tích nổi bật</Typography>
            <Typography variant="body2">Ngày tập nhiều nhất: {bestDay.name} ({bestDay.min} phút)</Typography>
            <Typography variant="body2">Hoàn thành mục tiêu nhanh nhất: Thứ 3</Typography>
          </Paper>
          <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 3 }}>
            <Typography variant="subtitle2" sx={{ mb: 0.5 }}>Gợi ý cá nhân hóa</Typography>
            <Typography variant="body2">Bạn chạy nhiều, hãy thêm tập cơ để cân bằng.</Typography>
            <Typography variant="body2">Bạn thường bỏ lỡ thứ 5, thử đặt nhắc nhở vào ngày này.</Typography>
          </Paper>
        </Stack>
      </Box>

      {/* Removed duplicated weekly summary card to keep Reports concise */}

      {/* Secondary cards */}
      <Box sx={{ mt: 2, display: 'grid', gridTemplateColumns: '1fr', gap: 1.5 }}>
        {/* Heart Rate card (conditional) */}
        {hrAvailable ? (
          <Paper variant="outlined" sx={{ p: 1.75, borderRadius: 4 }}>
            <Stack spacing={0.5}>
              <Stack direction="row" spacing={1} alignItems="center">
                <Box sx={{ width: 28, height: 28, borderRadius: '999px', display: 'grid', placeItems: 'center', bgcolor: 'rgba(239,68,68,0.15)', color: 'error.main' }}>
                  <FavoriteIcon fontSize="small" />
                </Box>
                <Typography variant="caption" color="text.secondary">Nhịp tim</Typography>
              </Stack>
              <Typography variant="h5" fontWeight={800}>78 bpm</Typography>
              <Typography variant="caption" color="text.secondary">Nghỉ: 62 • Tối đa: 154</Typography>
              {/* sparkline placeholder */}
              <Box sx={{ height: 36 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={[{x:1,y:72},{x:2,y:75},{x:3,y:80},{x:4,y:78},{x:5,y:83},{x:6,y:77},{x:7,y:82}] }>
                    <Line type="monotone" dataKey="y" stroke="#ef4444" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </Box>
            </Stack>
          </Paper>
        ) : (
          <Paper variant="outlined" sx={{ p: 1.75, borderRadius: 4 }}>
            <Stack spacing={0.5}>
              <Typography variant="subtitle2">Nhịp tim</Typography>
              <Typography variant="caption" color="text.secondary">Kết nối Smartwatch để xem nhịp tim</Typography>
              <Button size="small" variant="contained" color="success" sx={{ mt: 0.5 }} onClick={()=>setHrAvailable(true)}>Kết nối</Button>
            </Stack>
          </Paper>
        )}

        {/* Metric switch card with long-press menu */}
        <Paper variant="outlined" sx={{ p: 1.75, borderRadius: 4 }} onContextMenu={(e)=>{ e.preventDefault(); setMenuAnchor(e.currentTarget) }}>
          <Stack spacing={0.5}>
            <Stack direction="row" alignItems="center" justifyContent="space-between">
              <Typography variant="subtitle2">Tùy chọn</Typography>
              <ToggleButtonGroup size="small" value={metric} exclusive onChange={(_,v)=> v && setMetric(v)}>
                <ToggleButton value="steps"><DirectionsWalkIcon sx={{ fontSize: 18 }} /></ToggleButton>
                <ToggleButton value="distance"><DirectionsRunIcon sx={{ fontSize: 18 }} /></ToggleButton>
                <ToggleButton value="time"><CalendarMonthIcon sx={{ fontSize: 18 }} /></ToggleButton>
              </ToggleButtonGroup>
            </Stack>
            {metric === 'steps' && (
              <>
                <Typography variant="h5" fontWeight={800}>6.532 bước</Typography>
                <Typography variant="caption" color="text.secondary">Tuần này • Hôm nay: 3.120 bước</Typography>
              </>
            )}
            {metric === 'distance' && (
              <>
                <Typography variant="h5" fontWeight={800}>21,4 km</Typography>
                <Typography variant="caption" color="text.secondary">Tuần này • Hôm nay: 4,2 km</Typography>
              </>
            )}
            {metric === 'time' && (
              <>
                <Typography variant="h5" fontWeight={800}>{totalMinutes} phút</Typography>
                <Typography variant="caption" color="text.secondary">Tuần này • Hôm nay: 46 phút</Typography>
              </>
            )}
          </Stack>
        </Paper>
        <Menu anchorEl={menuAnchor} open={Boolean(menuAnchor)} onClose={()=>setMenuAnchor(null)}>
          <MenuItem onClick={()=>setMenuAnchor(null)}>Ẩn card</MenuItem>
          <MenuItem onClick={()=>setMenuAnchor(null)}>Hiển thị luôn</MenuItem>
          <MenuItem onClick={()=>setMenuAnchor(null)}>Cài đặt</MenuItem>
        </Menu>
      </Box>
    </Container>
  )
}


