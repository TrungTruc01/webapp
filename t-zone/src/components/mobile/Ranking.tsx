import { Avatar, Box, Chip, Container, IconButton, Paper, Stack, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material'
import ArrowBackIosNewIcon from '@mui/icons-material/ArrowBackIosNew'
import { useNavigate, useLocation } from 'react-router-dom'
import { useState, useEffect } from 'react'

type UserRank = { id: string; name: string; points: number }
const TOP: UserRank[] = [
  { id: 'u1', name: 'Minh Anh', points: 980 },
  { id: 'u2', name: 'Gia Bảo', points: 920 },
  { id: 'u3', name: 'Khánh Linh', points: 900 },
]
const OTHERS: UserRank[] = Array.from({ length: 20 }).map((_, i) => ({ id: `u${i+4}`, name: `Người dùng ${i+4}`, points: 800 - i * 10 }))

export function Ranking() {
  const navigate = useNavigate()
  const location = useLocation()
  const [scope, setScope] = useState<'week'|'month'>('week')

  // Scroll to top when component mounts
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  const topWithRank = TOP.map((u, i) => ({ ...u, rank: i + 1 }))
  // Arrange order: Silver (left), Gold (center), Bronze (right)
  const arranged = [topWithRank[1], topWithRank[0], topWithRank[2]]

  return (
    <Container maxWidth={false} sx={{ px: 0, py: 0, pb: 10 }}>
      <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2 }}>
        <IconButton color="inherit" onClick={() => {
          const fromHome = (location.state as any)?.from === 'home'
          if (fromHome) {
            navigate('/')
          } else {
            navigate(-1)
          }
        }}>
          <ArrowBackIosNewIcon fontSize="small" />
        </IconButton>
        <Typography variant="h6" fontWeight={800}>Xếp hạng</Typography>
      </Stack>

      <Stack direction="row" justifyContent="center" spacing={3} sx={{ mb: 2 }}>
        {/* Silver - Gold - Bronze with Gold centered */}
        {arranged.map((u) => (
          <Stack key={u.id} alignItems="center" spacing={0.5}>
            <Box sx={{ position: 'relative' }}>
              <Avatar sx={{ width: u.rank===1?76:60, height: u.rank===1?76:60, boxShadow: `0 0 12px ${u.rank===1?'#facc15': u.rank===2?'#e5e7eb':'#f97316'}` }} />
              <Chip size="small" label={u.rank===1?'🥇':u.rank===2?'🥈':'🥉'} sx={{ position: 'absolute', bottom: -10, left: '50%', transform: 'translateX(-50%)' }} />
            </Box>
            <Typography variant="caption">{u.name}</Typography>
            <Typography variant="caption" color="text.secondary">{u.points} điểm</Typography>
          </Stack>
        ))}
      </Stack>

      <ToggleButtonGroup value={scope} exclusive onChange={(_,v)=> v && setScope(v)} size="small" color="success" sx={{ display: 'flex', justifyContent: 'center', mb: 1 }}>
        <ToggleButton value="week">Tuần</ToggleButton>
        <ToggleButton value="month">Tháng</ToggleButton>
      </ToggleButtonGroup>

      <Paper variant="outlined" sx={{ p: 1, borderRadius: 3 }}>
        <Stack>
          {OTHERS.map((u, idx) => (
            <Stack key={u.id} direction="row" alignItems="center" spacing={1.5} sx={{ py: 1, borderBottom: idx<OTHERS.length-1 ? '1px solid rgba(255,255,255,0.06)':'' }}>
              <Typography variant="body2" sx={{ width: 20 }}>{idx+4}</Typography>
              <Avatar sx={{ width: 36, height: 36 }} />
              <Typography variant="body2" sx={{ flex: 1 }}>{u.name}</Typography>
              <Typography variant="caption" color="text.secondary">{u.points} điểm</Typography>
            </Stack>
          ))}
        </Stack>
      </Paper>
    </Container>
  )
}



