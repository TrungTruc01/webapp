import { Box, Container, IconButton, LinearProgress, Paper, Stack, Typography, Button } from '@mui/material'
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents'
import { useNavigate } from 'react-router-dom'
import { useEffect } from 'react'

type ChallengeItem = {
  id: string
  title: string
  desc: string
  progress: number
  joined: boolean
}

const MOCK_CHALLENGES: ChallengeItem[] = [
  { id: 'c1', title: 'Chạy 5km mỗi ngày', desc: 'Duy trì thói quen chạy 5km trong 7 ngày', progress: 60, joined: true },
  { id: 'c2', title: 'Thiền 15 phút', desc: 'Thiền mỗi tối ít nhất 15 phút', progress: 0, joined: false },
  { id: 'c3', title: 'Chống đẩy 100 cái', desc: 'Chia nhỏ trong ngày để hoàn thành', progress: 20, joined: true },
]

function ChallengeCard({ item }: { item: ChallengeItem }) {
  return (
    <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 3 }}>
      <Stack direction="row" spacing={1.5} alignItems="flex-start">
        <Box sx={{ width: 64, height: 64 }} className="rounded-2xl bg-white/5" />
        <Box sx={{ flex: 1 }}>
          <Typography variant="subtitle2">{item.title}</Typography>
          <Typography variant="caption" color="text.secondary">{item.desc}</Typography>
          <Box sx={{ mt: 1 }}>
            <LinearProgress variant="determinate" value={item.progress} sx={{ height: 8, borderRadius: 4 }} />
            <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>{item.progress}%</Typography>
          </Box>
        </Box>
        <Box>
          <Button size="small" variant={item.joined ? 'contained' : 'outlined'} color="success">
            {item.joined ? 'Tiếp tục' : 'Tham gia'}
          </Button>
        </Box>
      </Stack>
    </Paper>
  )
}

export function Challenges() {
  const navigate = useNavigate()

  // Scroll to top when component mounts
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  return (
    <Container maxWidth={false} sx={{ px: 0, py: 2, pb: 10 }}>
      {/* Header */}
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
        <Typography variant="h6" fontWeight={800}>Thử thách</Typography>
        <IconButton color="inherit" onClick={() => navigate('/ranking')}>
          <EmojiEventsIcon />
        </IconButton>
      </Stack>

      {/* Overall progress */}
      <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 3, mb: 2 }}>
        <Typography variant="subtitle2" sx={{ mb: 1 }}>Hoàn thành 3/10 thử thách</Typography>
        <LinearProgress variant="determinate" value={30} sx={{ height: 10, borderRadius: 5 }} />
      </Paper>

      {/* List */}
      <Stack spacing={1.5}>
        {MOCK_CHALLENGES.map((c) => (
          <ChallengeCard key={c.id} item={c} />
        ))}
      </Stack>
    </Container>
  )
}



