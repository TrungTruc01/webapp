import { Box, Chip, Container, IconButton, LinearProgress, Paper, Stack, Tooltip, Typography } from '@mui/material'
import ArrowBackIosNewIcon from '@mui/icons-material/ArrowBackIosNew'
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents'
import { useNavigate } from 'react-router-dom'
import { useEffect } from 'react'

type Badge = { id: string; label: string; achieved: boolean; current: number; goal: number }

const BADGES: Badge[] = [
  { id: 'b1', label: '7 ngày liên tiếp', achieved: true, current: 7, goal: 7 },
  { id: 'b2', label: '30 ngày liên tiếp', achieved: false, current: 27, goal: 30 },
  { id: 'b3', label: '100 Km', achieved: true, current: 100, goal: 100 },
  { id: 'b4', label: '3000 kcal', achieved: false, current: 2200, goal: 3000 },
  { id: 'b5', label: '50 buổi', achieved: true, current: 50, goal: 50 },
  { id: 'b6', label: '10 thử thách', achieved: false, current: 6, goal: 10 },
  { id: 'b7', label: '200 Km', achieved: false, current: 140, goal: 200 },
  { id: 'b8', label: '5000 kcal', achieved: false, current: 3800, goal: 5000 },
]

export function Achievements() {
  const navigate = useNavigate()
  const total = `${BADGES.filter(b=>b.achieved).length}/${BADGES.length}`

  // Scroll to top when component mounts
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  return (
    <Container maxWidth={false} sx={{ px: 0, py: 2, pb: 10 }}>
      <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1.5 }}>
        <IconButton color="inherit" onClick={() => navigate('/profile')}>
          <ArrowBackIosNewIcon fontSize="small" />
        </IconButton>
        <Typography variant="h6" fontWeight={800}>Thành tích</Typography>
        <Chip size="small" label={total} color="success" variant="outlined" sx={{ ml: 1 }} />
      </Stack>

      <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 3 }}>
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 1.25 }}>
          {BADGES.map((b) => {
            const percent = Math.min(100, Math.round((b.current / b.goal) * 100))
            const content = (
              <Box key={b.id} sx={{ p: 1, borderRadius: 2, border: '1px solid rgba(255,255,255,0.1)', bgcolor: b.achieved ? 'rgba(22,163,74,0.12)' : 'rgba(255,255,255,0.04)' }}>
                <Stack spacing={0.5} alignItems="center">
                  <EmojiEventsIcon fontSize="small" color={b.achieved ? 'success' : 'inherit'} sx={{ opacity: b.achieved ? 1 : 0.5 }} />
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
        
      </Paper>
    </Container>
  )
}


