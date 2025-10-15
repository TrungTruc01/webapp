import { AppBar, Avatar, Box, Button, Chip, Container, IconButton, LinearProgress, Paper, Stack, Typography, Toolbar, Collapse, Tooltip } from '@mui/material'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents'
import SettingsIcon from '@mui/icons-material/Settings'
import AssessmentIcon from '@mui/icons-material/Assessment'
import LocalFireDepartmentIcon from '@mui/icons-material/LocalFireDepartment'
import { PieChart, Pie, Cell } from 'recharts'
import { useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { useUserData } from '../../services/userData.tsx'

const RING_COLORS = ['#16a34a', 'rgba(255,255,255,0.12)']

export function Profile() {
  const navigate = useNavigate()
  const weeklyPercent = 74
  
  const [achvOpen, setAchvOpen] = useState<boolean>(false)
  const { data, loading } = useUserData()

  // Scroll to top when component mounts
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  const badges = [
    { id: 'b1', label: '7 ngày liên tiếp', achieved: true, current: 7, goal: 7 },
    { id: 'b2', label: '30 ngày liên tiếp', achieved: false, current: 27, goal: 30 },
    { id: 'b3', label: '100 Km', achieved: true, current: 100, goal: 100 },
    { id: 'b4', label: '3000 kcal', achieved: false, current: 2200, goal: 3000 },
    { id: 'b5', label: '50 buổi', achieved: true, current: 50, goal: 50 },
    { id: 'b6', label: '10 thử thách', achieved: false, current: 6, goal: 10 },
  ]
  const badgesCount = `${badges.filter(b=>b.achieved).length}/${badges.length}`

  return (
    <Container maxWidth={false} sx={{ px: 0, py: 0, pb: 10 }}>
      {/* Top AppBar */}
      <AppBar position="sticky" color="transparent" elevation={0} sx={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        <Toolbar sx={{ px: 2, minHeight: 56 }}>
          <Typography variant="h6" fontWeight={800} sx={{ flex: 1 }}>Trung tâm cá nhân</Typography>
          <IconButton color="inherit" size="small" aria-label="Cài đặt" onClick={() => navigate('/settings')}>
            <SettingsIcon />
          </IconButton>
        </Toolbar>
      </AppBar>
      {/* User info */}
      <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 3, mb: 2, mt: 1.5 }} onClick={()=>navigate('/personal')}>
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Stack direction="row" alignItems="center" spacing={1.5}>
            <Avatar sx={{ width: 48, height: 48 }}>
              {(data?.fullName || '').trim().charAt(0).toUpperCase() || 'T'}
            </Avatar>
            <Box sx={{ minWidth: 0 }}>
              <Stack spacing={0.5}>
                <Stack direction="row" spacing={1} alignItems="center">
              <Typography variant="subtitle1" fontWeight={800}>
                {loading ? 'Đang tải…' : (data?.fullName || 'Người dùng T-Zone')}
              </Typography>
                  <Chip size="small" icon={<EmojiEventsIcon fontSize="small" />} label="Rank A" color="success" variant="outlined" />
                </Stack>
              </Stack>
            </Box>
          </Stack>
          <ChevronRightIcon />
        </Stack>
      </Paper>

      {/* Achievements - collapsible card */}
      <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 3, mb: 2 }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between" onClick={()=>setAchvOpen(!achvOpen)} sx={{ cursor: 'pointer' }}>
          <Typography variant="subtitle2">🏆 Thành tích</Typography>
          <Chip size="small" label={badgesCount} color="success" variant="outlined" />
        </Stack>
        <Collapse in={achvOpen} timeout={200} unmountOnExit>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 1.25, mt: 1.25 }}>
            {badges.map((b) => {
              const percent = Math.min(100, Math.round((b.current / b.goal) * 100))
              const content = (
                <Box key={b.id} sx={{ p: 1, borderRadius: 2, border: '1px solid rgba(255,255,255,0.1)', bgcolor: b.achieved ? 'rgba(22,163,74,0.12)' : 'rgba(255,255,255,0.04)' }}>
                  <Stack spacing={0.5} alignItems="center">
                    <Box sx={{ fontSize: 20, color: b.achieved ? 'success.main' : 'text.disabled' }}>🏅</Box>
                    <Typography variant="caption" align="center" sx={{ minHeight: 28, color: b.achieved ? 'inherit' : 'text.disabled' }}>{b.label}</Typography>
                    <LinearProgress variant="determinate" value={percent} sx={{ width: '100%', height: 6, borderRadius: 999 }} />
                    <Typography variant="caption" color="text.secondary">{b.current}/{b.goal}</Typography>
                  </Stack>
                </Box>
              )
              return b.achieved ? content : (
                <Tooltip key={b.id} title={`Cần ${Math.max(0, b.goal - b.current)} nữa để mở khóa`} arrow>
                  {content}
                </Tooltip>
              )
            })}
          </Box>
          <Button variant="outlined" sx={{ mt: 1.5 }} onClick={()=>navigate('/profile/achievements', { replace: true })}>Xem tất cả thành tích</Button>
        </Collapse>
      </Paper>

      {/* Plans */}
      <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 3, mb: 2 }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1 }}>
          <Typography variant="subtitle2">Kế hoạch</Typography>
          <Button size="small" variant="outlined" onClick={()=>navigate('/challenges')} sx={{ textTransform: 'none' }}>Xem chi tiết</Button>
        </Stack>
        <Stack spacing={1.25}>
          <Box>
            <Typography variant="body2">Chạy 15km/tuần</Typography>
            <LinearProgress variant="determinate" value={70} sx={{ height: 8, borderRadius: 5, mt: 0.5 }} />
            <Typography variant="caption" color="text.secondary">10.5/15 km</Typography>
          </Box>
          <Box>
            <Typography variant="body2">Thiền 5 ngày/tuần</Typography>
            <LinearProgress variant="determinate" value={60} sx={{ height: 8, borderRadius: 5, mt: 0.5 }} />
            <Typography variant="caption" color="text.secondary">3/5 ngày</Typography>
          </Box>
          <Box>
            <Typography variant="body2">Đốt 6.000 kcal/tháng</Typography>
            <LinearProgress variant="determinate" value={45} sx={{ height: 8, borderRadius: 5, mt: 0.5 }} />
            <Typography variant="caption" color="text.secondary">2.700/6.000 kcal</Typography>
          </Box>
        </Stack>
      </Paper>

      {/* Personal Goals */}
      <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 3, mb: 2 }}>
        <Typography variant="subtitle2" sx={{ mb: 1 }}>Mục tiêu cá nhân</Typography>
        <Box sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr 1.4fr', sm: '1fr 1.4fr' },
          gap: 1.5,
          alignItems: 'center'
        }}>
          {/* Left: progress ring with percent */}
          <Stack alignItems="center" spacing={0.5} sx={{ justifySelf: 'center' }}>
            <Box sx={{ width: 72, height: 72 }}>
              <PieChart width={72} height={72}>
                <Pie data={[{ value: weeklyPercent }, { value: 100 - weeklyPercent }]} dataKey="value" startAngle={90} endAngle={-270} innerRadius={22} outerRadius={32} stroke="none">
                <Cell fill={RING_COLORS[0]} />
                <Cell fill={RING_COLORS[1]} />
              </Pie>
            </PieChart>
          </Box>
            <Typography variant="caption" color="text.secondary">Hoàn thành tuần</Typography>
            <Typography variant="h6" fontWeight={900}>{weeklyPercent}%</Typography>
          </Stack>

          {/* Right: bullet goals */}
          <Box>
            <Stack spacing={1}>
              <Stack direction="row" spacing={1} alignItems="flex-start">
                <Typography variant="caption" sx={{ mt: '2px' }}>•</Typography>
                <Typography variant="caption" sx={{ flex: 1 }}>Giảm 2kg trong 4 tuần</Typography>
              </Stack>
              <Stack direction="row" spacing={1} alignItems="flex-start">
                <Typography variant="caption" sx={{ mt: '2px' }}>•</Typography>
                <Typography variant="caption" sx={{ flex: 1 }}>Duy trì 15km/tuần</Typography>
              </Stack>
              <Stack direction="row" spacing={1} alignItems="flex-start">
                <Typography variant="caption" sx={{ mt: '2px' }}>•</Typography>
                <Typography variant="caption" sx={{ flex: 1 }}>Đốt 6.000 kcal trong tháng</Typography>
        </Stack>
        </Stack>
          </Box>
        </Box>
      </Paper>

      {/* Activity log */}
      <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 3, mb: 2 }}>
        <Typography variant="subtitle2" sx={{ mb: 1 }}>Nhật ký hoạt động</Typography>
        <Stack spacing={1}>
          <Stack direction="row" spacing={1} alignItems="center">
            <EmojiEventsIcon fontSize="small" />
            <Typography variant="body2">Hoàn thành thử thách "Thiền 15 phút"</Typography>
            <Typography variant="caption" color="text.secondary" sx={{ ml: 'auto' }}>Hôm qua 20:15</Typography>
          </Stack>
          <Stack direction="row" spacing={1} alignItems="center">
            <LocalFireDepartmentIcon fontSize="small" />
            <Typography variant="body2">Đạt 320 kcal hôm nay</Typography>
            <Typography variant="caption" color="text.secondary" sx={{ ml: 'auto' }}>Hôm nay 11:05</Typography>
          </Stack>
          <Stack direction="row" spacing={1} alignItems="center">
            <AssessmentIcon fontSize="small" />
            <Typography variant="body2">Vượt mục tiêu tuần 70%</Typography>
            <Typography variant="caption" color="text.secondary" sx={{ ml: 'auto' }}>Tuần này</Typography>
          </Stack>
        </Stack>
      </Paper>

      {/* Quick support */}
      <Typography variant="subtitle2" sx={{ mb: 1 }}>Hỗ trợ nhanh</Typography>
      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.5 }}>
        <Button variant="outlined" startIcon={<AssessmentIcon />} sx={{ justifyContent: 'flex-start', textTransform: 'none' }}>Liên hệ CSKH</Button>
        <Button variant="outlined" startIcon={<LocalFireDepartmentIcon />} sx={{ justifyContent: 'flex-start', textTransform: 'none' }}>Liên hệ Admin</Button>
      </Box>
    </Container>
  )
}


