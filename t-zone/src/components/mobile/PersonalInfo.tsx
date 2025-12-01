import { Avatar, Box, Button, Chip, Container, IconButton, LinearProgress, Paper, Stack, TextField, Typography, MenuItem, Select } from '@mui/material'
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera'
import EditIcon from '@mui/icons-material/Edit'
import ArrowBackIosNewIcon from '@mui/icons-material/ArrowBackIosNew'
import CameraAltIcon from '@mui/icons-material/CameraAlt'
import SaveIcon from '@mui/icons-material/Save'
import { useNavigate } from 'react-router-dom'
import { useMemo, useRef, useState, useEffect } from 'react'
import { useUserData } from '../../services/userData.tsx'
import { doc, getDoc, setDoc, serverTimestamp, onSnapshot, collection, query, where, getDocs } from 'firebase/firestore'
import { getFirebase } from '../../lib/firebase'
import { uploadAvatar, uploadCover } from '../../services/cloudinaryService'

// Hệ thống cấp độ XP: Đồng -> Bạc -> Vàng -> Bạch kim -> Kim cương
const LEVELS = [
  { name: 'Đồng', color: '#CD7F32', minXP: 0 },           // Bronze - màu đồng
  { name: 'Bạc', color: '#C0C0C0', minXP: 1000 },       // Silver - màu bạc
  { name: 'Vàng', color: '#FFD700', minXP: 3000 },      // Gold - màu vàng
  { name: 'Bạch kim', color: '#E8E8E8', minXP: 5000 },  // Platinum - màu bạch kim (trắng bạc sáng)
  { name: 'Kim cương', color: '#B9F2FF', minXP: 7000 }, // Diamond - màu xanh kim cương
]

export function PersonalInfo() {
  const navigate = useNavigate()
  const { data, save, loading, username } = useUserData()
  const { db, auth } = getFirebase()

  // Avatar & cover state
  const [avatarUrl, setAvatarUrl] = useState<string>('')
  const [coverUrl, setCoverUrl] = useState<string>('')
  const avatarInputRef = useRef<HTMLInputElement>(null)
  const coverInputRef = useRef<HTMLInputElement>(null)
  const isUploadingCover = useRef(false)
  const isUploadingAvatar = useRef(false)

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
  const [heightCm, setHeightCm] = useState<number | ''>('')
  const [weightKg, setWeightKg] = useState<number | ''>('')
  const [activityLevel, setActivityLevel] = useState<string>('')
  const [dietType, setDietType] = useState<string>('')

  // Bản đồ giá trị -> hiển thị tiếng Việt cho các select
  const activityMap: Record<string, string> = {
    sedentary: 'Ít vận động',
    light: 'Vận động nhẹ',
    moderate: 'Vận động vừa',
    active: 'Vận động nhiều',
    very_active: 'Vận động rất nhiều',
    'Ít vận động': 'Ít vận động',
    'Vận động nhẹ': 'Vận động nhẹ',
    'Vận động vừa': 'Vận động vừa',
    'Vận động nhiều': 'Vận động nhiều',
    'Vận động rất nhiều': 'Vận động rất nhiều'
  }
  const dietMap: Record<string, string> = {
    standard: 'Ăn bình thường',
    normal: 'Ăn bình thường',
    vegetarian: 'Ăn chay',
    vegan: 'Thuần chay',
    keto: 'Keto',
    low_carb: 'Ít tinh bột',
    'Low-carb': 'Ít tinh bột',
    'Ăn bình thường': 'Ăn bình thường',
    'Ăn chay': 'Ăn chay',
    'Thuần chay': 'Thuần chay',
    'Keto': 'Keto',
    'Ít tinh bột': 'Ít tinh bột'
  }

  const workoutDayMap: Record<string, string> = {
    monday: 'Thứ 2',
    tuesday: 'Thứ 3',
    wednesday: 'Thứ 4',
    thursday: 'Thứ 5',
    friday: 'Thứ 6',
    saturday: 'Thứ 7',
    sunday: 'Chủ nhật',
    '0': 'Chủ nhật',
    '1': 'Thứ 2',
    '2': 'Thứ 3',
    '3': 'Thứ 4',
    '4': 'Thứ 5',
    '5': 'Thứ 6',
    '6': 'Thứ 7',
    '7': 'Chủ nhật'
  }

  const workoutTimeMap: Record<string, string> = {
    morning: 'Buổi sáng',
    afternoon: 'Buổi chiều',
    evening: 'Buổi tối',
    night: 'Ban đêm',
    anytime: 'Bất kỳ lúc nào',
    dawn: 'Sáng sớm',
    midday: 'Buổi trưa'
  }

  const eatingHabitMap: Record<string, string> = {
    cook_at_home: 'Nấu ăn tại nhà',
    eat_out: 'Ăn ngoài',
    balanced: 'Ăn cân bằng',
    meal_prep: 'Chuẩn bị bữa sẵn',
    snack_a_lot: 'Ăn vặt nhiều',
    skip_breakfast: 'Thường bỏ bữa sáng',
    high_protein: 'Ưu tiên giàu đạm',
    low_carb: 'Ít tinh bột'
  }

  const goalMap: Record<string, string> = {
    weight_loss: 'Giảm cân',
    muscle_gain: 'Tăng cơ',
    keep_fit: 'Giữ dáng',
    healthy_lifestyle: 'Sống khỏe',
    stress_relief: 'Giảm stress',
    improve_sleep: 'Cải thiện giấc ngủ',
    flexibility: 'Tăng độ dẻo dai'
  }

  const foodAllergyMap: Record<string, string> = {
    peanuts: 'Đậu phộng',
    gluten: 'Gluten',
    dairy: 'Sữa',
    seafood: 'Hải sản',
    soy: 'Đậu nành',
    egg: 'Trứng',
    none: 'Không có'
  }

  const normalizeGenderValue = (value?: string | null): 'male' | 'female' | 'other' => {
    if (!value) return 'other'
    const normalized = String(value).trim().toLowerCase()
    if (['male', 'nam', '♂️ nam', 'anh'].includes(normalized)) return 'male'
    if (['female', 'nữ', '♀️ nữ', 'chi'].includes(normalized)) return 'female'
    return 'other'
  }

  const toTitleCase = (value: string) => {
    if (!value) return ''
    return value
      .split(/[_\s]+/)
      .filter(Boolean)
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ')
  }

  const translateValue = (map: Record<string, string>, value?: string | number | null) => {
    if (value === null || value === undefined) return ''
    const raw = String(value).trim()
    if (!raw) return ''
    const lower = raw.toLowerCase()
    return map[raw] || map[lower] || toTitleCase(raw)
  }

  const toGenderLabel = (value?: string | null) => {
    if (!value) return ''
    const normalized = normalizeGenderValue(value)
    if (normalized === 'male') return 'Nam'
    if (normalized === 'female') return 'Nữ'
    return 'Khác'
  }

  const translateList = (map: Record<string, string>, value?: any) => {
    if (!value && value !== 0) return '-'
    const list = Array.isArray(value)
      ? value
      : typeof value === 'string'
        ? value.split(/[,;]/)
        : [value]
    const translated = list
      .map(item => translateValue(map, item))
      .filter(label => Boolean(label))
    return translated.length ? translated.join(', ') : '-'
  }

  const formatPreferredWorkoutDays = (value?: any): { text: string; isNumber: boolean } => {
    if (value === null || value === undefined || value === '') {
      return { text: '-', isNumber: false }
    }
    if (typeof value === 'number' && Number.isFinite(value)) {
      return { text: String(value), isNumber: true }
    }
    if (typeof value === 'string') {
      const trimmed = value.trim()
      if (trimmed) {
        const numeric = Number(trimmed)
        if (!Number.isNaN(numeric) && /^-?\d+(\.\d+)?$/.test(trimmed)) {
          return { text: String(numeric), isNumber: true }
        }
      }
    }
    return { text: translateList(workoutDayMap, value), isNumber: false }
  }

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
      
      setStreak(data?.streak || 0)
      setTotalMinutes(data?.totalMinutes || 0)
      setPhone(data?.phone || '')
      setGender(normalizeGenderValue(data?.gender))
      setAge(data?.age || 25)
      
      // Load avatar and cover URLs (only if not currently uploading and URL is different)
      if (data?.avatarUrl && !isUploadingAvatar.current && data.avatarUrl !== avatarUrl) {
        setAvatarUrl(data.avatarUrl)
      }
      if (data?.coverUrl && !isUploadingCover.current && data.coverUrl !== coverUrl) {
        setCoverUrl(data.coverUrl)
      }
    } else if (!loading && !data) {
      // Reset stats khi không có data (user chưa đăng nhập hoặc đã logout)
      setXp(0)
      setStreak(0)
      setTotalMinutes(0)
    }
  }, [data, loading])

  // Load XP từ collection XP_user với real-time listener
  useEffect(() => {
    if (!username) {
      setXp(0)
      return
    }

    // Document ID trong XP_user là XP_{username}
    const xpDocId = `XP_${username}`
    const xpRef = doc(db, 'XP_user', xpDocId)
    
    // Real-time listener cho XP
    const unsubscribe = onSnapshot(
      xpRef,
      (snapshot) => {
        if (snapshot.exists()) {
          const xpData = snapshot.data()
          const xpValue = typeof xpData?.xp === 'number' ? xpData.xp : 0
          setXp(xpValue)
          console.log('🔥 XP updated real-time from XP_user:', xpValue)
        } else {
          // Document chưa tồn tại, khởi tạo với 0 XP
          setXp(0)
          // Tự động tạo document với 0 XP nếu chưa có
          setDoc(xpRef, {
            xp: 0,
            userId: auth.currentUser?.uid || '',
            username: username,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
          }, { merge: true }).catch(err => {
            console.warn('Failed to create XP_user document:', err)
          })
        }
      },
      (error) => {
        console.error('Error listening to XP_user:', error)
        setXp(0)
      }
    )

    return () => unsubscribe()
  }, [username, db, auth])

  // Load và tính toán streak và totalMinutes từ activity_logs
  useEffect(() => {
    if (!auth.currentUser?.uid) {
      setStreak(0)
      setTotalMinutes(0)
      return
    }

    const loadStats = async () => {
      try {
        if (!auth.currentUser?.uid) return
        const uid = auth.currentUser.uid
        
        // Query activity_logs cho user này
        const activityLogsRef = collection(db, 'activity_logs')
        const q = query(activityLogsRef, where('userId', '==', uid))
        const snapshot = await getDocs(q)
        
        const logs: any[] = []
        snapshot.forEach((doc) => {
          const data = doc.data()
          logs.push({
            date: data.date?.toDate?.() || data.createdAt?.toDate?.() || new Date(),
            duration: typeof data.duration === 'number' ? data.duration : 0
          })
        })

        // Tính totalMinutes
        const total = logs.reduce((sum, log) => sum + (log.duration || 0), 0)
        setTotalMinutes(Math.round(total))

        // Tính streak: số ngày liên tiếp có activity
        if (logs.length === 0) {
          setStreak(0)
          return
        }

        // Lấy các ngày unique và sắp xếp
        const activityDates = new Set<string>()
        logs.forEach(log => {
          const dateStr = log.date.toISOString().split('T')[0] // YYYY-MM-DD
          activityDates.add(dateStr)
        })

        const sortedDates = Array.from(activityDates).sort().reverse() // Mới nhất trước
        
        // Tính streak: số ngày liên tiếp có activity (từ ngày gần nhất)
        let currentStreak = 0
        if (sortedDates.length === 0) {
          setStreak(0)
          return
        }

        // Bắt đầu từ ngày gần nhất
        let expectedDate = new Date(sortedDates[0])
        expectedDate.setHours(0, 0, 0, 0)
        
        for (const dateStr of sortedDates) {
          const activityDate = new Date(dateStr)
          activityDate.setHours(0, 0, 0, 0)
          
          // Kiểm tra xem ngày này có phải là ngày expected không
          const timeDiff = expectedDate.getTime() - activityDate.getTime()
          const daysDiff = Math.floor(timeDiff / (1000 * 60 * 60 * 24))
          
          if (daysDiff === 0) {
            // Đúng ngày expected, tăng streak
            currentStreak++
            // Expected date tiếp theo là ngày trước đó
            expectedDate.setDate(expectedDate.getDate() - 1)
          } else {
            // Không liên tiếp nữa, dừng lại
            break
          }
        }

        setStreak(currentStreak)
        console.log('📊 Stats updated - Streak:', currentStreak, 'Total Minutes:', total)
      } catch (error) {
        console.error('Error loading stats from activity_logs:', error)
        setStreak(0)
        setTotalMinutes(0)
      }
    }

    loadStats()

    // Real-time listener cho activity_logs
    const activityLogsRef = collection(db, 'activity_logs')
    const q = query(activityLogsRef, where('userId', '==', auth.currentUser.uid))
    
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const logs: any[] = []
        snapshot.forEach((doc) => {
          const data = doc.data()
          logs.push({
            date: data.date?.toDate?.() || data.createdAt?.toDate?.() || new Date(),
            duration: typeof data.duration === 'number' ? data.duration : 0
          })
        })

        // Tính totalMinutes
        const total = logs.reduce((sum, log) => sum + (log.duration || 0), 0)
        setTotalMinutes(Math.round(total))

        // Tính streak
        if (logs.length === 0) {
          setStreak(0)
          return
        }

        const activityDates = new Set<string>()
        logs.forEach(log => {
          const dateStr = log.date.toISOString().split('T')[0]
          activityDates.add(dateStr)
        })

        const sortedDates = Array.from(activityDates).sort().reverse()
        let currentStreak = 0
        if (sortedDates.length === 0) {
          setStreak(0)
          return
        }

        // Bắt đầu từ ngày gần nhất
        let expectedDate = new Date(sortedDates[0])
        expectedDate.setHours(0, 0, 0, 0)
        
        for (const dateStr of sortedDates) {
          const activityDate = new Date(dateStr)
          activityDate.setHours(0, 0, 0, 0)
          
          const timeDiff = expectedDate.getTime() - activityDate.getTime()
          const daysDiff = Math.floor(timeDiff / (1000 * 60 * 60 * 24))
          
          if (daysDiff === 0) {
            currentStreak++
            expectedDate.setDate(expectedDate.getDate() - 1)
          } else {
            break
          }
        }

        setStreak(currentStreak)
        console.log('🔥 Stats updated real-time - Streak:', currentStreak, 'Total Minutes:', total)
      },
      (error) => {
        console.error('Error listening to activity_logs:', error)
      }
    )

    return () => unsubscribe()
  }, [auth, db])

  // Load survey_data/{uid}
  useEffect(() => {
    let isMounted = true
    const loadSurvey = async () => {
      try {
        const uid = auth.currentUser?.uid
        const surveyDocId = username ? `su_${username}` : uid
        if (!surveyDocId) { return }

        const docIdsToTry = Array.from(new Set([surveyDocId, uid].filter(Boolean) as string[]))
        let foundSnap: any = null
        const permissionErrors: string[] = []

        for (const docId of docIdsToTry) {
          try {
            const ref = doc(db, 'survey_data', docId)
            const snap = await getDoc(ref)
            if (snap.exists()) {
              foundSnap = snap
              // 🔒 Không cố gắng copy sang doc su_username nữa để tránh lỗi permission
              // Firestore rule chỉ cho phép user ghi vào survey_data/{uid}
              // Nên nếu tìm thấy doc bằng uid thì dùng luôn dữ liệu đó
              break
            }
          } catch (err: any) {
            const code = err?.code || err?.message || ''
            permissionErrors.push(String(code))
            if (code !== 'permission-denied') {
              console.warn(`Failed to read survey_data/${docId}:`, err)
            }
            continue
          }
        }

        if (!isMounted) return
        if (foundSnap?.exists()) {
          const d = foundSnap.data() as any
          setSurvey(d)
          if (typeof d.age === 'number') setAge(d.age)
          if (typeof d.height_cm === 'number') setHeightCm(d.height_cm)
          if (typeof d.weight_kg === 'number') setWeightKg(d.weight_kg)
          if (typeof d.gender === 'string') setGender(normalizeGenderValue(d.gender))
          if (typeof d.activity_level === 'string') {
            const normalizedActivity = activityMap[d.activity_level] || d.activity_level
            setActivityLevel(normalizedActivity)
          }
          if (typeof d.diet_type === 'string') {
            const normalizedDiet = dietMap[d.diet_type] || d.diet_type
            setDietType(normalizedDiet)
          }
        } else {
          setSurvey(null)
          setHeightCm('')
          setWeightKg('')
          setActivityLevel('')
          setDietType('')
        }
      } catch (e: any) {
        console.warn('Failed to load survey_data:', e)
        setSurvey(null)
      }
    }
    loadSurvey()
    return () => { isMounted = false }
  }, [db, auth, username])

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
      // Luôn dùng format su_username hoặc su_uid
      const surveyDocId = username ? `su_${username}` : (uid ? `su_${uid}` : null)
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
      if (surveyDocId) {
        const surveyRef = doc(db, 'survey_data', surveyDocId)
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
      isUploadingAvatar.current = true
      
      // Show preview immediately
      const reader = new FileReader()
      reader.onloadend = () => {
        setAvatarUrl(reader.result as string)
      }
      reader.readAsDataURL(file)

      // Upload to Cloudinary
      const uploadedUrl = await uploadAvatar(file, auth.currentUser.uid)
      setAvatarUrl(uploadedUrl)
      
      // Update user data and wait for it to be saved
      await save({ avatarUrl: uploadedUrl })
      
      // Verify the save by checking Firestore
      const currentUsername = username || auth.currentUser?.uid
      const isAdmin = data?.role === 'admin'
      const collectionName = isAdmin ? 'admin' : 'users'
      const ref = doc(db, collectionName, currentUsername || auth.currentUser.uid)
      const savedDoc = await getDoc(ref)
      
      if (savedDoc.exists() && savedDoc.data().avatarUrl === uploadedUrl) {
        console.log('✅ Avatar URL verified in Firestore')
      } else {
        console.warn('⚠️ Avatar URL may not be saved correctly')
      }
      
      // Wait a bit for Firestore to sync, then allow useEffect to update
      setTimeout(() => {
        isUploadingAvatar.current = false
      }, 1500)
      
      alert('✅ Upload avatar thành công!')
    } catch (error) {
      isUploadingAvatar.current = false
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
      isUploadingCover.current = true
      
      // Show preview immediately
      const reader = new FileReader()
      reader.onloadend = () => {
        setCoverUrl(reader.result as string)
      }
      reader.readAsDataURL(file)

      // Upload to Cloudinary
      const uploadedUrl = await uploadCover(file, auth.currentUser.uid)
      setCoverUrl(uploadedUrl)
      
      // Update user data and wait for it to be saved
      await save({ coverUrl: uploadedUrl })
      
      // Verify the save by checking Firestore
      const currentUsername = username || auth.currentUser?.uid
      const isAdmin = data?.role === 'admin'
      const collectionName = isAdmin ? 'admin' : 'users'
      const ref = doc(db, collectionName, currentUsername || auth.currentUser.uid)
      const savedDoc = await getDoc(ref)
      
      if (savedDoc.exists() && savedDoc.data().coverUrl === uploadedUrl) {
        console.log('✅ Cover URL verified in Firestore')
      } else {
        console.warn('⚠️ Cover URL may not be saved correctly')
      }
      
      // Wait a bit for Firestore to sync, then allow useEffect to update
      setTimeout(() => {
        isUploadingCover.current = false
      }, 1500)
      
      alert('✅ Upload cover thành công!')
    } catch (error) {
      isUploadingCover.current = false
      console.error('Error uploading cover:', error)
      alert('❌ Lỗi khi upload cover: ' + (error instanceof Error ? error.message : 'Unknown error'))
    }
  }

  const formattedEatingHabits = translateList(eatingHabitMap, survey?.eating_habits)
  const formattedFoodAllergies = translateList(foodAllergyMap, survey?.food_allergies)
  const formattedGoals = translateList(goalMap, survey?.goals)
  const preferredWorkoutDaysMeta = formatPreferredWorkoutDays(
    survey?.preferred_workout_days ??
    survey?.preferredWorkoutDays ??
    data?.preferred_workout_days ??
    data?.preferredWorkoutDays
  )
  const preferredTimeLabel = translateValue(
    workoutTimeMap,
    survey?.preferred_time ?? survey?.preferredTime ?? survey?.preferredWorkoutTime ?? null
  )

  const info = {
    fullName: fullName,
    age: survey?.age ?? age,
    gender: survey?.gender ? toGenderLabel(survey?.gender) : toGenderLabel(gender) || '-',
    height_cm: survey?.height_cm ?? '-',
    weight_kg: survey?.weight_kg ?? '-',
    activity_level: survey?.activity_level ? (activityMap[survey?.activity_level] || survey?.activity_level) : (activityLevel || '-'),
    diet_type: survey?.diet_type ? (dietMap[survey?.diet_type] || survey?.diet_type) : (dietType || '-'),
    eating_habits: formattedEatingHabits,
    food_allergies: formattedFoodAllergies,
    goals: formattedGoals,
    preferred_workout_days: preferredWorkoutDaysMeta.text,
    preferred_time: preferredTimeLabel || '-',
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
              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)', mb: 1, display: 'block' }}>Số ngày tập mỗi tuần</Typography>
              <Typography variant="body1" fontWeight={600}>
                {info.preferred_workout_days === '-' 
                  ? '-' 
                  : preferredWorkoutDaysMeta.isNumber 
                    ? `${info.preferred_workout_days} ngày/tuần` 
                    : info.preferred_workout_days}
              </Typography>
            </Paper>
            <Paper sx={{ p: 2, borderRadius: 1, bgcolor: 'rgba(255,255,255,0.04)' }}>
              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)', mb: 1, display: 'block' }}>Thời gian ưa thích</Typography>
              <Typography variant="body1" fontWeight={600}>{info.preferred_time}</Typography>
            </Paper>
          </Box>
          {/* Email, SĐT giữ nguyên, nếu muốn ẩn thì comment lại */}
          <Paper sx={{ p: 2, borderRadius: 1, bgcolor: 'rgba(255,255,255,0.03)' }}>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)', mb: 1, display: 'block' }}>Email</Typography>
            {editMode ? (
              <TextField
                fullWidth
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                variant="standard"
                sx={{ '& input': { color: '#fff', fontSize: '1rem', fontWeight: 600 } }}
              />
            ) : (
              <Typography variant="body1" fontWeight={600} sx={{ color: 'rgba(255,255,255,0.8)' }}>{info.email || '-'}</Typography>
            )}
          </Paper>
          <Paper sx={{ p: 2, borderRadius: 1, bgcolor: 'rgba(255,255,255,0.03)' }}>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)', mb: 1, display: 'block' }}>Số điện thoại</Typography>
            {editMode ? (
              <TextField
                fullWidth
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                variant="standard"
                sx={{ '& input': { color: '#fff', fontSize: '1rem', fontWeight: 600 } }}
              />
            ) : (
              <Typography variant="body1" fontWeight={600} sx={{ color: 'rgba(255,255,255,0.8)' }}>{info.phone || '-'}</Typography>
            )}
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
