import { useMemo, useState, useEffect } from 'react'
import { Box, Chip, Container, IconButton, InputBase, Paper, Stack, Typography, Button, SwipeableDrawer, Divider } from '@mui/material'
import SearchIcon from '@mui/icons-material/Search'
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder'
import FavoriteIcon from '@mui/icons-material/Favorite'
import ShareIcon from '@mui/icons-material/Share'
import FilterListIcon from '@mui/icons-material/FilterList'

type Workout = {
  id: string
  title: string
  durationMin: number
  level: 'Dễ' | 'Trung bình' | 'Khó'
  category: 'Giảm cân' | 'Tăng cơ' | 'Giữ dáng' | 'Thư giãn'
  thumbnail?: string
}

const MOCK_WORKOUTS: Workout[] = [
  { id: 'w1', title: 'Cardio 15p đốt mỡ', durationMin: 15, level: 'Dễ', category: 'Giảm cân' },
  { id: 'w2', title: 'Chạy bền 30p', durationMin: 30, level: 'Trung bình', category: 'Giữ dáng' },
  { id: 'w3', title: 'Yoga giãn cơ 20p', durationMin: 20, level: 'Dễ', category: 'Thư giãn' },
  { id: 'w4', title: 'HIIT 12p nâng cao', durationMin: 12, level: 'Khó', category: 'Giảm cân' },
  { id: 'w5', title: 'Bodyweight toàn thân 25p', durationMin: 25, level: 'Trung bình', category: 'Tăng cơ' },
]

const goals = ['Giảm cân', 'Tăng cơ', 'Giữ dáng', 'Thư giãn'] as const
const levels = ['Dễ', 'Trung bình', 'Khó'] as const
const durations = ['Ngắn', 'Trung bình', 'Dài'] as const

export function Explore() {
  const [query, setQuery] = useState('')
  const [goal, setGoal] = useState<string>('')
  const [level, setLevel] = useState<string>('')
  const [duration, setDuration] = useState<string>('')
  const [favorites, setFavorites] = useState<Record<string, boolean>>({})
  const [filterOpen, setFilterOpen] = useState(false)

  // Scroll to top when component mounts
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  const items = useMemo(() => {
    return MOCK_WORKOUTS.filter((w) =>
      (query ? w.title.toLowerCase().includes(query.toLowerCase()) : true)
      && (goal ? w.category === goal : true)
      && (level ? w.level === level : true)
      && (duration ? (
        duration === 'Ngắn' ? w.durationMin <= 15 : duration === 'Trung bình' ? (w.durationMin > 15 && w.durationMin <= 30) : w.durationMin > 30
      ) : true)
    )
  }, [query, goal, level, duration])

  return (
    <Container maxWidth={false} sx={{ px: 0, py: 2 }}>
      {/* Search with Filter icon */}
      <Paper variant="outlined" sx={{ px: 1, py: 0.5, bgcolor: 'background.paper' }}>
        <Stack direction="row" alignItems="center" spacing={1}>
          <SearchIcon sx={{ color: 'white', opacity: 0.7 }} />
          <InputBase fullWidth placeholder="Tìm bài tập hoặc chủ đề" value={query} onChange={(e) => setQuery(e.target.value)} sx={{ color: 'white' }} />
          <IconButton color="inherit" onClick={() => setFilterOpen(true)}>
            <FilterListIcon />
          </IconButton>
        </Stack>
      </Paper>

      {/* Personalized suggestions */}
      <Box sx={{ mt: 2 }}>
        <Typography variant="subtitle2" color="text.secondary">Phù hợp với bạn</Typography>
        <Typography variant="body2">Bạn hay chạy bộ → Gợi ý bài tập tăng sức bền & yoga giãn cơ</Typography>
      </Box>

      {/* List layout (1 column) */}
      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr', gap: 2, mt: 2 }}>
        {items.map((w) => (
          <Paper key={w.id} variant="outlined" sx={{ p: 1.5, borderRadius: 2 }}>
            <Box sx={{ height: 120 }} className="rounded-lg bg-white/5" />
            <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mt: 1.25 }}>
              <Typography variant="subtitle2" sx={{ pr: 1 }}>{w.title}</Typography>
              <IconButton size="small" color={favorites[w.id] ? 'error' : 'default'} onClick={() => setFavorites({ ...favorites, [w.id]: !favorites[w.id] })}>
                {favorites[w.id] ? <FavoriteIcon fontSize="small" /> : <FavoriteBorderIcon fontSize="small" />}
              </IconButton>
            </Stack>
            <Stack direction="row" spacing={1} sx={{ mt: 0.75 }}>
              <Chip size="small" label={`${w.durationMin}p`} variant="outlined" />
              <Chip size="small" label={`Độ khó: ${w.level}`} variant="outlined" />
            </Stack>
            <Stack direction="row" spacing={1} sx={{ mt: 1.25 }}>
              <Button size="small" variant="contained" color="success">Bắt đầu</Button>
              <Button size="small" variant="outlined">Thêm vào kế hoạch</Button>
              <IconButton size="small" sx={{ ml: 'auto' }}><ShareIcon fontSize="small" /></IconButton>
            </Stack>
          </Paper>
        ))}
      </Box>

      {/* Thematic content */}
      <Box sx={{ mt: 3 }}>
        <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>Chuyên đề tuần</Typography>
        <Stack spacing={1.5}>
          <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2 }}>Thử thách 7 ngày plank</Paper>
          <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2 }}>Yoga buổi sáng cho người mới</Paper>
          <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2 }}>Chạy 5km trong 30 phút</Paper>
        </Stack>
      </Box>

      {/* Highlights */}
      <Box sx={{ mt: 3, mb: 10 }}>
        <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>Nổi bật</Typography>
        <Stack spacing={1.5}>
          <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2 }}>Top bài tập phổ biến</Paper>
          <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2 }}>Nhiều người yêu thích</Paper>
        </Stack>
      </Box>

      {/* Bottom sheet for filters */}
      <SwipeableDrawer
        anchor="bottom"
        open={filterOpen}
        onOpen={() => setFilterOpen(true)}
        onClose={() => setFilterOpen(false)}
        PaperProps={{ sx: { bgcolor: 'background.paper', borderTopLeftRadius: 12, borderTopRightRadius: 12 } }}
      >
        <Box sx={{ p: 2 }}>
          <Typography variant="subtitle1" sx={{ mb: 1 }}>Bộ lọc</Typography>
          <Typography variant="caption" color="text.secondary">Mục tiêu</Typography>
          <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', mb: 1.5 }}>
            {goals.map((g) => (
              <Chip key={g} label={g} onClick={() => setGoal(goal === g ? '' : g)} variant={goal === g ? 'filled' : 'outlined'} color={goal === g ? 'success' : 'default'} />
            ))}
          </Stack>
          <Divider sx={{ opacity: 0.1, my: 1 }} />
          <Typography variant="caption" color="text.secondary">Mức độ</Typography>
          <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', mb: 1.5 }}>
            {levels.map((lv) => (
              <Chip key={lv} label={lv} onClick={() => setLevel(level === lv ? '' : lv)} variant={level === lv ? 'filled' : 'outlined'} color={level === lv ? 'success' : 'default'} />
            ))}
          </Stack>
          <Divider sx={{ opacity: 0.1, my: 1 }} />
          <Typography variant="caption" color="text.secondary">Thời lượng</Typography>
          <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', mb: 2 }}>
            {durations.map((d) => (
              <Chip key={d} label={d} onClick={() => setDuration(duration === d ? '' : d)} variant={duration === d ? 'filled' : 'outlined'} color={duration === d ? 'success' : 'default'} />
            ))}
          </Stack>
          <Stack direction="row" spacing={1}>
            <Button variant="outlined" onClick={() => { setGoal(''); setLevel(''); setDuration('') }}>Xoá lọc</Button>
            <Button variant="contained" color="success" onClick={() => setFilterOpen(false)}>Áp dụng</Button>
          </Stack>
        </Box>
      </SwipeableDrawer>
    </Container>
  )
}


