import { AppBar, Avatar, Box, Button, Chip, Container, IconButton, LinearProgress, Paper, Stack, Typography, Toolbar } from '@mui/material'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents'
import SettingsIcon from '@mui/icons-material/Settings'
import AssessmentIcon from '@mui/icons-material/Assessment'
import LocalFireDepartmentIcon from '@mui/icons-material/LocalFireDepartment'
import { PieChart, Pie, Cell } from 'recharts'
import { useNavigate } from 'react-router-dom'

const RING_COLORS = ['#16a34a', 'rgba(255,255,255,0.12)']

export function Profile() {
  const navigate = useNavigate()
  const weeklyPercent = 74
  const exp = 1200
  const expGoal = 1500

  return (
    <Container maxWidth={false} sx={{ px: 0, py: 2, pb: 10 }}>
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
            <Avatar sx={{ width: 48, height: 48 }}>TZ</Avatar>
            <Box sx={{ minWidth: 0 }}>
              <Stack spacing={0.5}>
                <Stack direction="row" spacing={1} alignItems="center">
                  <Typography variant="subtitle1" fontWeight={800}>Người dùng T-Zone</Typography>
                  <Chip size="small" icon={<EmojiEventsIcon fontSize="small" />} label="Rank A" color="success" variant="outlined" />
                </Stack>
              </Stack>
            </Box>
          </Stack>
          <ChevronRightIcon />
        </Stack>
      </Paper>

      {/* Badges & Level */}
      <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 3, mb: 2 }}>
        <Typography variant="subtitle2" sx={{ mb: 1 }}>Thành tích & Huy hiệu</Typography>
        <Stack direction="row" spacing={1} sx={{ mb: 1 }}>
          <Chip icon={<EmojiEventsIcon />} label="5 ngày liên tiếp" size="small" variant="outlined" />
          <Chip icon={<LocalFireDepartmentIcon />} label="2000 kcal" size="small" variant="outlined" />
          <Chip label="10Km/tuần" size="small" variant="outlined" />
        </Stack>
        <Typography variant="caption" color="text.secondary">{exp}/{expGoal} exp</Typography>
        <LinearProgress variant="determinate" value={(exp/expGoal)*100} sx={{ height: 8, borderRadius: 5, mt: 0.5 }} />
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
        <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 1 }}>
          <Box sx={{ width: 64, height: 64 }}>
            <PieChart width={64} height={64}>
              <Pie data={[{ value: weeklyPercent }, { value: 100 - weeklyPercent }]} dataKey="value" startAngle={90} endAngle={-270} innerRadius={18} outerRadius={26} stroke="none">
                <Cell fill={RING_COLORS[0]} />
                <Cell fill={RING_COLORS[1]} />
              </Pie>
            </PieChart>
          </Box>
          <Box>
            <Typography variant="body2" color="text.secondary">Hoàn thành tuần</Typography>
            <Typography variant="h6" fontWeight={900}>{weeklyPercent}%</Typography>
          </Box>
        </Stack>
        <Stack spacing={0.75}>
          <Typography variant="caption">• Giảm 2kg trong 4 tuần</Typography>
          <Typography variant="caption">• Duy trì 15km/tuần</Typography>
          <Typography variant="caption">• Đốt 6.000 kcal trong tháng</Typography>
        </Stack>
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


