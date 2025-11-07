import { Avatar, Box, Button, Chip, Container, IconButton, LinearProgress, Paper, Stack, TextField, Typography, MenuItem, Select } from '@mui/material'
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera'
import EditIcon from '@mui/icons-material/Edit'
import ArrowBackIosNewIcon from '@mui/icons-material/ArrowBackIosNew'
import CameraAltIcon from '@mui/icons-material/CameraAlt'
import SaveIcon from '@mui/icons-material/Save'
import { useNavigate } from 'react-router-dom'
import { useMemo, useRef, useState, useEffect } from 'react'
import { useUserData } from '../../services/userData.tsx'
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore'
import { getFirebase } from '../../lib/firebase'
import { uploadAvatar, uploadCover } from '../../services/cloudinaryService'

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
  const { db, auth } = getFirebase()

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
  const [editMode, setEditMode] = useState(true)
  const [fullName, setFullName] = useState<string>('')
  const [email, setEmail] = useState<string>('')
  const [phone, setPhone] = useState<string>('')
  const [gender, setGender] = useState<'male'|'female'|'other'>('other')
  const [age, setAge] = useState<number>(25)
  const [heightCm, setHeightCm] = useState<number | ''>('')
  const [weightKg, setWeightKg] = useState<number | ''>('')
  const [activityLevel, setActivityLevel] = useState<string>('')
  const [dietType, setDietType] = useState<string>('')

  // Survey data state
  const [survey, setSurvey] = useState<any | null>(null)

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
      
      // Load avatar and cover URLs
      if (data?.avatarUrl) setAvatarUrl(data.avatarUrl)
      if (data?.coverUrl) setCoverUrl(data.coverUrl)
    }
  }, [data, loading])

  // Load survey_data/{uid}
  useEffect(() => {
    let isMounted = true
    const loadSurvey = async () => {
      try {
        const uid = auth.currentUser?.uid
        if (!uid) { return }
        const ref = doc(db, 'survey_data', uid)
        const snap = await getDoc(ref)
        if (!isMounted) return
        if (snap.exists()) {
          const d = snap.data() as any
          setSurvey(d)
          // Initialize editable states from survey
          if (typeof d.age === 'number') setAge(d.age)
          if (typeof d.height_cm === 'number') setHeightCm(d.height_cm)
          if (typeof d.weight_kg === 'number') setWeightKg(d.weight_kg)
          if (typeof d.activity_level === 'string') setActivityLevel(d.activity_level)
          if (typeof d.diet_type === 'string') setDietType(d.diet_type)
        } else {
          setSurvey(null)
          // Reset editable fields if no survey
          setHeightCm('')
          setWeightKg('')
          setActivityLevel('')
          setDietType('')
        }
      } catch (e) {
        console.warn('Failed to load survey_data:', e)
        setSurvey(null)
      } finally {}
    }
    loadSurvey()
    return () => { isMounted = false }
  }, [db, auth])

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
      const uid = auth.currentUser?.uid
      // Map English codes to Vietnamese for saving survey fields
      const genderVi = ((): string | undefined => {
        if (gender === 'male') return 'Nam'
        if (gender === 'female') return 'Nữ'
        if (gender === 'other') return 'Khác'
        return undefined
      })()
      const activityMapToVi: Record<string, string> = {
        'Ít vận động': 'Ít vận động', sedentary: 'Ít vận động',
        'Vận động nhẹ': 'Vận động nhẹ', light: 'Vận động nhẹ',
        'Vận động vừa': 'Vận động vừa', moderate: 'Vận động vừa',
        'Vận động nhiều': 'Vận động nhiều', active: 'Vận động nhiều',
        'Vận động rất nhiều': 'Vận động rất nhiều', very_active: 'Vận động rất nhiều'
      }
      const dietMapToVi: Record<string, string> = {
        'Ăn bình thường': 'Ăn bình thường', normal: 'Ăn bình thường', standard: 'Ăn bình thường',
        'Ăn chay': 'Ăn chay', vegetarian: 'Ăn chay',
        'Thuần chay': 'Thuần chay', vegan: 'Thuần chay',
        'Keto': 'Keto', keto: 'Keto',
        'Ít tinh bột': 'Ít tinh bột', low_carb: 'Ít tinh bột', 'Low-carb': 'Ít tinh bột'
      }
      // Save to survey_data if logged in
      if (uid) {
        const surveyRef = doc(db, 'survey_data', uid)
        await setDoc(surveyRef, {
          userId: uid,
          age: typeof age === 'number' ? age : undefined,
          gender: genderVi,
          height_cm: typeof heightCm === 'number' ? heightCm : undefined,
          weight_kg: typeof weightKg === 'number' ? weightKg : undefined,
          activity_level: activityLevel ? (activityMapToVi[activityLevel] || activityLevel) : undefined,
          diet_type: dietType ? (dietMapToVi[dietType] || dietType) : undefined,
          updatedAt: serverTimestamp()
        }, { merge: true })
        // Reflect back to local survey cache
        setSurvey((prev: any) => ({ ...(prev || {}),
          age: typeof age === 'number' ? age : (prev as any)?.age,
          gender: genderVi || (prev as any)?.gender,
          height_cm: typeof heightCm === 'number' ? heightCm : (prev as any)?.height_cm,
          weight_kg: typeof weightKg === 'number' ? weightKg : (prev as any)?.weight_kg,
          activity_level: activityLevel ? (activityMapToVi[activityLevel] || activityLevel) : (prev as any)?.activity_level,
          diet_type: dietType ? (dietMapToVi[dietType] || dietType) : (prev as any)?.diet_type,
        }))
      }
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

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    
    if (!auth.currentUser?.uid) {
      alert('Vui lòng đăng nhập để upload avatar')
      return
    }

    // Validate file type
    if (!file.type.startsWith('image/')) {
      alert('Vui lòng chọn file ảnh')
      return
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      alert('Kích thước file không được vượt quá 5MB')
      return
    }

    try {
      // Show preview immediately
      const reader = new FileReader()
      reader.onloadend = () => {
        setAvatarUrl(reader.result as string)
      }
      reader.readAsDataURL(file)

      // Upload to Cloudinary
      const uploadedUrl = await uploadAvatar(file, auth.currentUser.uid)
      setAvatarUrl(uploadedUrl)
      
      // Update user data
      await save({ avatarUrl: uploadedUrl })
      
      alert('✅ Upload avatar thành công!')
    } catch (error) {
      console.error('Error uploading avatar:', error)
      alert('❌ Lỗi khi upload avatar: ' + (error instanceof Error ? error.message : 'Unknown error'))
    }
  }

  const handleCoverChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    
    if (!auth.currentUser?.uid) {
      alert('Vui lòng đăng nhập để upload cover')
      return
    }

    // Validate file type
    if (!file.type.startsWith('image/')) {
      alert('Vui lòng chọn file ảnh')
      return
    }

    // Validate file size (max 10MB for cover)
    if (file.size > 10 * 1024 * 1024) {
      alert('Kích thước file không được vượt quá 10MB')
      return
    }

    try {
      // Show preview immediately
      const reader = new FileReader()
      reader.onloadend = () => {
        setCoverUrl(reader.result as string)
      }
      reader.readAsDataURL(file)

      // Upload to Cloudinary
      const uploadedUrl = await uploadCover(file, auth.currentUser.uid)
      setCoverUrl(uploadedUrl)
      
      // Update user data
      await save({ coverUrl: uploadedUrl })
      
      alert('✅ Upload cover thành công!')
    } catch (error) {
      console.error('Error uploading cover:', error)
      alert('❌ Lỗi khi upload cover: ' + (error instanceof Error ? error.message : 'Unknown error'))
    }
  }

  // lấy dữ liệu đã khảo sát sang giá trị phụ thuộc display
  const genderMap: Record<string, string> = { male: 'Nam', female: 'Nữ', other: 'Khác', '♂️ Nam': 'Nam', '♀️ Nữ': 'Nữ', '⚧ Khác': 'Khác' }
  const activityMap: Record<string, string> = {
    sedentary: "Ít vận động",
    light: "Vận động nhẹ",
    moderate: "Vận động vừa",
    active: "Vận động nhiều",
    very_active: "Vận động rất nhiều",
    'Ít vận động': 'Ít vận động',
    'Vận động nhẹ': 'Vận động nhẹ',
    'Vận động vừa': 'Vận động vừa',
    'Vận động nhiều': 'Vận động nhiều',
    'Vận động rất nhiều': 'Vận động rất nhiều',
  }
  const dietMap: Record<string,string> = {
    standard: 'Ăn bình thường',
    vegetarian: 'Ăn chay',
    vegan: 'Thuần chay',
    keto: 'Keto',
    low_carb: 'Ít tinh bột',
    'Ăn bình thường': 'Ăn bình thường', 'Ăn chay': 'Ăn chay', 'Thuần chay': 'Thuần chay', 'Keto': 'Keto', 'Ít tinh bột': 'Ít tinh bột'
  }

  const info = {
    fullName: fullName,
    age: survey?.age ?? age,
    gender: genderMap[survey?.gender] || genderMap[gender] || '-',
    height_cm: survey?.height_cm ?? '-',
    weight_kg: survey?.weight_kg ?? '-',
    activity_level: survey?.activity_level ? (activityMap[survey?.activity_level] || survey?.activity_level) : (activityLevel || '-'),
    diet_type: survey?.diet_type ? (dietMap[survey?.diet_type] || survey?.diet_type) : (dietType || '-'),
    eating_habits: Array.isArray(survey?.eating_habits) ? survey.eating_habits.join(', ') : '-',
    food_allergies: survey?.food_allergies ?? '-',
    goals: Array.isArray(survey?.goals) ? survey.goals.join(', ') : '-',
    preferred_workout_days: survey?.preferred_workout_days || '-',
    preferred_time: survey?.preferred_time || '-',
    email: email,
    phone: phone
  }

  return (
    <Container maxWidth={false} sx={{ px: 0, py: 2, pb: 10 }}>
      {/* Header */}
      <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2, px: 0 }}>
        <IconButton color="inherit" onClick={() => navigate(-1)}>
          <ArrowBackIosNewIcon fontSize="small" />
        </IconButton>
        <Typography variant="h6" fontWeight={800}>Thông tin cá nhân</Typography>
      </Stack>

      {/* Cover & Avatar Section */}
      <Box sx={{ position: 'relative', mb: 10, px: 0 }}>
        {/* Cover Image */}
        <Box 
          sx={{ 
            position: 'relative',
            height: 200,
            borderRadius: 1,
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
      <Box sx={{ textAlign: 'center', mb: 3, px: 0 }}>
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
                borderRadius: 2,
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
      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 2, mb: 3, px: 0 }}>
        <Paper 
          sx={{ 
            p: 2,
            borderRadius: 1,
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
            borderRadius: 1,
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
            borderRadius: 1,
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
      <Box sx={{ px: 0 }}>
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
          <Paper sx={{ p: 2, borderRadius: 1, bgcolor: 'rgba(255,255,255,0.05)' }}>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)', mb: 1, display: 'block' }}>
              Họ và tên
            </Typography>
            {editMode ? (
              <TextField
                fullWidth
                value={info.fullName}
                onChange={(e) => setFullName(e.target.value)}
                variant="standard"
                sx={{ '& input': { color: '#fff', fontSize: '1rem', fontWeight: 600 } }}
              />
            ) : (
              <Typography variant="body1" fontWeight={600}>{info.fullName || '-'}</Typography>
            )}
          </Paper>

          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
            <Paper sx={{ p: 2, borderRadius: 1, bgcolor: 'rgba(255,255,255,0.05)' }}>
              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)', mb: 1, display: 'block' }}>
                Tuổi
              </Typography>
          {editMode ? (
            <TextField
              fullWidth
              type="number"
              value={typeof age === 'number' ? age : ''}
              onChange={(e) => setAge(e.target.value === '' ? 0 : Number(e.target.value))}
              variant="standard"
              sx={{ '& input': { color: '#fff', fontSize: '1rem', fontWeight: 600 } }}
            />
          ) : (
                <Typography variant="body1" fontWeight={600}>{info.age} tuổi</Typography>
              )}
            </Paper>
            <Paper sx={{ p: 2, borderRadius: 1, bgcolor: 'rgba(255,255,255,0.05)' }}>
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
                  <MenuItem value="male">Nam</MenuItem>
                  <MenuItem value="female">Nữ</MenuItem>
                  <MenuItem value="other">Khác</MenuItem>
                </Select>
              ) : (
                <Typography variant="body1" fontWeight={600}>{info.gender}</Typography>
              )}
            </Paper>
          </Box>
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
            <Paper sx={{ p: 2, borderRadius: 1, bgcolor: 'rgba(255,255,255,0.05)' }}>
              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)', mb: 1, display: 'block' }}>Chiều cao (cm)</Typography>
          {editMode ? (
            <TextField
              fullWidth
              type="number"
              value={heightCm}
              onChange={(e) => setHeightCm(e.target.value === '' ? '' : Number(e.target.value))}
              variant="standard"
              sx={{ '& input': { color: '#fff', fontSize: '1rem', fontWeight: 600 } }}
            />
          ) : (
            <Typography variant="body1" fontWeight={600}>{info.height_cm}</Typography>
          )}
            </Paper>
            <Paper sx={{ p: 2, borderRadius: 1, bgcolor: 'rgba(255,255,255,0.05)' }}>
              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)', mb: 1, display: 'block' }}>Cân nặng (kg)</Typography>
          {editMode ? (
            <TextField
              fullWidth
              type="number"
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value === '' ? '' : Number(e.target.value))}
              variant="standard"
              sx={{ '& input': { color: '#fff', fontSize: '1rem', fontWeight: 600 } }}
            />
          ) : (
            <Typography variant="body1" fontWeight={600}>{info.weight_kg}</Typography>
          )}
            </Paper>
          </Box>
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
            <Paper sx={{ p: 2, borderRadius: 1, bgcolor: 'rgba(255,255,255,0.05)' }}>
              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)', mb: 1, display: 'block' }}>Mức độ hoạt động</Typography>
          {editMode ? (
            <Select
              value={activityLevel}
              onChange={(e) => setActivityLevel(e.target.value as string)}
              variant="standard"
              fullWidth
              sx={{ color: '#fff', fontWeight: 600 }}
            >
              <MenuItem value="Ít vận động">Ít vận động</MenuItem>
              <MenuItem value="Vận động nhẹ">Vận động nhẹ</MenuItem>
              <MenuItem value="Vận động vừa">Vận động vừa</MenuItem>
              <MenuItem value="Vận động nhiều">Vận động nhiều</MenuItem>
              <MenuItem value="Vận động rất nhiều">Vận động rất nhiều</MenuItem>
            </Select>
          ) : (
            <Typography variant="body1" fontWeight={600}>{info.activity_level}</Typography>
          )}
            </Paper>
            <Paper sx={{ p: 2, borderRadius: 1, bgcolor: 'rgba(255,255,255,0.05)' }}>
              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)', mb: 1, display: 'block' }}>Chế độ ăn</Typography>
          {editMode ? (
            <Select
              value={dietType}
              onChange={(e) => setDietType(e.target.value as string)}
              variant="standard"
              fullWidth
              sx={{ color: '#fff', fontWeight: 600 }}
            >
              <MenuItem value="Ăn bình thường">Ăn bình thường</MenuItem>
              <MenuItem value="Ăn chay">Ăn chay</MenuItem>
              <MenuItem value="Thuần chay">Thuần chay</MenuItem>
              <MenuItem value="Keto">Keto</MenuItem>
              <MenuItem value="Ít tinh bột">Ít tinh bột</MenuItem>
            </Select>
          ) : (
            <Typography variant="body1" fontWeight={600}>{info.diet_type}</Typography>
          )}
            </Paper>
          </Box>
          {/* Các trường bổ sung nếu muốn: Thói quen ăn uống, dị ứng, mục tiêu, ngày tập, giờ tập */}
          <Paper sx={{ p: 2, borderRadius: 1, bgcolor: 'rgba(255,255,255,0.04)' }}>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)', mb: 1, display: 'block' }}>Thói quen ăn uống</Typography>
            <Typography variant="body1" fontWeight={600}>{info.eating_habits}</Typography>
          </Paper>
          <Paper sx={{ p: 2, borderRadius: 1, bgcolor: 'rgba(255,255,255,0.04)' }}>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)', mb: 1, display: 'block' }}>Dị ứng thực phẩm</Typography>
            <Typography variant="body1" fontWeight={600}>{info.food_allergies}</Typography>
          </Paper>
          <Paper sx={{ p: 2, borderRadius: 1, bgcolor: 'rgba(255,255,255,0.04)' }}>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)', mb: 1, display: 'block' }}>Mục tiêu sức khỏe</Typography>
            <Typography variant="body1" fontWeight={600}>{info.goals}</Typography>
          </Paper>
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
            <Paper sx={{ p: 2, borderRadius: 2, bgcolor: 'rgba(255,255,255,0.04)' }}>
              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)', mb: 1, display: 'block' }}>Ngày tập ưa thích</Typography>
              <Typography variant="body1" fontWeight={600}>{info.preferred_workout_days}</Typography>
            </Paper>
            <Paper sx={{ p: 2, borderRadius: 1, bgcolor: 'rgba(255,255,255,0.04)' }}>
              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)', mb: 1, display: 'block' }}>Thời gian ưa thích</Typography>
              <Typography variant="body1" fontWeight={600}>{info.preferred_time}</Typography>
            </Paper>
          </Box>
          {/* Email, SĐT giữ nguyên, nếu muốn ẩn thì comment lại */}
          <Paper sx={{ p: 2, borderRadius: 1, bgcolor: 'rgba(255,255,255,0.03)' }}>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)', mb: 1, display: 'block' }}>Email</Typography>
            <Typography variant="body1" fontWeight={600} sx={{ color: 'rgba(255,255,255,0.8)' }}>{info.email || '-'}</Typography>
          </Paper>
          <Paper sx={{ p: 2, borderRadius: 1, bgcolor: 'rgba(255,255,255,0.03)' }}>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)', mb: 1, display: 'block' }}>Số điện thoại</Typography>
            <Typography variant="body1" fontWeight={600} sx={{ color: 'rgba(255,255,255,0.8)' }}>{info.phone || '-'}</Typography>
          </Paper>
        </Stack>
        {editMode && (
          <Button 
            fullWidth
            variant="contained"
            onClick={handleSave}
            sx={{
              mt: 3,
              py: 1.5,
              borderRadius: 1,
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
