import { Avatar, Box, Button, Chip, Container, Dialog, DialogActions, DialogContent, DialogTitle, FormControl, FormControlLabel, FormLabel, IconButton, InputLabel, Paper, Radio, RadioGroup, Select, Stack, TextField, Typography, MenuItem } from '@mui/material'
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera'
import EditIcon from '@mui/icons-material/Edit'
import ArrowBackIosNewIcon from '@mui/icons-material/ArrowBackIosNew'
import { useNavigate } from 'react-router-dom'
import { useMemo, useRef, useState, useEffect } from 'react'
import { useUserData } from '../../services/userData.tsx'

export function PersonalInfo() {
  const navigate = useNavigate()
  const { data, save, loading } = useUserData()

  // Avatar & cover state (demo only; could be wired to backend/localStorage)
  const [avatarUrl, setAvatarUrl] = useState<string>('')
  const [coverUrl, setCoverUrl] = useState<string>('')
  const avatarInputRef = useRef<HTMLInputElement>(null)
  const coverInputRef = useRef<HTMLInputElement>(null)

  // Scroll to top when component mounts
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  // Workout info state
  const [goal, setGoal] = useState<string>('giamcan')
  const [level, setLevel] = useState<'begin'|'inter'|'adv'>('inter')
  const [heightCm, setHeightCm] = useState<number>(170)
  const [weightKg, setWeightKg] = useState<number>(65)

  // Basic profile fields synced with Firestore
  const [fullName, setFullName] = useState<string>('')
  const [email, setEmail] = useState<string>('')
  const [phone, setPhone] = useState<string>('')
  const [gender, setGender] = useState<'male'|'female'|'other'>('other')

  useEffect(() => {
    if (!loading) {
      setFullName(data?.fullName || '')
      setEmail(data?.email || '')
      setPhone(data?.phone || '')
      setGender((data?.gender as any) || 'other')
    }
  }, [data, loading])

  const bmi = useMemo(() => {
    const h = heightCm / 100
    if (!h) return 0
    return Number((weightKg / (h*h)).toFixed(1))
  }, [heightCm, weightKg])

  const avgCalories = useMemo(() => {
    // simple demo calc based on level
    const base = 250
    const mult = level === 'begin' ? 1 : level === 'inter' ? 1.3 : 1.6
    return Math.round(base * mult)
  }, [level])

  // Modal states
  const [openAvatarModal, setOpenAvatarModal] = useState(false)
  const [openCoverModal, setOpenCoverModal] = useState(false)
  const [openWorkoutModal, setOpenWorkoutModal] = useState(false)

  return (
    <Box>
      {/* Header removed as requested */}

      <Container maxWidth={false} sx={{ px: 0, py: 2}}>
        <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2 }}>
        <IconButton color="inherit" onClick={() => navigate(-1)}>
          <ArrowBackIosNewIcon fontSize="small" />
        </IconButton>
        <Typography variant="h6" fontWeight={800}>Thông tin cá nhân</Typography>
      </Stack>
        {/* Header with cover and avatar overlay */}
        <Box sx={{ position: 'relative', height: 200, mb: 8 }}>
          {/* Cover image placeholder */}
          <Box sx={{ position: 'absolute', inset: 0, border: '1px solid rgba(255,255,255,0.08)', borderRadius: 3, overflow: 'hidden', bgcolor: coverUrl ? 'transparent' : 'rgba(255,255,255,0.04)' }}>
            {coverUrl && (
              <img src={coverUrl} alt="cover" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            )}
          </Box>
          {/* Actions top-right */}
          <Stack direction="row" spacing={1} sx={{ position: 'absolute', top: 8, right: 8 }}>
            <IconButton color="inherit" size="small" aria-label="Chỉnh ảnh bìa" onClick={()=>setOpenCoverModal(true)} sx={{ bgcolor: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)' }}>
              <PhotoCameraIcon fontSize="small" />
            </IconButton>
            <IconButton color="inherit" size="small" aria-label="Chỉnh sửa thông tin" onClick={()=>navigate('/edit-profile')} sx={{ bgcolor: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)' }}>
              <EditIcon fontSize="small" />
            </IconButton>
          </Stack>
          {/* Avatar */}
          <Avatar src={avatarUrl || undefined} sx={{ width: 96, height: 96, position: 'absolute', left: '50%', transform: 'translateX(-50%)', bottom: -48, border: '3px solid #0b1117', boxShadow: '0 4px 12px rgba(0,0,0,0.4)' }}>TZ</Avatar>
          <IconButton size="small" color="primary" onClick={()=>setOpenAvatarModal(true)} sx={{ position: 'absolute', left: '50%', transform: 'translateX(28px)', bottom: -48, bgcolor: 'background.paper', border: '1px solid rgba(255,255,255,0.12)' }}>
            <PhotoCameraIcon fontSize="small" />
          </IconButton>
        </Box>

        {/* Name and membership rank */}
        <Stack alignItems="center" spacing={0.5} sx={{ mb: 2 }}>
          <Typography variant="subtitle1" fontWeight={800}>{loading ? 'Đang tải…' : (fullName || 'Người dùng')}</Typography>
          <Chip size="small" label="Vàng" color="success" variant="outlined" />
        </Stack>

        {/* Sections */}
        <Stack spacing={2.25} sx={{ px: 0 }}>
          {/* Basic info */}
          <Paper variant="outlined" sx={{ p: 1.75, borderRadius: 3 }}>
            <Typography variant="subtitle2" sx={{ mb: 2 }}>Thông tin cơ bản</Typography>
            <Stack spacing={2}>
              <TextField size="small" label="Họ và tên" value={fullName} onChange={(e)=>setFullName(e.target.value)} fullWidth />
              <FormControl size="small">
                <InputLabel>Giới tính</InputLabel>
                <Select label="Giới tính" value={gender} onChange={(e)=>setGender(e.target.value as any)}>
                  <MenuItem value="male">Nam</MenuItem>
                  <MenuItem value="female">Nữ</MenuItem>
                  <MenuItem value="other">Khác</MenuItem>
                </Select>
              </FormControl>
              <TextField size="small" type="email" label="Email" value={email} onChange={(e)=>setEmail(e.target.value)} fullWidth />
              <TextField size="small" label="Số điện thoại" value={phone} onChange={(e)=>setPhone(e.target.value)} fullWidth />
              <Stack direction="row" spacing={1}>
                <Button variant="contained" onClick={async()=>{ await save({ fullName, email, phone, gender }); }}>Lưu</Button>
                <Button variant="outlined" onClick={()=>{ setFullName(data?.fullName || ''); setEmail(data?.email || ''); setPhone(data?.phone || ''); setGender((data?.gender as any) || 'other'); }}>Hoàn tác</Button>
              </Stack>
            </Stack>
          </Paper>

          {/* Workout info - 2 column balanced cards */}
          <Paper variant="outlined" sx={{ p: 1.75, borderRadius: 3 }}>
            <Box sx={{ maxWidth: 520, mx: 'auto' }}>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>Thông tin tập luyện</Typography>
              <Box sx={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 1,
                justifyContent: 'center',
                alignItems: 'stretch'
              }}>
              <Paper variant="outlined" sx={{ p: 1, borderRadius: 2 }}>
                <Stack alignItems="center" spacing={0.25} sx={{ textAlign: 'center' }}>
                  <Typography variant="caption" color="text.secondary">🎯 Mục tiêu</Typography>
                  <Typography variant="body2" fontWeight={700}>{goal==='giamcan'?'Giảm cân':goal==='tangco'?'Tăng cơ':'Giữ dáng'}</Typography>
                </Stack>
              </Paper>
              <Paper variant="outlined" sx={{ p: 1, borderRadius: 2 }}>
                <Stack alignItems="center" spacing={0.25} sx={{ textAlign: 'center' }}>
                  <Typography variant="caption" color="text.secondary">🏋️ Cấp độ</Typography>
                  <Typography variant="body2" fontWeight={700}>{level==='begin'?'Mới bắt đầu':level==='inter'?'Trung cấp':'Nâng cao'}</Typography>
                </Stack>
              </Paper>
              <Paper variant="outlined" sx={{ p: 1, borderRadius: 2 }}>
                <Stack alignItems="center" spacing={0.25} sx={{ textAlign: 'center' }}>
                  <Typography variant="caption" color="text.secondary">📏 Chiều cao</Typography>
                  <Typography variant="body2" fontWeight={700}>{heightCm} cm</Typography>
                </Stack>
              </Paper>
              <Paper variant="outlined" sx={{ p: 1, borderRadius: 2 }}>
                <Stack alignItems="center" spacing={0.25} sx={{ textAlign: 'center' }}>
                  <Typography variant="caption" color="text.secondary">⚖️ Cân nặng</Typography>
                  <Typography variant="body2" fontWeight={700}>{weightKg} kg</Typography>
                </Stack>
              </Paper>
              <Paper variant="outlined" sx={{ p: 1, borderRadius: 2 }}>
                <Stack alignItems="center" spacing={0.25} sx={{ textAlign: 'center' }}>
                  <Typography variant="caption" color="text.secondary">📊 BMI</Typography>
                  <Typography variant="body2" fontWeight={700}>{bmi}</Typography>
                </Stack>
              </Paper>
              <Paper variant="outlined" sx={{ p: 1, borderRadius: 2 }}>
                <Stack alignItems="center" spacing={0.25} sx={{ textAlign: 'center' }}>
                  <Typography variant="caption" color="text.secondary">🔥 Calo TB</Typography>
                  <Typography variant="body2" fontWeight={700}>{avgCalories} kcal</Typography>
                </Stack>
              </Paper>
              </Box>
            </Box>
          </Paper>

          {/* Personal shortcuts */}
          <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 3 }}>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>Tùy chọn cá nhân</Typography>
            <Stack direction="row" spacing={1}>
              <Button variant="outlined">Lịch sử tập luyện</Button>
              <Button variant="outlined">Cài đặt mục tiêu</Button>
              <Button variant="outlined" >Đồng bộ thiết bị</Button>
            </Stack>
          </Paper>

          {/* Hidden inputs for image selects */}
          <input type="file" accept="image/*" ref={avatarInputRef} style={{ display: 'none' }} onChange={(e)=>{ const f=e.target.files && e.target.files[0]; if(!f) return; const url=URL.createObjectURL(f); setAvatarUrl(url); setOpenAvatarModal(false) }} />
          <input type="file" accept="image/*" ref={coverInputRef} style={{ display: 'none' }} onChange={(e)=>{ const f=e.target.files && e.target.files[0]; if(!f) return; const url=URL.createObjectURL(f); setCoverUrl(url); setOpenCoverModal(false) }} />
        </Stack>
      </Container>

      {/* Edit Profile full-screen dialog moved to dedicated screen (EditProfile.tsx) */}

      {/* Avatar modal */}
      <Dialog open={openAvatarModal} onClose={()=>setOpenAvatarModal(false)} fullWidth maxWidth="xs" disableScrollLock sx={{ '& .MuiDialog-container': { alignItems: 'center', justifyContent: 'center' } }} PaperProps={{ sx: { width: '100%', maxWidth: { xs: 'calc(100% - 24px)', sm: 420 }, m: '0 auto', borderRadius: 2, boxSizing: 'border-box' } }}>
        <DialogTitle>Đổi ảnh đại diện</DialogTitle>
        <DialogContent>
          <Button variant="outlined" onClick={()=>avatarInputRef.current?.click()}>Chọn ảnh từ thiết bị</Button>
        </DialogContent>
        <DialogActions>
          <Button onClick={()=>setOpenAvatarModal(false)}>Đóng</Button>
          <Button onClick={()=>avatarInputRef.current?.click()} variant="contained">Xác nhận</Button>
        </DialogActions>
      </Dialog>

      {/* Cover modal */}
      <Dialog open={openCoverModal} onClose={()=>setOpenCoverModal(false)} fullWidth maxWidth="xs" disableScrollLock sx={{ '& .MuiDialog-container': { alignItems: 'center', justifyContent: 'center' } }} PaperProps={{ sx: { width: '100%', maxWidth: { xs: 'calc(100% - 24px)', sm: 420 }, m: '0 auto', borderRadius: 2, boxSizing: 'border-box' } }}>
        <DialogTitle>Chỉnh ảnh bìa</DialogTitle>
        <DialogContent>
          <Button variant="outlined" onClick={()=>coverInputRef.current?.click()}>Chọn ảnh bìa</Button>
        </DialogContent>
        <DialogActions>
          <Button onClick={()=>setOpenCoverModal(false)}>Đóng</Button>
          <Button onClick={()=>coverInputRef.current?.click()} variant="contained">Xác nhận</Button>
        </DialogActions>
      </Dialog>

      {/* Workout edit modal */}
      <Dialog open={openWorkoutModal} onClose={()=>setOpenWorkoutModal(false)} fullWidth maxWidth="xs" disableScrollLock sx={{ '& .MuiDialog-container': { alignItems: 'center', justifyContent: 'center' } }} PaperProps={{ sx: { width: '100%', maxWidth: { xs: 'calc(100% - 24px)', sm: 420 }, m: '0 auto', borderRadius: 2, boxSizing: 'border-box' } }}>
        <DialogTitle>Chỉnh sửa thông tin tập luyện</DialogTitle>
        <DialogContent>
          <Stack spacing={1.25} sx={{ mt: 1 }}>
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
        </DialogContent>
        <DialogActions>
          <Button onClick={()=>setOpenWorkoutModal(false)}>Đóng</Button>
          <Button onClick={()=>setOpenWorkoutModal(false)} variant="contained">Xác nhận</Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}


