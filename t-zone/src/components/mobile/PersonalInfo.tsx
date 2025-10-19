import { Avatar, Box, Button, Chip, Container, IconButton, LinearProgress, Paper, Stack, TextField, Typography, MenuItem, Select } from '@mui/material'
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera'
import EditIcon from '@mui/icons-material/Edit'
import ArrowBackIosNewIcon from '@mui/icons-material/ArrowBackIosNew'
import CameraAltIcon from '@mui/icons-material/CameraAlt'
import SaveIcon from '@mui/icons-material/Save'
import { useNavigate } from 'react-router-dom'
import { useMemo, useRef, useState, useEffect } from 'react'
import { useUserData } from '../../services/userData.tsx'

// Mock level data - replace with real data from Firebase
const LEVELS = [
  { name: 'Đồng', color: '#CD7F32', minXP: 0 },
  { name: 'Bạc', color: '#C0C0C0', minXP: 1000 },
  { name: 'Vàng', color: '#FFD700', minXP: 3000 },
  { name: 'Kim cương', color: '#B9F2FF', minXP: 7000 },
]

export function PersonalInfo() {
  const navigate = useNavigate()
  const { data, save, loading } = useUserData()

  // Avatar & cover state
  const [avatarUrl, setAvatarUrl] = useState<string>('')
  const [coverUrl, setCoverUrl] = useState<string>('')
  const avatarInputRef = useRef<HTMLInputElement>(null)
  const coverInputRef = useRef<HTMLInputElement>(null)

  // Scroll to top when component mounts
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  // Profile fields
  const [editMode, setEditMode] = useState(false)
  const [fullName, setFullName] = useState<string>('')
  const [email, setEmail] = useState<string>('')
  const [phone, setPhone] = useState<string>('')
  const [gender, setGender] = useState<'male'|'female'|'other'>('other')
  const [age, setAge] = useState<number>(25)

  // Real stats from user data
  const [xp, setXp] = useState(0)
  const [streak, setStreak] = useState(0)
  const [totalMinutes, setTotalMinutes] = useState(0)

  useEffect(() => {
    if (!loading && data) {
      setFullName(data?.fullName || data?.name || '')
      setEmail(data?.email || '')
      
      // Update stats from real data - using default values for new users
      setXp(0) // New users start with 0 XP
      setStreak(0) // New users start with 0 streak
      setTotalMinutes(0) // New users start with 0 total minutes
      setPhone(data?.phone || '')
      setGender((data?.gender as any) || 'other')
      setAge(data?.age || 25)
    }
  }, [data, loading])

  // Calculate current level
  const currentLevel = useMemo(() => {
    const sorted = [...LEVELS].reverse()
    return sorted.find(l => xp >= l.minXP) || LEVELS[0]
  }, [xp])

  const nextLevel = useMemo(() => {
    const currentIndex = LEVELS.findIndex(l => l.name === currentLevel.name)
    return LEVELS[currentIndex + 1]
  }, [currentLevel])

  const levelProgress = useMemo(() => {
    if (!nextLevel) return 100
    const current = xp - currentLevel.minXP
    const needed = nextLevel.minXP - currentLevel.minXP
    return Math.min(100, (current / needed) * 100)
  }, [xp, currentLevel, nextLevel])

  const handleSave = async () => {
    try {
      await save({
        fullName,
        name: fullName,
        email,
        phone,
        gender,
        age
      })
      setEditMode(false)
      alert('✅ Cập nhật thành công!')
    } catch (error) {
      console.error('Error saving:', error)
      alert('❌ Có lỗi xảy ra')
    }
  }

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onloadend = () => {
        setAvatarUrl(reader.result as string)
        // TODO: Upload to Firebase Storage
      }
      reader.readAsDataURL(file)
    }
  }

  const handleCoverChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onloadend = () => {
        setCoverUrl(reader.result as string)
        // TODO: Upload to Firebase Storage
      }
      reader.readAsDataURL(file)
    }
  }

  return (
    <Container maxWidth={false} sx={{ px: 0, py: 2, pb: 10 }}>
      {/* Header */}
      <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2, px: 2 }}>
        <IconButton color="inherit" onClick={() => navigate(-1)}>
          <ArrowBackIosNewIcon fontSize="small" />
        </IconButton>
        <Typography variant="h6" fontWeight={800}>Thông tin cá nhân</Typography>
      </Stack>

      {/* Cover & Avatar Section */}
      <Box sx={{ position: 'relative', mb: 10, px: 2 }}>
        {/* Cover Image */}
        <Box 
          sx={{ 
            position: 'relative',
            height: 200,
            borderRadius: 4,
            overflow: 'hidden',
            background: coverUrl 
              ? `url(${coverUrl}) center/cover`
              : 'linear-gradient(135deg, rgba(16, 185, 129, 0.2) 0%, rgba(20, 184, 166, 0.1) 100%)',
            border: '1px solid rgba(16, 185, 129, 0.3)',
            boxShadow: '0 12px 40px rgba(16, 185, 129, 0.15)'
          }}
        >
          {/* Change Cover Button */}
          <IconButton 
            onClick={() => coverInputRef.current?.click()}
            sx={{ 
              position: 'absolute',
              top: 12,
              right: 12,
              bgcolor: 'rgba(0,0,0,0.6)',
              backdropFilter: 'blur(10px)',
              '&:hover': { bgcolor: 'rgba(0,0,0,0.8)' }
            }}
          >
            <CameraAltIcon fontSize="small" />
          </IconButton>
          <input 
            ref={coverInputRef}
            type="file"
            accept="image/*"
            hidden
            onChange={handleCoverChange}
          />
          </Box>

        {/* Avatar with Level Border */}
        <Box 
          sx={{ 
            position: 'absolute',
            left: '50%',
            bottom: -60,
            transform: 'translateX(-50%)',
            zIndex: 10
          }}
        >
          <Box sx={{ position: 'relative' }}>
            {/* Level Glow Effect */}
            <Box 
              sx={{ 
                position: 'absolute',
                inset: -4,
                borderRadius: '50%',
                background: `linear-gradient(135deg, ${currentLevel.color}, ${currentLevel.color}40)`,
                filter: 'blur(8px)',
                opacity: 0.6
              }} 
            />
            
            {/* Avatar */}
            <Avatar
              src={avatarUrl}
              sx={{ 
                width: 120,
                height: 120,
                border: `4px solid ${currentLevel.color}`,
                bgcolor: 'rgba(255,255,255,0.1)',
                fontSize: 48,
                fontWeight: 700,
                position: 'relative'
              }}
            >
              {fullName?.[0] || '?'}
            </Avatar>

            {/* Change Avatar Button */}
            <IconButton
              onClick={() => avatarInputRef.current?.click()}
              sx={{ 
                position: 'absolute',
                bottom: 0,
                right: 0,
                bgcolor: currentLevel.color,
                color: '#000',
                width: 36,
                height: 36,
                '&:hover': { 
                  bgcolor: currentLevel.color,
                  filter: 'brightness(1.2)'
                }
              }}
              size="small"
            >
              <PhotoCameraIcon fontSize="small" />
            </IconButton>
            <input 
              ref={avatarInputRef}
              type="file"
              accept="image/*"
              hidden
              onChange={handleAvatarChange}
            />
          </Box>
        </Box>
        </Box>

      {/* User Name & Level */}
      <Box sx={{ textAlign: 'center', mb: 3, px: 2 }}>
        <Typography variant="h5" fontWeight={900} sx={{ mb: 1 }}>
          {fullName || 'Người dùng'}
        </Typography>
        
        {/* Level Chip */}
        <Chip 
          label={currentLevel.name}
                  sx={{
            bgcolor: `${currentLevel.color}20`,
            color: currentLevel.color,
                    fontWeight: 700,
            border: `2px solid ${currentLevel.color}`,
            boxShadow: `0 4px 12px ${currentLevel.color}40`
          }}
        />

        {/* Level Progress */}
        {nextLevel && (
          <Box sx={{ mt: 2, px: 4 }}>
            <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.5 }}>
              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)' }}>
                {xp} XP
              </Typography>
              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)' }}>
                {nextLevel.minXP} XP
              </Typography>
            </Stack>
            <LinearProgress 
              variant="determinate" 
              value={levelProgress}
              sx={{ 
                height: 8,
                borderRadius: 4,
                bgcolor: 'rgba(255,255,255,0.1)',
                '& .MuiLinearProgress-bar': {
                  bgcolor: currentLevel.color,
                  borderRadius: 4
                }
              }}
            />
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)', mt: 0.5, display: 'block' }}>
              Còn {nextLevel.minXP - xp} XP để đạt cấp {nextLevel.name}
            </Typography>
          </Box>
        )}
      </Box>

      {/* Quick Stats */}
      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 2, mb: 3, px: 2 }}>
        <Paper 
          sx={{ 
            p: 2,
            borderRadius: 3,
            textAlign: 'center',
            background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.15) 0%, rgba(239, 68, 68, 0.05) 100%)',
            border: '1px solid rgba(239, 68, 68, 0.3)'
          }}
        >
          <Typography variant="h6" fontWeight={900} sx={{ color: '#ef4444' }}>
            {xp}
          </Typography>
          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)' }}>
            Điểm XP
          </Typography>
        </Paper>

        <Paper 
          sx={{ 
            p: 2,
            borderRadius: 3,
            textAlign: 'center',
            background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.15) 0%, rgba(245, 158, 11, 0.05) 100%)',
            border: '1px solid rgba(245, 158, 11, 0.3)'
          }}
        >
          <Typography variant="h6" fontWeight={900} sx={{ color: '#f59e0b' }}>
            🔥 {streak}
          </Typography>
          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)' }}>
            Ngày streak
          </Typography>
          </Paper>

          <Paper 
          sx={{ 
            p: 2,
            borderRadius: 3,
            textAlign: 'center',
            background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.15) 0%, rgba(16, 185, 129, 0.05) 100%)',
            border: '1px solid rgba(16, 185, 129, 0.3)'
          }}
        >
          <Typography variant="h6" fontWeight={900} sx={{ color: '#10b981' }}>
            {Math.round(totalMinutes/60)}h
          </Typography>
          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)' }}>
            Tổng thời gian
          </Typography>
        </Paper>
      </Box>

      {/* Personal Information Section */}
      <Box sx={{ px: 2 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
          <Typography variant="h6" fontWeight={800}>
            Thông tin cơ bản
          </Typography>
          <IconButton 
            onClick={() => editMode ? handleSave() : setEditMode(true)}
            sx={{ 
              bgcolor: 'rgba(16, 185, 129, 0.2)',
              '&:hover': { bgcolor: 'rgba(16, 185, 129, 0.3)' }
            }}
          >
            {editMode ? <SaveIcon /> : <EditIcon />}
              </IconButton>
            </Stack>

        <Stack spacing={2}>
          {/* Full Name */}
          <Paper sx={{ p: 2, borderRadius: 3, bgcolor: 'rgba(255,255,255,0.05)' }}>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)', mb: 1, display: 'block' }}>
              Họ và tên
            </Typography>
            {editMode ? (
              <TextField
                fullWidth
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                variant="standard"
                sx={{ '& input': { color: '#fff', fontSize: '1rem', fontWeight: 600 } }}
              />
            ) : (
              <Typography variant="body1" fontWeight={600}>
                {fullName || '-'}
              </Typography>
            )}
              </Paper>

          {/* Age & Gender */}
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
            <Paper sx={{ p: 2, borderRadius: 3, bgcolor: 'rgba(255,255,255,0.05)' }}>
              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)', mb: 1, display: 'block' }}>
                Tuổi
              </Typography>
              {editMode ? (
                <TextField
                  fullWidth
                  type="number"
                  value={age}
                  onChange={(e) => setAge(Number(e.target.value))}
                  variant="standard"
                  sx={{ '& input': { color: '#fff', fontSize: '1rem', fontWeight: 600 } }}
                />
              ) : (
                <Typography variant="body1" fontWeight={600}>
                  {age} tuổi
                </Typography>
              )}
              </Paper>

            <Paper sx={{ p: 2, borderRadius: 3, bgcolor: 'rgba(255,255,255,0.05)' }}>
              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)', mb: 1, display: 'block' }}>
                Giới tính
              </Typography>
              {editMode ? (
                <Select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as any)}
                  variant="standard"
                  fullWidth
                  sx={{ color: '#fff', fontWeight: 600 }}
                >
                  <MenuItem value="male">♂️ Nam</MenuItem>
                  <MenuItem value="female">♀️ Nữ</MenuItem>
                  <MenuItem value="other">⚧ Khác</MenuItem>
                </Select>
              ) : (
                <Typography variant="body1" fontWeight={600}>
                  {gender === 'male' ? '♂️ Nam' : gender === 'female' ? '♀️ Nữ' : '⚧ Khác'}
                </Typography>
              )}
              </Paper>
          </Box>

          {/* Email */}
          <Paper sx={{ p: 2, borderRadius: 3, bgcolor: 'rgba(255,255,255,0.05)' }}>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)', mb: 1, display: 'block' }}>
              Email
            </Typography>
            <Typography variant="body1" fontWeight={600} sx={{ color: 'rgba(255,255,255,0.8)' }}>
              {email || '-'}
            </Typography>
          </Paper>

          {/* Phone */}
          <Paper sx={{ p: 2, borderRadius: 3, bgcolor: 'rgba(255,255,255,0.05)' }}>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)', mb: 1, display: 'block' }}>
              Số điện thoại
            </Typography>
            {editMode ? (
              <TextField
                fullWidth
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                variant="standard"
                placeholder="0912345678"
                sx={{ '& input': { color: '#fff', fontSize: '1rem', fontWeight: 600 } }}
              />
            ) : (
              <Typography variant="body1" fontWeight={600} sx={{ color: 'rgba(255,255,255,0.8)' }}>
                {phone || '-'}
              </Typography>
            )}
          </Paper>
        </Stack>

        {/* Save Button */}
        {editMode && (
          <Button 
            fullWidth
            variant="contained"
            onClick={handleSave}
            sx={{
              mt: 3,
              py: 1.5,
              borderRadius: 3,
              background: 'linear-gradient(135deg, #10b981, #14b8a6)',
              fontWeight: 700,
              fontSize: '1rem',
              '&:hover': {
                background: 'linear-gradient(135deg, #059669, #0d9488)',
              }
            }}
          >
            💾 Lưu thay đổi
          </Button>
        )}
    </Box>
    </Container>
  )
}
