import { Box, Container, FormControl, FormControlLabel, IconButton, FormLabel, InputLabel, MenuItem, Paper, Radio, RadioGroup, Select, Stack, TextField, Typography } from '@mui/material'
import ArrowBackIosNewIcon from '@mui/icons-material/ArrowBackIosNew'
import { useNavigate } from 'react-router-dom'
import { useMemo, useState, useEffect } from 'react'

export function EditProfile() {
  const navigate = useNavigate()

  // Scroll to top when component mounts
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  // Demo states; in real app these should come from user profile store/API
  const [fullName, setFullName] = useState<string>('TRUNG TRỰC')
  const [email, setEmail] = useState<string>('')
  const [phone, setPhone] = useState<string>('')
  const [birthday, setBirthday] = useState<string>('')
  const [gender, setGender] = useState<string>('nam')

  const [goal, setGoal] = useState<string>('giamcan')
  const [level, setLevel] = useState<'begin'|'inter'|'adv'>('inter')
  const [heightCm, setHeightCm] = useState<number>(170)
  const [weightKg, setWeightKg] = useState<number>(65)

  const bmi = useMemo(() => {
    const h = heightCm / 100
    if (!h) return 0
    return Number((weightKg / (h*h)).toFixed(1))
  }, [heightCm, weightKg])

  const avgCalories = useMemo(() => {
    const base = 250
    const mult = level === 'begin' ? 1 : level === 'inter' ? 1.3 : 1.6
    return Math.round(base * mult)
  }, [level])

  return (
    <Box>
      <Container maxWidth={false} sx={{ px: 0, py: 2, pb: 8 }}>
      <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2 }}>
        <IconButton color="inherit" onClick={() => navigate(-1)}>
          <ArrowBackIosNewIcon fontSize="small" />
        </IconButton>
        <Typography variant="h6" fontWeight={800}>Chỉnh sửa thông tin</Typography>
      </Stack>
        <Stack spacing={2}>
          {/* Basic info */}
          
          <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 3 }}>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>Thông tin cơ bản</Typography>
            <Stack spacing={1}>
              <TextField size="small" label="Họ và tên" value={fullName} onChange={(e)=>setFullName(e.target.value)} fullWidth />
              <TextField size="small" type="email" label="Email" value={email} onChange={(e)=>setEmail(e.target.value)} fullWidth />
              <TextField size="small" label="Số điện thoại" value={phone} onChange={(e)=>setPhone(e.target.value)} fullWidth />
              <TextField size="small" type="date" label="Ngày sinh" value={birthday} onChange={(e)=>setBirthday(e.target.value)} InputLabelProps={{ shrink: true }} fullWidth />
              <FormControl size="small">
                <InputLabel>Giới tính</InputLabel>
                <Select label="Giới tính" value={gender} onChange={(e)=>setGender(String(e.target.value))}>
                  <MenuItem value="nam">Nam</MenuItem>
                  <MenuItem value="nu">Nữ</MenuItem>
                  <MenuItem value="khac">Khác</MenuItem>
                </Select>
              </FormControl>
            </Stack>
          </Paper>

          {/* Workout info */}
          <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 3 }}>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>Thông tin tập luyện</Typography>
            <Stack spacing={1.25}>
              <FormControl size="small">
                <InputLabel>Mục tiêu</InputLabel>
                <Select label="Mục tiêu" value={goal} onChange={(e)=>setGoal(String(e.target.value))}>
                  <MenuItem value="giamcan">Giảm cân</MenuItem>
                  <MenuItem value="tangco">Tăng cơ</MenuItem>
                  <MenuItem value="gudang">Giữ dáng</MenuItem>
                </Select>
              </FormControl>
              <FormControl>
                <FormLabel>Cấp độ hiện tại</FormLabel>
                <RadioGroup row value={level} onChange={(e)=>setLevel(e.target.value as any)}>
                  <FormControlLabel value="begin" control={<Radio />} label="Mới bắt đầu" />
                  <FormControlLabel value="inter" control={<Radio />} label="Trung cấp" />
                  <FormControlLabel value="adv" control={<Radio />} label="Nâng cao" />
                </RadioGroup>
              </FormControl>
              <Stack direction="row" spacing={1}>
                <TextField size="small" type="number" label="Chiều cao (cm)" value={heightCm} onChange={(e)=>setHeightCm(Number(e.target.value))} fullWidth />
                <TextField size="small" type="number" label="Cân nặng (kg)" value={weightKg} onChange={(e)=>setWeightKg(Number(e.target.value))} fullWidth />
              </Stack>
              <Stack direction="row" spacing={1}>
                <TextField size="small" label="BMI" value={bmi} InputProps={{ readOnly: true }} fullWidth />
                <TextField size="small" label="Calo TB tiêu hao (kcal)" value={avgCalories} InputProps={{ readOnly: true }} fullWidth />
              </Stack>
            </Stack>
          </Paper>
        </Stack>
      </Container>
    </Box>
  )
}


