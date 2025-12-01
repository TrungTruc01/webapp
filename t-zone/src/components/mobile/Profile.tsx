import { Avatar, Box, Button, Chip, Container, IconButton, Paper, Stack, Typography, Collapse, Tooltip, Dialog, DialogTitle, DialogContent, DialogActions, TextField, FormControl, InputLabel, Select, MenuItem } from '@mui/material'
import { alpha } from '@mui/material/styles'
import { LocalizationProvider, MobileDatePicker } from '@mui/x-date-pickers'
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns'
import { vi as viLocale } from 'date-fns/locale'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents'
import SettingsIcon from '@mui/icons-material/Settings'
import AddIcon from '@mui/icons-material/Add'
import EditIcon from '@mui/icons-material/Edit'
import DeleteIcon from '@mui/icons-material/Delete'
import { PieChart, Pie, Cell } from 'recharts'
import { useNavigate } from 'react-router-dom'
import { useState, useEffect, useRef } from 'react'
import { useUserProfile, useAuth } from '../../hooks/useFirebase'
import { useUserData } from '../../services/userData'
import { collection, query, where, getDocs, addDoc, updateDoc, deleteDoc, doc, onSnapshot, setDoc, serverTimestamp } from 'firebase/firestore'
import { db } from '../../lib/firebase'
import { calculateTotalSessions, countCompletedSessions, Plan } from '../../services/planProgressService'
import { personalGoalsService, PersonalGoal } from '../../services/personalGoalsService'
import { format } from 'date-fns'

// Hệ thống cấp độ XP (giống PersonalInfo)
const LEVELS = [
  { name: 'Đồng', color: '#CD7F32', minXP: 0 },
  { name: 'Bạc', color: '#C0C0C0', minXP: 1000 },
  { name: 'Vàng', color: '#FFD700', minXP: 3000 },
  { name: 'Bạch kim', color: '#E8E8E8', minXP: 5000 },
  { name: 'Kim cương', color: '#B9F2FF', minXP: 7000 },
]

export function Profile() {
  const navigate = useNavigate()
  
  const [achvOpen, setAchvOpen] = useState<boolean>(false)
  const [plansOpen, setPlansOpen] = useState<boolean>(true)
  const { user } = useAuth()
  const { profile, loading } = useUserProfile()
  const { data: userData, username } = useUserData()
  
  const displayName =
    userData?.fullName ||
    userData?.name ||
    profile?.fullName ||
    (profile as any)?.name ||
    profile?.username ||
    user?.displayName ||
    (user?.email ? user.email.split('@')[0] : '') ||
    'Người dùng T-Zone'

  const displayInitial = (displayName || 'T').toString().trim().charAt(0).toUpperCase()
  
  // Profile data from API
  const [profileData, setProfileData] = useState<any>(null)
  
  // XP và Level state
  const [_xp, setXp] = useState(0) // XP state for future use
  const [currentLevel, setCurrentLevel] = useState(LEVELS[0])

  // Plans state
  const [plans, setPlans] = useState<any[]>([])
  const [showPlanModal, setShowPlanModal] = useState(false)
  const [editingPlan, setEditingPlan] = useState<any>(null)
  const [planFormData, setPlanFormData] = useState({
    title: '',
    category: 'running',
    targetValue: 30,
    targetUnit: 'minutes',
    frequency: 'daily',
    daysPerWeek: 7,
    startDate: new Date().toISOString().split('T')[0],
    endDate: '',
    notes: ''
  })

  const parseDateValue = (value: string) => {
    if (!value) return null
    const normalized = `${value}T00:00:00`
    const date = new Date(normalized)
    return isNaN(date.getTime()) ? null : date
  }

  // Activity logs state
  const [activities, setActivities] = useState<any[]>([])
  const [activitiesOpen, setActivitiesOpen] = useState<boolean>(false)

  // Personal Goals state
  const [personalGoals, setPersonalGoals] = useState<PersonalGoal[]>([])
  const [weeklyCompletion, setWeeklyCompletion] = useState<number>(0)
  const [showGoalModal, setShowGoalModal] = useState(false)
  const [editingGoal, setEditingGoal] = useState<PersonalGoal | null>(null)
  const [goalFormData, setGoalFormData] = useState({
    type: 'weight_loss' as PersonalGoal['type'],
    title: '',
    targetValue: 0,
    targetUnit: 'kg',
    period: 'week' as 'week' | 'month' | 'custom',
    startDate: new Date().toISOString().split('T')[0],
    endDate: ''
  })

  // Completion banner state
  const [completionMessage, setCompletionMessage] = useState<string | null>(null)
  const [showCompletionBanner, setShowCompletionBanner] = useState(false)
  const completedPlanIdsRef = useRef<Set<string>>(new Set())
  const completedGoalIdsRef = useRef<Set<string>>(new Set())

  const levelColor = currentLevel?.color || '#10b981'
  const avatarBorderColor = alpha(levelColor, 0.5)
  const avatarShadowColor = alpha(levelColor, 0.55)
  const avatarBackground = userData?.avatarUrl
    ? 'transparent'
    : `linear-gradient(135deg, ${alpha(levelColor, 0.45)}, ${alpha(levelColor, 0.75)})`

  // Scroll to top when component mounts
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  // Load XP từ collection XP_user với real-time listener
  useEffect(() => {
    if (!username) {
      setXp(0)
      setCurrentLevel(LEVELS[0])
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
          
          // Tính toán level từ XP
          const sorted = [...LEVELS].reverse()
          const level = sorted.find(l => xpValue >= l.minXP) || LEVELS[0]
          setCurrentLevel(level)
        } else {
          // Document chưa tồn tại, khởi tạo với 0 XP
          setXp(0)
          setCurrentLevel(LEVELS[0])
          // Tự động tạo document với 0 XP nếu chưa có
          setDoc(xpRef, {
            xp: 0,
            userId: user?.uid || '',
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
        setCurrentLevel(LEVELS[0])
      }
    )

    return () => unsubscribe()
  }, [username, db, user])

  // Fetch profile data from API
  useEffect(() => {
    async function fetchProfileData() {
      try {
        const username = localStorage.getItem('currentUser') || 'test_user_data'
        const defaults = {
          weeklyPercent: 0,
          rank: 'Chưa xếp hạng',
          lastActivity: 'Chưa có hoạt động',
          badges: [
            { id: 'b1', label: '7 ngày liên tiếp', achieved: false, current: 0, goal: 7 },
            { id: 'b2', label: '30 ngày liên tiếp', achieved: false, current: 0, goal: 30 },
            { id: 'b3', label: '100 Km', achieved: false, current: 0, goal: 100 },
            { id: 'b4', label: '3000 kcal', achieved: false, current: 0, goal: 3000 },
            { id: 'b5', label: '50 buổi', achieved: false, current: 0, goal: 50 },
            { id: 'b6', label: '10 thử thách', achieved: false, current: 0, goal: 10 },
          ],
          badgesCount: '0/6'
        }

        // Skip backend call for placeholder username
        const API_BASE = (import.meta as any)?.env?.VITE_API_BASE || (window.location.hostname === 'localhost' ? 'http://localhost:5175' : '')
        if (!username || username === 'test_user_data' || !API_BASE) {
          setProfileData(defaults)
          return
        }

        const response = await fetch(`${API_BASE}/api/profile/${username}`)
        if (!response.ok) {
          if (response.status === 404) {
            setProfileData(defaults)
            return
          }
          throw new Error('Failed to fetch profile data')
        }
        const data = await response.json()
        setProfileData(data)
      } catch (error) {
        // Set defaults silently on any error
        setProfileData({
          weeklyPercent: 0,
          rank: 'Chưa xếp hạng',
          lastActivity: 'Chưa có hoạt động',
          badges: [
            { id: 'b1', label: '7 ngày liên tiếp', achieved: false, current: 0, goal: 7 },
            { id: 'b2', label: '30 ngày liên tiếp', achieved: false, current: 0, goal: 30 },
            { id: 'b3', label: '100 Km', achieved: false, current: 0, goal: 100 },
            { id: 'b4', label: '3000 kcal', achieved: false, current: 0, goal: 3000 },
            { id: 'b5', label: '50 buổi', achieved: false, current: 0, goal: 50 },
            { id: 'b6', label: '10 thử thách', achieved: false, current: 0, goal: 10 },
          ],
          badgesCount: '0/6'
        })
      }
    }
    
    fetchProfileData()
  }, [])

  // Fetch user plans và tính toán số buổi
  useEffect(() => {
    async function fetchPlans() {
      if (!user?.uid) return
      try {
        const plansQuery = query(
          collection(db, 'user_plans'),
          where('userId', '==', user?.uid)
        )
        const snapshot = await getDocs(plansQuery)
        const plansData = await Promise.all(
          snapshot.docs.map(async (docSnapshot) => {
            const planData = { id: docSnapshot.id, ...docSnapshot.data() } as Plan
            
            // Tính totalSessions nếu chưa có hoặc cần cập nhật
            const totalSessions = calculateTotalSessions(planData)
            
            // Tính completedSessions
            const startDate = typeof planData.startDate === 'string' 
              ? new Date(planData.startDate) 
              : planData.startDate
            const endDate = planData.endDate 
              ? (typeof planData.endDate === 'string' ? new Date(planData.endDate) : planData.endDate)
              : undefined
            
            const completedSessions = await countCompletedSessions(
              planData.userId,
              planData.category,
              startDate,
              endDate
            )
            
            // Tính progress
            const progress = totalSessions > 0 
              ? Math.round((completedSessions / totalSessions) * 100)
              : 0
            
            // Cập nhật vào Firestore nếu có thay đổi
            if (planData.totalSessions !== totalSessions || 
                planData.completedSessions !== completedSessions ||
                planData.currentProgress !== progress) {
              try {
                await updateDoc(doc(db, 'user_plans', docSnapshot.id), {
                  totalSessions,
                  completedSessions,
                  currentProgress: progress,
                  updatedAt: new Date()
                })
              } catch (updateError) {
                console.error('Error updating plan progress:', updateError)
              }
            }
            
            return {
              ...planData,
              totalSessions,
              completedSessions,
              currentProgress: progress
            }
          })
        )
        setPlans(plansData)
      } catch (error) {
        console.error('Error fetching plans:', error)
      }
    }
    fetchPlans()
    
    // Set up real-time listener để cập nhật khi có thay đổi
    if (user?.uid) {
      const unsubscribe = onSnapshot(
        query(collection(db, 'user_plans'), where('userId', '==', user.uid)),
        async (snapshot) => {
          const plansData = await Promise.all(
            snapshot.docs.map(async (docSnapshot) => {
              const planData = { id: docSnapshot.id, ...docSnapshot.data() } as Plan
              
              const totalSessions = calculateTotalSessions(planData)
              const startDate = typeof planData.startDate === 'string' 
                ? new Date(planData.startDate) 
                : planData.startDate
              const endDate = planData.endDate 
                ? (typeof planData.endDate === 'string' ? new Date(planData.endDate) : planData.endDate)
                : undefined
              
              const completedSessions = await countCompletedSessions(
                planData.userId,
                planData.category,
                startDate,
                endDate
              )
              
              const progress = totalSessions > 0 
                ? Math.round((completedSessions / totalSessions) * 100)
                : 0
              
              return {
                ...planData,
                totalSessions,
                completedSessions,
                currentProgress: progress
              }
            })
          )
          setPlans(plansData)
        }
      )
      
      return () => unsubscribe()
    }
  }, [user?.uid])

  // Fetch activity logs
  useEffect(() => {
    async function fetchActivities() {
      if (!user?.uid) return
      try {
        const activitiesQuery = query(
          collection(db, 'activity_logs'),
          where('userId', '==', user?.uid)
        )
        const snapshot = await getDocs(activitiesQuery)
        const activitiesData = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
          date: doc.data().date?.toDate() || new Date()
        }))
        // Sort by date desc
        activitiesData.sort((a, b) => b.date.getTime() - a.date.getTime())
        setActivities(activitiesData.slice(0, 10)) // Get latest 10
      } catch (error) {
        console.error('Error fetching activities:', error)
      }
    }
    fetchActivities()
  }, [user?.uid])

  // Achievements: fetch templates and user progress from Firestore
  useEffect(() => {
    if (!user?.uid) {
      // Load public templates for anonymous state
      const stop = onSnapshot(collection(db, 'achievements'), (snap) => {
        const templateBadges: any[] = []
        snap.forEach((d) => {
          const data: any = d.data()
          const key = mapLegacyIdToKey(d.id) || mapTitleToKey(data?.title)
          if (!key) return
          const goal = Number(data?.goal ?? inferGoalFromId(key))
          templateBadges.push({ id: key, label: getDefaultTitle(key), achieved: false, current: 0, goal })
        })
        if (templateBadges.length) {
          const achieved = templateBadges.filter(b => b.achieved).length
          setProfileData((prev: any) => ({ ...(prev || {}), badges: templateBadges, badgesCount: `${Math.min(6, achieved)}/6` }))
        }
      })
      return () => { try { stop() } catch {} }
    }

    // Logged in: load user progress then merge with templates
    const uid = user.uid
    let stopTemplates: undefined | (() => void)
    const stopUserDoc = onSnapshot(doc(db, 'user_achievements', uid), async (userSnap) => {
      const progressMap: Record<string, { current: number; goal: number; completed: boolean }> = {}
      const userData = userSnap.data() as any
      if (userData?.achievements) Object.assign(progressMap, userData.achievements)

      stopTemplates = onSnapshot(collection(db, 'achievements'), async (snap) => {
        const badgesList: any[] = []
        snap.forEach((d) => {
          const data: any = d.data()
          const key = mapLegacyIdToKey(d.id) || mapTitleToKey(data?.title)
          if (!key) return
          const p = progressMap[key] || { current: 0, goal: Number(data?.goal ?? inferGoalFromId(key)), completed: false }
          badgesList.push({ id: key, label: data?.title || getDefaultTitle(key), achieved: !!p.completed, current: Number(p.current || 0), goal: Number(p.goal || inferGoalFromId(key)) })
        })
        if (badgesList.length) {
          const achieved = badgesList.filter(b => b.achieved).length
          setProfileData((prev: any) => ({ ...(prev || {}), badges: badgesList, badgesCount: `${Math.min(6, achieved)}/6` }))
        }
      })
    })

    return () => { try { stopUserDoc() } catch {} ; try { stopTemplates && stopTemplates() } catch {} }
  }, [user?.uid])

  // Fetch personal goals và tính toán tiến độ
  useEffect(() => {
    async function fetchGoals() {
      if (!user?.uid) return
      try {
        const goals = await personalGoalsService.getGoals(user.uid)
        
        // Tính toán tiến độ cho từng goal
        const goalsWithProgress = await Promise.all(
          goals.map(async (goal) => {
            const { currentValue, progress } = await personalGoalsService.calculateGoalProgress(goal, user.uid)
            return {
              ...goal,
              currentValue,
              progress
            }
          })
        )
        
        setPersonalGoals(goalsWithProgress)
        
        // Tính weekly completion
        const weeklyPercent = await personalGoalsService.calculateWeeklyCompletion(user.uid)
        setWeeklyCompletion(weeklyPercent)
        
        // Cập nhật profileData
        setProfileData((prev: any) => ({
          ...prev,
          weeklyPercent
        }))
      } catch (error) {
        console.error('Error fetching goals:', error)
      }
    }
    fetchGoals()
  }, [user?.uid])

  // Detect newly completed plans/goals to show celebration banner
  useEffect(() => {
    if (!user?.uid) return

    let newMessage: string | null = null

    // Plans: check for newly completed (progress >= 100)
    for (const plan of plans) {
      const id = String(plan.id)
      const progress = Number(plan.currentProgress || 0)
      if (progress >= 100 && !completedPlanIdsRef.current.has(id)) {
        completedPlanIdsRef.current.add(id)
        newMessage = `Tuyệt vời! Bạn vừa hoàn thành kế hoạch "${plan.title}". Hãy tự thưởng cho mình và đặt kế hoạch mới nhé!`
        break
      }
    }

    // Goals: if no new plan message, check newly completed goals
    if (!newMessage) {
      for (const goal of personalGoals) {
        const id = String(goal.id)
        const progress = Number(goal.progress || 0)
        if (progress >= 100 && !completedGoalIdsRef.current.has(id)) {
          completedGoalIdsRef.current.add(id)
          newMessage = `Xuất sắc! Mục tiêu "${goal.title}" đã được hoàn thành. Đừng quên duy trì thói quen tốt này nhé!`
          break
        }
      }
    }

    if (newMessage) {
      setCompletionMessage(newMessage)
      setShowCompletionBanner(true)
    }
  }, [plans, personalGoals, user?.uid])

  // Auto-hide banner after a few seconds
  useEffect(() => {
    if (!showCompletionBanner) return
    // Giữ thông báo lâu hơn để người dùng có thời gian đọc (12 giây)
    const t = setTimeout(() => setShowCompletionBanner(false), 12000)
    return () => clearTimeout(t)
  }, [showCompletionBanner])

  function inferGoalFromId(id: string): number {
    switch ((id || '').toLowerCase()) {
      case '7days': return 7
      case '30days': return 30
      case '50sessions': return 50
      case '3000kcal': return 3000
      case '5000kcal': return 5000
      case '100km': return 100
      case '200km': return 200
      case '10challenges': return 10
      case '5community': return 5
      default: return 0
    }
  }

  function mapLegacyIdToKey(id: string): string | null {
    switch ((id || '').toLowerCase()) {
      case 'ach-001': return '7days'
      case 'ach-002': return '30days'
      case 'ach-003': return '50sessions'
      case 'ach-004': return '3000kcal'
      case 'ach-005': return '5000kcal'
      case 'ach-006': return '100km'
      case 'ach-007': return '200km'
      case 'ach-008': return '10challenges'
      case 'ach-009': return '5community'
      default: return null
    }
  }

  function mapTitleToKey(title?: string): string | null {
    const t = (title || '').toLowerCase().trim()
    if (!t) return null
    if (t.includes('7 ngày') || t.includes('7 day')) return '7days'
    if (t.includes('30 ngày') || t.includes('30 day')) return '30days'
    if (t.includes('50 buổi') || t.includes('50 sessions') || t.includes('50 buoi')) return '50sessions'
    if (t.includes('3000') && (t.includes('kcal') || t.includes('calo'))) return '3000kcal'
    if (t.includes('5000') && (t.includes('kcal') || t.includes('calo'))) return '5000kcal'
    if (t.includes('100km') || t.includes('100 km')) return '100km'
    if (t.includes('200km') || t.includes('200 km')) return '200km'
    if (t.includes('10 thử thách') || t.includes('10 challenges')) return '10challenges'
    if (t.includes('5 hoạt động cộng đồng') || t.includes('5 community')) return '5community'
    return null
  }

  function getDefaultTitle(key: string): string {
    switch (key) {
      case '7days': return '7 ngày liên tiếp'
      case '30days': return '30 ngày liên tiếp'
      case '50sessions': return '50 buổi tập'
      case '3000kcal': return '3000 kcal đốt cháy'
      case '5000kcal': return '5000 kcal đốt cháy'
      case '100km': return '100 km chạy'
      case '200km': return '200 km chạy'
      case '10challenges': return 'Hoàn thành 10 thử thách'
      case '5community': return 'Tham gia 5 hoạt động cộng đồng'
      default: return key
    }
  }

  // Use profile data from API
  const badges = (profileData?.badges || []).filter((b: any) => b.achieved).slice(0, 6)
  const badgesCount = profileData?.badgesCount || '0/6'

  return (
    <Container maxWidth={false} sx={{ px: 0, py: 0, pb: 10 }}>
      {/* Completion Banner - floating AI-style notification (overlay, không đẩy layout) */}
      {completionMessage && (
        <Box
          sx={{
            position: 'fixed',
            top: 12,
            left: 0,
            right: 0,
            zIndex: 1300,
            px: 2,
            pt: 2,
            pointerEvents: 'none' // để không chặn scroll nội dung phía sau
          }}
        >
          <Collapse in={showCompletionBanner}>
            <Paper
              elevation={0}
              sx={{
                p: 2,
                borderRadius: '18px',
                background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.95), rgba(59, 130, 246, 0.9))',
                border: '1px solid rgba(255,255,255,0.25)',
                boxShadow: '0 14px 40px rgba(16, 185, 129, 0.45)',
                display: 'flex',
                alignItems: 'flex-start',
                gap: 1.5,
                position: 'relative',
                overflow: 'hidden',
                pointerEvents: 'auto' // vẫn cho phép bấm nút đóng
              }}
            >
              <Box
                sx={{
                  position: 'absolute',
                  inset: 0,
                  background:
                    'radial-gradient(circle at top left, rgba(255,255,255,0.24), transparent 55%)',
                  opacity: 0.7,
                  pointerEvents: 'none'
                }}
              />
              <Box
                sx={{
                  width: 40,
                  height: 40,
                  borderRadius: '999px',
                  background: 'linear-gradient(135deg, #22c55e, #10b981)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 0 18px rgba(34,197,94,0.8)',
                  flexShrink: 0,
                  position: 'relative'
                }}
              >
                <Typography sx={{ fontSize: 22 }}>🤖</Typography>
              </Box>
              <Box sx={{ flex: 1, position: 'relative' }}>
                <Typography
                  variant="subtitle2"
                  sx={{
                    fontWeight: 800,
                    fontSize: '15px',
                    color: '#F9FAFB',
                    mb: 0.4
                  }}
                >
                  Có lên bạn ơi!
                </Typography>
                <Typography
                  variant="body2"
                  sx={{
                    color: 'rgba(249,250,251,0.95)',
                    fontSize: '13px',
                    lineHeight: 1.5
                  }}
                >
                  {completionMessage}
                </Typography>
              </Box>
              <IconButton
                size="small"
                onClick={() => setShowCompletionBanner(false)}
                sx={{
                  position: 'absolute',
                  top: 6,
                  right: 6,
                  color: 'rgba(249,250,251,0.8)'
                }}
              >
                ✕
              </IconButton>
            </Paper>
          </Collapse>
        </Box>
      )}

      {/* Modern Header with Blurred Background */}
      <Box sx={{ position: 'relative', mb: 3, mx: -2 }}>
        {/* Blurred Background */}
        <Box sx={{
          height: 200,
          background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.3) 0%, rgba(20, 184, 166, 0.2) 50%, rgba(59, 130, 246, 0.2) 100%)',
          position: 'relative',
          overflow: 'hidden'
        }}>
          <Box sx={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'url("data:image/svg+xml,%3Csvg width=\'60\' height=\'60\' viewBox=\'0 0 60 60\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cg fill=\'none\' fill-rule=\'evenodd\'%3E%3Cg fill=\'%23ffffff\' fill-opacity=\'0.03\'%3E%3Cpath d=\'M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z\'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")',
            opacity: 0.5
          }} />
        </Box>
        
        {/* Settings Button */}
        <IconButton 
          onClick={() => navigate('/settings')}
          sx={{
            position: 'absolute',
            top: 12,
            right: 12,
            bgcolor: 'rgba(0,0,0,0.5)',
            backdropFilter: 'blur(12px)',
            border: '1px solid rgba(255,255,255,0.2)',
            '&:hover': {
              bgcolor: 'rgba(0,0,0,0.7)',
              boxShadow: '0 0 20px rgba(16, 185, 129, 0.5)'
            }
          }}
        >
            <SettingsIcon />
          </IconButton>

        {/* User Profile Card - Overlapping */}
        <Box sx={{
          position: 'absolute',
          bottom: -60,
          left: 16,
          right: 16
        }}>
          <Paper 
            elevation={0}
            onClick={()=>navigate('/personal')}
            sx={{
              p: 2.5,
              borderRadius: '24px',
              background: 'linear-gradient(135deg, rgba(255,255,255,0.15) 0%, rgba(255,255,255,0.08) 100%)',
              backdropFilter: 'blur(20px)',
              border: '1px solid rgba(255,255,255,0.2)',
              boxShadow: '0 12px 40px rgba(0,0,0,0.3)',
              cursor: 'pointer',
              transition: 'all 0.3s ease',
              '&:hover': {
                transform: 'translateY(-4px)',
                boxShadow: '0 16px 50px rgba(16, 185, 129, 0.3)'
              }
            }}
          >
            <Stack direction="row" alignItems="center" spacing={3}>
              {/* Large Avatar with Glow */}
              <Box sx={{ position: 'relative', flexShrink: 0 }}>
                <Avatar 
                  src={userData?.avatarUrl}
                  sx={{ 
                    width: 80, 
                    height: 80,
                    border: `4px solid ${avatarBorderColor}`,
                    boxShadow: `0 0 30px ${avatarShadowColor}, 0 8px 24px rgba(0,0,0,0.4)`,
                    fontSize: '32px',
                    fontWeight: 900,
                    background: avatarBackground
                  }}
                >
                  {userData?.avatarUrl ? null : displayInitial}
                </Avatar>
                <Box sx={{
                  position: 'absolute',
                  bottom: 2,
                  right: 2,
                  width: 20,
                  height: 20,
                  borderRadius: '50%',
                  bgcolor: '#10b981',
                  border: '3px solid rgba(10, 14, 20, 0.9)',
                  boxShadow: `0 0 12px ${avatarShadowColor}`
                }} />
              </Box>
              
              {/* User Info Section with Better Layout */}
              <Box sx={{ 
                flex: 1, 
                minWidth: 0,
                display: 'flex',
                flexDirection: 'column',
                gap: 1.5,
                py: 0.5
              }}>
                {/* Name */}
                <Typography variant="h6" sx={{ 
                  fontWeight: 900, 
                  fontSize: '20px', 
                  color: '#FFFFFF',
                  lineHeight: 1.2
                }}>
                  {loading ? 'Đang tải…' : displayName}
                </Typography>
                
                {/* Rank and Activity in a balanced row */}
                <Stack direction="row" alignItems="center" spacing={2} sx={{ flexWrap: 'wrap' }}>
                  {/* Rank Chip với màu thay đổi theo level từ XP */}
                  <Chip 
                    icon={<EmojiEventsIcon sx={{ fontSize: 16, color: currentLevel.color }} />} 
                    label={currentLevel.name} 
                    size="small"
                    sx={{
                      bgcolor: `${currentLevel.color}25`,
                      color: currentLevel.color,
                      fontWeight: 700,
                      fontSize: '12px',
                      border: `2px solid ${currentLevel.color}60`,
                      boxShadow: `0 4px 12px ${currentLevel.color}40`,
                      backdropFilter: 'blur(8px)'
                    }}
                  />
                  
                  {/* Activity Status without frame */}
                  <Box sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 0.5
                  }}>
                    <Box sx={{
                      width: 6,
                      height: 6,
                      borderRadius: '50%',
                      bgcolor: (() => {
                        // Kiểm tra xem có hoạt động nào trong ngày hôm nay không
                        const today = new Date()
                        today.setHours(0, 0, 0, 0)
                        const hasActivityToday = activities.some(activity => {
                          const activityDate = new Date(activity.date)
                          activityDate.setHours(0, 0, 0, 0)
                          return activityDate.getTime() === today.getTime()
                        })
                        return hasActivityToday ? '#10b981' : 'rgba(255,255,255,0.6)'
                      })()
                    }} />
                    <Typography variant="caption" sx={{ 
                      color: 'rgba(255,255,255,0.8)',
                      fontSize: '11px',
                      fontWeight: 500
                    }}>
                      {(() => {
                        // Kiểm tra xem có hoạt động nào trong ngày hôm nay không
                        const today = new Date()
                        today.setHours(0, 0, 0, 0)
                        const hasActivityToday = activities.some(activity => {
                          const activityDate = new Date(activity.date)
                          activityDate.setHours(0, 0, 0, 0)
                          return activityDate.getTime() === today.getTime()
                        })
                        return hasActivityToday ? 'Đang hoạt động' : 'Chưa hoạt động'
                      })()}
                    </Typography>
                  </Box>
                </Stack>
              </Box>
              
              {/* Chevron Icon without frame */}
              <Box sx={{ 
                flexShrink: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <ChevronRightIcon sx={{ 
                  color: 'rgba(255,255,255,0.7)',
                  fontSize: 20
                }} />
              </Box>
            </Stack>
          </Paper>
        </Box>
      </Box>

      {/* Spacer for overlapping card */}
      <Box sx={{ height: 70 }} />

      {/* Achievements - Modern Card with Better Frame */}
      <Paper 
        elevation={0}
        sx={{ 
          p: 3,
          borderRadius: '24px',
          mb: 2.5,
          background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.2) 0%, rgba(251, 146, 60, 0.15) 100%)',
          backdropFilter: 'blur(20px)',
          border: '2px solid rgba(16, 185, 129, 0.4)',
          boxShadow: '0 8px 32px rgba(16, 185, 129, 0.2), inset 0 1px 0 rgba(255,255,255,0.1)'
        }}
      >
        <Stack 
          direction="row" 
          alignItems="center" 
          justifyContent="space-between" 
          onClick={()=>setAchvOpen(!achvOpen)} 
          sx={{ 
            cursor: 'pointer', 
            mb: achvOpen ? 2 : 0,
            p: 1,
            borderRadius: '16px',
            transition: 'all 0.3s ease',
            '&:hover': {
              bgcolor: 'rgba(255,255,255,0.05)'
            }
          }}
        >
          <Stack direction="row" alignItems="center" spacing={2}>
            <Box sx={{
              width: 52,
              height: 52,
              borderRadius: '18px',
              background: 'linear-gradient(135deg, rgba(251, 146, 60, 0.4), rgba(249, 115, 22, 0.3))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '26px',
              border: '2px solid rgba(251, 146, 60, 0.6)',
              boxShadow: '0 6px 20px rgba(251, 146, 60, 0.4), inset 0 1px 0 rgba(255,255,255,0.2)'
            }}>
              🏆
            </Box>
            <Box>
              <Typography variant="subtitle1" sx={{ 
                fontWeight: 800, 
                fontSize: '17px',
                color: '#FFFFFF',
                mb: 0.5
              }}>
                Thành tích
              </Typography>
              <Typography variant="caption" sx={{ 
                color: 'rgba(255,255,255,0.8)', 
                fontSize: '12px',
                fontWeight: 500
              }}>
                Huy hiệu của bạn
              </Typography>
            </Box>
          </Stack>
          <Chip 
            label={badgesCount} 
            size="small"
            sx={{
              bgcolor: 'rgba(251, 146, 60, 0.3)',
              color: '#fb923c',
              fontWeight: 800,
              fontSize: '13px',
              border: '2px solid rgba(251, 146, 60, 0.6)',
              boxShadow: '0 4px 12px rgba(251, 146, 60, 0.4)',
              backdropFilter: 'blur(8px)'
            }}
          />
        </Stack>
        <Collapse in={achvOpen} timeout={200} unmountOnExit>
          <Box sx={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(3, 1fr)', 
            gap: 2,
            mt: 2,
            p: 2,
            borderRadius: '20px',
            bgcolor: 'rgba(255,255,255,0.03)',
            border: '1px solid rgba(255,255,255,0.1)'
          }}>
            {badges.map((b: any) => {
              const percent = Math.min(100, Math.round((b.current / b.goal) * 100))
              const content = (
                <Box 
                  key={b.id} 
                  sx={{ 
                    p: 2,
                    borderRadius: '20px',
                    border: '2px solid',
                    borderColor: b.achieved ? 'rgba(16, 185, 129, 0.6)' : 'rgba(255,255,255,0.2)',
                    background: b.achieved 
                      ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.25), rgba(20, 184, 166, 0.15))'
                      : 'linear-gradient(135deg, rgba(255,255,255,0.08), rgba(255,255,255,0.03))',
                    backdropFilter: 'blur(12px)',
                    boxShadow: b.achieved 
                      ? '0 8px 24px rgba(16, 185, 129, 0.4), inset 0 1px 0 rgba(255,255,255,0.1)' 
                      : '0 4px 12px rgba(0,0,0,0.1), inset 0 1px 0 rgba(255,255,255,0.05)',
                    transition: 'all 0.3s ease',
                    '&:hover': {
                      transform: b.achieved ? 'scale(1.05) rotate(2deg)' : 'scale(1.02)',
                      boxShadow: b.achieved 
                        ? '0 12px 32px rgba(16, 185, 129, 0.6), inset 0 1px 0 rgba(255,255,255,0.2)' 
                        : '0 8px 20px rgba(0,0,0,0.2), inset 0 1px 0 rgba(255,255,255,0.1)'
                    }
                  }}
                >
                  <Stack spacing={0.75} alignItems="center">
                    <Box sx={{ 
                      fontSize: 28,
                      filter: b.achieved ? 'drop-shadow(0 0 8px rgba(16, 185, 129, 0.6))' : 'grayscale(1)',
                      opacity: b.achieved ? 1 : 0.4,
                      transition: 'all 0.3s ease'
                    }}>
                      🏅
                    </Box>
                    <Typography variant="caption" align="center" sx={{ 
                      minHeight: 32,
                      fontSize: '11px',
                      fontWeight: 600,
                      color: b.achieved ? 'white' : 'rgba(255,255,255,0.5)',
                      lineHeight: 1.2
                    }}>
                      {b.label}
                    </Typography>
                    <Box sx={{
                      width: '100%',
                      height: 6,
                      borderRadius: '12px',
                      bgcolor: 'rgba(255,255,255,0.1)',
                      overflow: 'hidden'
                    }}>
                      <Box sx={{
                        width: `${percent}%`,
                        height: '100%',
                        background: b.achieved 
                          ? 'linear-gradient(90deg, #10b981, #14b8a6)'
                          : 'linear-gradient(90deg, rgba(255,255,255,0.3), rgba(255,255,255,0.2))',
                        borderRadius: '12px',
                        boxShadow: b.achieved ? '0 0 8px rgba(16, 185, 129, 0.6)' : 'none',
                        transition: 'width 0.5s ease'
                      }} />
                    </Box>
                    <Typography variant="caption" sx={{ 
                      color: b.achieved ? '#10b981' : 'rgba(255,255,255,0.5)',
                      fontSize: '10px',
                      fontWeight: 700
                    }}>
                      {b.current}/{b.goal}
                    </Typography>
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
          <Button 
            fullWidth
            variant="outlined" 
            onClick={()=>navigate('/profile/achievements', { replace: true })}
            sx={{ 
              mt: 2,
              borderRadius: '16px',
              py: 1.5,
              borderColor: 'rgba(16, 185, 129, 0.5)',
              color: '#10b981',
              fontWeight: 700,
              '&:hover': {
                borderColor: 'rgba(16, 185, 129, 0.7)',
                bgcolor: 'rgba(16, 185, 129, 0.1)',
                boxShadow: '0 4px 20px rgba(16, 185, 129, 0.3)'
              }
            }}
          >
            🏆 Xem tất cả thành tích
          </Button>
        </Collapse>
      </Paper>

      {/* Plans & Goals - Modern Style */}
      <Paper 
        elevation={0}
        sx={{ 
          p: 2.5,
          borderRadius: '22px',
          mb: 2.5,
          background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.15) 0%, rgba(147, 51, 234, 0.1) 100%)',
          backdropFilter: 'blur(16px)',
          border: '1px solid rgba(59, 130, 246, 0.2)'
        }}
      >
        <Stack 
          direction="row" 
          alignItems="center" 
          justifyContent="space-between" 
          onClick={(e) => {
            // Only toggle if clicking on the header area, not on buttons
            if ((e.target as HTMLElement).closest('button, [role="button"]')) {
              return;
            }
            setPlansOpen(!plansOpen);
          }}
          onTouchStart={(e) => {
            // Only toggle if touching the header area, not on buttons
            if ((e.target as HTMLElement).closest('button, [role="button"]')) {
              return;
            }
            setPlansOpen(!plansOpen);
          }}
          sx={{ 
            cursor: 'pointer', 
            mb: plansOpen ? 2 : 0,
            touchAction: 'manipulation',
            WebkitTapHighlightColor: 'transparent',
            userSelect: 'none',
            position: 'relative'
          }}
        >
          <Stack direction="row" alignItems="center" spacing={1.5}>
            <Box sx={{
              width: 48,
              height: 48,
              borderRadius: '16px',
              background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.3), rgba(147, 51, 234, 0.2))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '24px',
              border: '1px solid rgba(59, 130, 246, 0.4)',
              boxShadow: '0 4px 16px rgba(59, 130, 246, 0.3)'
            }}>
              🎯
            </Box>
            <Box>
              <Typography variant="subtitle1" sx={{ fontWeight: 800, fontSize: '16px' }}>Kế hoạch & Mục tiêu</Typography>
              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)', fontSize: '12px' }}>
                {plans.length} kế hoạch đang hoạt động
              </Typography>
            </Box>
          </Stack>
          <IconButton 
            size="small"
            onClick={(e) => { 
              e.stopPropagation();
              setShowPlanModal(true); 
              setEditingPlan(null); 
            }}
            onTouchStart={(e) => {
              e.stopPropagation();
              setShowPlanModal(true);
              setEditingPlan(null);
            }}
            sx={{
              bgcolor: 'rgba(59, 130, 246, 0.2)',
              border: '1px solid rgba(59, 130, 246, 0.3)',
              touchAction: 'manipulation',
              WebkitTapHighlightColor: 'transparent',
              userSelect: 'none',
              zIndex: 10,
              position: 'relative',
              '&:hover': {
                bgcolor: 'rgba(59, 130, 246, 0.3)',
                boxShadow: '0 0 15px rgba(59, 130, 246, 0.5)'
              },
              '&:active': {
                bgcolor: 'rgba(59, 130, 246, 0.4)',
                transform: 'scale(0.95)'
              }
            }}
          >
            <AddIcon sx={{ fontSize: 20, color: '#3b82f6', pointerEvents: 'none' }} />
          </IconButton>
        </Stack>
        <Collapse in={plansOpen} timeout={200} unmountOnExit>
          <Stack spacing={1.5}>
            {plans.length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 3 }}>
                <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.6)' }}>
                  Chưa có kế hoạch nào. Thêm kế hoạch mới để bắt đầu!
                </Typography>
              </Box>
            ) : (
              plans.map((plan) => {
                const progress = plan.currentProgress || 0
                return (
                  <Paper 
                    key={plan.id}
                    elevation={0}
                    sx={{
                      p: 2,
                      borderRadius: '18px',
                      background: 'linear-gradient(135deg, rgba(255,255,255,0.1), rgba(255,255,255,0.05))',
                      border: '1px solid rgba(255,255,255,0.1)'
                    }}
                  >
                    <Stack direction="row" alignItems="flex-start" justifyContent="space-between" sx={{ mb: 1 }}>
                      <Box sx={{ flex: 1 }}>
                        <Typography variant="body2" sx={{ fontWeight: 700, fontSize: '14px', mb: 0.5 }}>
                          {plan.title}
                        </Typography>
                        <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)', fontSize: '11px' }}>
                          {plan.frequency === 'daily' ? 'Hàng ngày' : plan.frequency === 'weekly' ? `${plan.daysPerWeek} ngày/tuần` : 'Hàng tháng'}
                        </Typography>
                      </Box>
                      <Stack direction="row" spacing={0.5}>
                        <IconButton 
                          size="small"
                          onClick={(e) => { 
                            e.stopPropagation();
                            setEditingPlan(plan); 
                            setPlanFormData(plan); 
                            setShowPlanModal(true); 
                          }}
                          onTouchStart={(e) => {
                            e.stopPropagation();
                            setEditingPlan(plan);
                            setPlanFormData(plan);
                            setShowPlanModal(true);
                          }}
                          sx={{ 
                            bgcolor: 'rgba(59, 130, 246, 0.2)', 
                            touchAction: 'manipulation',
                            WebkitTapHighlightColor: 'transparent',
                            userSelect: 'none',
                            zIndex: 10,
                            position: 'relative',
                            '&:hover': { bgcolor: 'rgba(59, 130, 246, 0.3)' },
                            '&:active': {
                              bgcolor: 'rgba(59, 130, 246, 0.4)',
                              transform: 'scale(0.95)'
                            }
                          }}
                        >
                          <EditIcon sx={{ fontSize: 16, pointerEvents: 'none' }} />
                        </IconButton>
                        <IconButton 
                          size="small"
                          onClick={async (e) => {
                            e.stopPropagation();
                            if (confirm('Xóa kế hoạch này?')) {
                              await deleteDoc(doc(db, 'user_plans', plan.id))
                              setPlans(plans.filter(p => p.id !== plan.id))
                            }
                          }}
                          onTouchStart={async (e) => {
                            e.stopPropagation();
                            if (confirm('Xóa kế hoạch này?')) {
                              await deleteDoc(doc(db, 'user_plans', plan.id))
                              setPlans(plans.filter(p => p.id !== plan.id))
                            }
                          }}
                          sx={{ 
                            bgcolor: 'rgba(239, 68, 68, 0.2)', 
                            touchAction: 'manipulation',
                            WebkitTapHighlightColor: 'transparent',
                            userSelect: 'none',
                            zIndex: 10,
                            position: 'relative',
                            '&:hover': { bgcolor: 'rgba(239, 68, 68, 0.3)' },
                            '&:active': {
                              bgcolor: 'rgba(239, 68, 68, 0.4)',
                              transform: 'scale(0.95)'
                            }
                          }}
                        >
                          <DeleteIcon sx={{ fontSize: 16, pointerEvents: 'none' }} />
                        </IconButton>
                      </Stack>
                    </Stack>
                    <Box sx={{
                      height: 8,
                      borderRadius: '12px',
                      bgcolor: 'rgba(255,255,255,0.1)',
                      overflow: 'hidden',
                      mb: 0.75
                    }}>
                      <Box sx={{
                        width: `${progress}%`,
                        height: '100%',
                        background: 'linear-gradient(90deg, #3b82f6, #8b5cf6)',
                        borderRadius: '12px',
                        boxShadow: '0 0 12px rgba(59, 130, 246, 0.6)',
                        transition: 'width 0.5s ease'
                      }} />
          </Box>
                    <Stack direction="row" justifyContent="space-between" alignItems="center">
                      <Typography variant="caption" sx={{ color: '#3b82f6', fontSize: '11px', fontWeight: 700 }}>
                        {progress}% hoàn thành
                      </Typography>
                      <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)', fontSize: '11px' }}>
                        {plan.completedSessions || 0}/{plan.totalSessions || 0} buổi
                      </Typography>
                    </Stack>
                  </Paper>
                )
              })
            )}
          </Stack>
        </Collapse>
      </Paper>

      {/* Activity Timeline - Modern Style */}
      <Paper 
        elevation={0}
        sx={{ 
          p: 2.5,
          borderRadius: '22px',
          mb: 2.5,
          background: 'linear-gradient(135deg, rgba(251, 146, 60, 0.15) 0%, rgba(239, 68, 68, 0.1) 100%)',
          backdropFilter: 'blur(16px)',
          border: '1px solid rgba(251, 146, 60, 0.2)'
        }}
      >
        <Stack 
          direction="row" 
          alignItems="center" 
          justifyContent="space-between" 
          onClick={()=>setActivitiesOpen(!activitiesOpen)} 
          sx={{ cursor: 'pointer', mb: activitiesOpen ? 2 : 0 }}
        >
          <Stack direction="row" alignItems="center" spacing={1.5}>
            <Box sx={{
              width: 48,
              height: 48,
              borderRadius: '16px',
              background: 'linear-gradient(135deg, rgba(251, 146, 60, 0.3), rgba(239, 68, 68, 0.2))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '24px',
              border: '1px solid rgba(251, 146, 60, 0.4)',
              boxShadow: '0 4px 16px rgba(251, 146, 60, 0.3)'
            }}>
              📔
          </Box>
          <Box>
              <Typography variant="subtitle1" sx={{ fontWeight: 800, fontSize: '16px' }}>Nhật ký hoạt động</Typography>
              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)', fontSize: '12px' }}>
                {activities.length} hoạt động gần đây
              </Typography>
          </Box>
          </Stack>
          <IconButton size="small">
            <ChevronRightIcon sx={{ 
              fontSize: 24,
              transform: activitiesOpen ? 'rotate(90deg)' : 'rotate(0deg)',
              transition: 'transform 0.3s ease'
            }} />
          </IconButton>
        </Stack>
        <Collapse in={activitiesOpen} timeout={200} unmountOnExit>
          <Stack spacing={2}>
            {activities.length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 3 }}>
                <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.6)' }}>
                  Chưa có hoạt động nào được ghi nhận
                </Typography>
              </Box>
            ) : (
              activities.map((activity, index) => {
                const activityIcons: any = {
                  running: '🏃',
                  meditation: '🧘',
                  workout: '💪',
                  yoga: '🧘‍♀️',
                  nutrition: '🥗'
                }
                const icon = activityIcons[activity.type] || '📝'
                
                return (
                  <Box key={activity.id} sx={{ position: 'relative', pl: 4 }}>
                    {/* Timeline line */}
                    {index < activities.length - 1 && (
                      <Box sx={{
                        position: 'absolute',
                        left: '18px',
                        top: '32px',
                        bottom: '-24px',
                        width: '2px',
                        background: 'linear-gradient(180deg, rgba(251, 146, 60, 0.5), rgba(251, 146, 60, 0.1))'
                      }} />
                    )}
                    {/* Timeline dot */}
                    <Box sx={{
                      position: 'absolute',
                      left: '8px',
                      top: '8px',
                      width: 24,
                      height: 24,
                      borderRadius: '50%',
                      background: 'linear-gradient(135deg, #fb923c, #ef4444)',
                      border: '3px solid #0a0e14',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '12px',
                      boxShadow: '0 0 12px rgba(251, 146, 60, 0.6)'
                    }}>
                      {icon}
                    </Box>
                    <Paper elevation={0} sx={{
                      p: 1.5,
                      borderRadius: '16px',
                      background: 'linear-gradient(135deg, rgba(255,255,255,0.1), rgba(255,255,255,0.05))',
                      border: '1px solid rgba(255,255,255,0.1)'
                    }}>
                      <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                        <Box sx={{ flex: 1 }}>
                          <Typography variant="body2" sx={{ fontWeight: 700, fontSize: '14px', mb: 0.5 }}>
                            {activity.title}
                          </Typography>
                          <Stack direction="row" spacing={2} sx={{ flexWrap: 'wrap' }}>
                            {activity.duration && (
                              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)', fontSize: '11px' }}>
                                ⏱️ {activity.duration} phút
                              </Typography>
                            )}
                            {activity.distance && (
                              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)', fontSize: '11px' }}>
                                📏 {activity.distance} km
                              </Typography>
                            )}
                            {activity.calories && (
                              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)', fontSize: '11px' }}>
                                🔥 {activity.calories} kcal
                              </Typography>
                            )}
                          </Stack>
                        </Box>
                        <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)', fontSize: '10px', whiteSpace: 'nowrap', ml: 2 }}>
                          {new Date(activity.date).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })}
                        </Typography>
                      </Stack>
                    </Paper>
                  </Box>
                )
              })
            )}
            {activities.length > 0 && (
              <Button 
                fullWidth
                variant="outlined"
                onClick={() => navigate('/reports')}
                sx={{
                  borderRadius: '14px',
                  py: 1.2,
                  borderColor: 'rgba(251, 146, 60, 0.3)',
                  color: '#fb923c',
                  '&:hover': {
                    borderColor: '#fb923c',
                    bgcolor: 'rgba(251, 146, 60, 0.1)'
                  }
                }}
              >
                📊 Xem tất cả hoạt động
              </Button>
            )}
          </Stack>
        </Collapse>
      </Paper>

      {/* Personal Goals - Modern Glassmorphism */}
      <Paper 
        elevation={0}
        sx={{ 
          p: 3,
          borderRadius: '24px',
          mb: 3,
          background: 'rgba(15, 17, 21, 0.6)',
          backdropFilter: 'blur(30px)',
          border: '1px solid rgba(0, 255, 198, 0.15)',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4), 0 0 0 1px rgba(43, 43, 43, 0.3)',
          position: 'relative',
          overflow: 'hidden'
        }}
      >
        {/* Subtle glow effect */}
        <Box sx={{
          position: 'absolute',
          top: -80,
          right: -80,
          width: 160,
          height: 160,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(0, 255, 198, 0.15) 0%, transparent 70%)',
          filter: 'blur(60px)',
          pointerEvents: 'none'
        }} />

        <Typography 
          variant="h6" 
          sx={{ 
            mb: 3,
            fontWeight: 700,
            fontSize: '18px',
            fontFamily: 'Poppins, Inter, sans-serif',
            color: '#FAFAFA',
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            gap: 1.5
          }}
        >
          🎯 Mục tiêu cá nhân
        </Typography>
        
        <Box sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr 1.6fr', sm: '1fr 1.6fr' },
          gap: 3,
          alignItems: 'center',
          position: 'relative'
        }}>
          {/* Left: Progress ring with percent */}
          <Stack alignItems="center" spacing={1.5} sx={{ justifySelf: 'center' }}>
            <Box sx={{ 
              width: 100, 
              height: 100,
              position: 'relative',
              filter: 'drop-shadow(0 0 20px rgba(0, 255, 198, 0.4))'
            }}>
              <PieChart width={100} height={100}>
                <defs>
                  <linearGradient id="progressGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#00FFC6" />
                    <stop offset="100%" stopColor="#4A90E2" />
                  </linearGradient>
                </defs>
                <Pie 
                  data={[{ value: weeklyCompletion || 0 }, { value: 100 - (weeklyCompletion || 0) }]} 
                  dataKey="value" 
                  startAngle={90} 
                  endAngle={-270} 
                  innerRadius={32} 
                  outerRadius={46} 
                  stroke="none"
                >
                  <Cell fill="url(#progressGradient)" />
                  <Cell fill="rgba(255,255,255,0.08)" />
              </Pie>
            </PieChart>
              <Box sx={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                textAlign: 'center'
              }}>
                <Typography 
                  variant="h5" 
                  sx={{ 
                    fontWeight: 900,
                    fontSize: '24px',
                    color: '#00FFC6',
                    fontFamily: 'Poppins, Inter, sans-serif',
                    textShadow: '0 0 20px rgba(0, 255, 198, 0.6)',
                    lineHeight: 1
                  }}
                >
                  {weeklyCompletion || 0}%
                </Typography>
          </Box>
            </Box>
            <Typography 
              variant="caption" 
              sx={{ 
                color: 'rgba(234, 234, 234, 0.7)',
                fontSize: '12px',
                fontWeight: 600,
                fontFamily: 'Poppins, Inter, sans-serif'
              }}
            >
              Hoàn thành tuần
            </Typography>
          </Stack>

          {/* Right: Goals list with icons */}
          <Stack spacing={1.8}>
            {personalGoals.length === 0 ? (
              <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.5)', fontSize: '13px', textAlign: 'center', py: 2 }}>
                Chưa có mục tiêu. Nhấn nút bên dưới để thêm mục tiêu!
              </Typography>
            ) : (
              personalGoals.slice(0, 3).map((goal) => {
                const goalIcons: Record<string, string> = {
                  weight_loss: '💪',
                  running_distance: '🏃',
                  calories_burn: '🔥',
                  workout_sessions: '💪',
                  meditation_minutes: '🧘'
                }
                const icon = goalIcons[goal.type] || '🎯'
                
                return (
                  <Stack 
                    key={goal.id} 
                    direction="row" 
                    spacing={1.5} 
                    alignItems="center"
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditingGoal(goal)
                      setGoalFormData({
                        type: goal.type,
                        title: goal.title,
                        targetValue: goal.targetValue,
                        targetUnit: goal.targetUnit,
                        period: goal.period,
                        startDate: typeof goal.startDate === 'string' ? goal.startDate : goal.startDate.toISOString().split('T')[0],
                        endDate: goal.endDate ? (typeof goal.endDate === 'string' ? goal.endDate : goal.endDate.toISOString().split('T')[0]) : ''
                      })
                      setShowGoalModal(true)
                    }}
                    onTouchStart={(e) => {
                      e.stopPropagation();
                      setEditingGoal(goal)
                      setGoalFormData({
                        type: goal.type,
                        title: goal.title,
                        targetValue: goal.targetValue,
                        targetUnit: goal.targetUnit,
                        period: goal.period,
                        startDate: typeof goal.startDate === 'string' ? goal.startDate : goal.startDate.toISOString().split('T')[0],
                        endDate: goal.endDate ? (typeof goal.endDate === 'string' ? goal.endDate : goal.endDate.toISOString().split('T')[0]) : ''
                      })
                      setShowGoalModal(true)
                    }}
                    sx={{ 
                      cursor: 'pointer',
                      touchAction: 'manipulation',
                      WebkitTapHighlightColor: 'transparent',
                      userSelect: 'none',
                      position: 'relative',
                      zIndex: 1,
                      '&:active': {
                        opacity: 0.8,
                        transform: 'scale(0.98)'
                      }
                    }}
                  >
                    <Box sx={{
                      fontSize: '20px',
                      filter: 'drop-shadow(0 0 6px rgba(0, 255, 198, 0.4))'
                    }}>
                      {icon}
                    </Box>
                    <Box sx={{ flex: 1 }}>
                      <Typography 
                        variant="body2" 
                        sx={{ 
                          color: '#EAEAEA',
                          fontSize: '14px',
                          fontWeight: 500,
                          fontFamily: 'Inter, sans-serif',
                          lineHeight: 1.5,
                          mb: 0.5
                        }}
                      >
                        {goal.title}
                      </Typography>
                      <Box sx={{
                        width: '100%',
                        height: 4,
                        borderRadius: '8px',
                        bgcolor: 'rgba(255,255,255,0.1)',
                        overflow: 'hidden'
                      }}>
                        <Box sx={{
                          width: `${goal.progress || 0}%`,
                          height: '100%',
                          background: 'linear-gradient(90deg, #00FFC6, #4A90E2)',
                          borderRadius: '8px',
                          transition: 'width 0.5s ease'
                        }} />
                      </Box>
                      <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)', fontSize: '11px', mt: 0.5 }}>
                        {goal.currentValue || 0}/{goal.targetValue} {goal.targetUnit}
                      </Typography>
                    </Box>
                  </Stack>
                )
              })
            )}
        </Stack>
          </Box>

        {/* Action button */}
        <Button
          fullWidth
          variant="outlined"
          onClick={(e) => {
            e.stopPropagation();
            setEditingGoal(null)
            setGoalFormData({
              type: 'weight_loss',
              title: '',
              targetValue: 0,
              targetUnit: 'kg',
              period: 'week',
              startDate: new Date().toISOString().split('T')[0],
              endDate: ''
            })
            setShowGoalModal(true)
          }}
          onTouchStart={(e) => {
            e.stopPropagation();
            setEditingGoal(null)
            setGoalFormData({
              type: 'weight_loss',
              title: '',
              targetValue: 0,
              targetUnit: 'kg',
              period: 'week',
              startDate: new Date().toISOString().split('T')[0],
              endDate: ''
            })
            setShowGoalModal(true)
          }}
          sx={{
            mt: 3,
            borderRadius: '16px',
            py: 1.5,
            border: '1px solid rgba(0, 255, 198, 0.3)',
            color: '#00FFC6',
            fontWeight: 700,
            fontSize: '14px',
            fontFamily: 'Poppins, Inter, sans-serif',
            backdropFilter: 'blur(10px)',
            position: 'relative',
            zIndex: 10,
            touchAction: 'manipulation',
            WebkitTapHighlightColor: 'transparent',
            userSelect: 'none',
            transition: 'all 0.3s ease',
            '&:hover': {
              border: '1px solid rgba(0, 255, 198, 0.5)',
              bgcolor: 'rgba(0, 255, 198, 0.08)',
              boxShadow: '0 0 20px rgba(0, 255, 198, 0.3)',
              transform: 'translateY(-2px)'
            },
            '&:active': {
              transform: 'scale(0.98)',
              bgcolor: 'rgba(0, 255, 198, 0.12)'
            }
          }}
        >
          {personalGoals.length === 0 ? '➕ Thêm mục tiêu' : '📊 Quản lý mục tiêu'}
        </Button>
      </Paper>

      {/* Plan Add/Edit Modal */}
      <Dialog 
        open={showPlanModal} 
        onClose={() => setShowPlanModal(false)} 
        fullWidth 
        maxWidth="sm"
        PaperProps={{ sx: { borderRadius: '20px', bgcolor: '#1a1a1a' } }}
      >
        <DialogTitle sx={{ fontWeight: 800, fontSize: '20px' }}>
          {editingPlan ? '✏️ Chỉnh sửa kế hoạch' : '➕ Thêm kế hoạch mới'}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ mt: 2 }}>
            <TextField
              fullWidth
              label="Tên kế hoạch"
              value={planFormData.title}
              onChange={(e) => setPlanFormData({...planFormData, title: e.target.value})}
              placeholder="VD: Chạy bộ buổi sáng"
            />
            <FormControl fullWidth>
              <InputLabel>Danh mục</InputLabel>
              <Select
                value={planFormData.category}
                label="Danh mục"
                onChange={(e) => setPlanFormData({...planFormData, category: e.target.value})}
              >
                <MenuItem value="running">🏃 Chạy bộ</MenuItem>
                <MenuItem value="meditation">🧘 Thiền</MenuItem>
                <MenuItem value="workout">💪 Tập luyện</MenuItem>
                <MenuItem value="nutrition">🥗 Dinh dưỡng</MenuItem>
                <MenuItem value="yoga">🧘‍♀️ Yoga</MenuItem>
                <MenuItem value="other">📋 Khác</MenuItem>
              </Select>
            </FormControl>
            <Stack direction="row" spacing={2}>
              <TextField
                type="number"
                label="Mục tiêu"
                value={planFormData.targetValue}
                onChange={(e) => setPlanFormData({...planFormData, targetValue: Number(e.target.value)})}
                sx={{ flex: 1 }}
              />
              <FormControl sx={{ flex: 1 }}>
                <InputLabel>Đơn vị</InputLabel>
                <Select
                  value={planFormData.targetUnit}
                  label="Đơn vị"
                  onChange={(e) => setPlanFormData({...planFormData, targetUnit: e.target.value})}
                >
                  <MenuItem value="minutes">Phút</MenuItem>
                  <MenuItem value="km">Km</MenuItem>
                  <MenuItem value="sessions">Buổi</MenuItem>
                  <MenuItem value="calories">Kcal</MenuItem>
                  <MenuItem value="kg">Kg</MenuItem>
                </Select>
              </FormControl>
            </Stack>
            <FormControl fullWidth>
              <InputLabel>Tần suất</InputLabel>
              <Select
                value={planFormData.frequency}
                label="Tần suất"
                onChange={(e) => setPlanFormData({...planFormData, frequency: e.target.value})}
              >
                <MenuItem value="daily">Hàng ngày</MenuItem>
                <MenuItem value="weekly">Hàng tuần</MenuItem>
                <MenuItem value="monthly">Hàng tháng</MenuItem>
              </Select>
            </FormControl>
            {planFormData.frequency === 'weekly' && (
              <TextField
                type="number"
                label="Số ngày/tuần"
                value={planFormData.daysPerWeek}
                onChange={(e) => setPlanFormData({...planFormData, daysPerWeek: Number(e.target.value)})}
                inputProps={{ min: 1, max: 7 }}
              />
            )}
            <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={viLocale}>
              <Stack direction="row" spacing={2}>
                <MobileDatePicker
                  label="Ngày bắt đầu"
                  format="dd/MM/yyyy"
                  value={parseDateValue(planFormData.startDate)}
                  onChange={(value: Date | null) => {
                    if (value && !isNaN(value.getTime())) {
                      setPlanFormData({
                        ...planFormData,
                        startDate: format(value, 'yyyy-MM-dd'),
                      })
                    } else {
                      setPlanFormData({
                        ...planFormData,
                        startDate: '',
                      })
                    }
                  }}
                  slotProps={{
                    textField: {
                      fullWidth: true,
                      InputLabelProps: { shrink: true },
                    },
                  }}
                />
                <MobileDatePicker
                  label="Ngày kết thúc"
                  format="dd/MM/yyyy"
                  value={parseDateValue(planFormData.endDate)}
                  onChange={(value: Date | null) => {
                    if (value && !isNaN(value.getTime())) {
                      setPlanFormData({
                        ...planFormData,
                        endDate: format(value, 'yyyy-MM-dd'),
                      })
                    } else {
                      setPlanFormData({
                        ...planFormData,
                        endDate: '',
                      })
                    }
                  }}
                  slotProps={{
                    textField: {
                      fullWidth: true,
                      InputLabelProps: { shrink: true },
                    },
                  }}
                />
              </Stack>
            </LocalizationProvider>
            <TextField
              fullWidth
              multiline
              rows={3}
              label="Ghi chú"
              value={planFormData.notes}
              onChange={(e) => setPlanFormData({...planFormData, notes: e.target.value})}
              placeholder="Ghi chú về kế hoạch..."
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 2.5 }}>
          <Button 
            onClick={() => setShowPlanModal(false)}
            sx={{ borderRadius: '12px', px: 3 }}
          >
            Hủy
          </Button>
          <Button 
            variant="contained"
            onClick={async () => {
              if (!planFormData.title.trim()) {
                alert('Vui lòng nhập tên kế hoạch!')
                return
              }
              try {
                if (editingPlan) {
                  await updateDoc(doc(db, 'user_plans', editingPlan.id), {
                    ...planFormData,
                    updatedAt: new Date()
                  })
                  setPlans(plans.map(p => p.id === editingPlan.id ? {...p, ...planFormData} : p))
                } else {
                  const newPlan = {
                    ...planFormData,
                    userId: user?.uid || 'demo-user-001',
                    currentProgress: 0,
                    completedSessions: 0,
                    totalSessions: 0,
                    status: 'active',
                    createdAt: new Date(),
                    updatedAt: new Date()
                  }
                  const docRef = await addDoc(collection(db, 'user_plans'), newPlan)
                  setPlans([...plans, { id: docRef.id, ...newPlan }])
                }
                setShowPlanModal(false)
                setPlanFormData({
                  title: '',
                  category: 'running',
                  targetValue: 30,
                  targetUnit: 'minutes',
                  frequency: 'daily',
                  daysPerWeek: 7,
                  startDate: new Date().toISOString().split('T')[0],
                  endDate: '',
                  notes: ''
                })
              } catch (error) {
                console.error('Error saving plan:', error)
                alert('Có lỗi xảy ra khi lưu kế hoạch!')
              }
            }}
            sx={{
              borderRadius: '12px',
              px: 3,
              background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
              '&:hover': {
                background: 'linear-gradient(135deg, #2563eb, #7c3aed)'
              }
            }}
          >
            {editingPlan ? 'Cập nhật' : 'Thêm kế hoạch'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Personal Goals Modal */}
      <Dialog 
        open={showGoalModal} 
        onClose={() => setShowGoalModal(false)} 
        fullWidth 
        maxWidth="sm"
        PaperProps={{ sx: { borderRadius: '20px', bgcolor: '#1a1a1a' } }}
      >
        <DialogTitle sx={{ fontWeight: 800, fontSize: '20px' }}>
          {editingGoal ? '✏️ Chỉnh sửa mục tiêu' : '➕ Thêm mục tiêu mới'}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ mt: 2 }}>
            <FormControl fullWidth>
              <InputLabel>Loại mục tiêu</InputLabel>
              <Select
                value={goalFormData.type}
                label="Loại mục tiêu"
                onChange={(e) => {
                  const type = e.target.value as PersonalGoal['type']
                  setGoalFormData({
                    ...goalFormData,
                    type,
                    targetUnit: type === 'weight_loss' ? 'kg' : 
                               type === 'running_distance' ? 'km' : 
                               type === 'calories_burn' ? 'kcal' : 
                               type === 'meditation_minutes' ? 'phút' : 'buổi'
                  })
                }}
              >
                <MenuItem value="weight_loss">💪 Giảm cân</MenuItem>
                <MenuItem value="running_distance">🏃 Quãng đường chạy</MenuItem>
                <MenuItem value="calories_burn">🔥 Đốt cháy calories</MenuItem>
                <MenuItem value="workout_sessions">💪 Số buổi tập</MenuItem>
                <MenuItem value="meditation_minutes">🧘 Phút thiền</MenuItem>
              </Select>
            </FormControl>
            <TextField
              fullWidth
              label="Tên mục tiêu"
              value={goalFormData.title}
              onChange={(e) => setGoalFormData({...goalFormData, title: e.target.value})}
              placeholder="VD: Giảm 2kg trong 4 tuần"
            />
            <Stack direction="row" spacing={2}>
              <TextField
                type="number"
                label="Mục tiêu"
                value={goalFormData.targetValue === 0 ? '' : goalFormData.targetValue}
                onChange={(e) => {
                  const value = e.target.value === '' ? 0 : Number(e.target.value)
                  setGoalFormData({...goalFormData, targetValue: value})
                }}
                placeholder={
                  goalFormData.type === 'weight_loss' ? '2' :
                  goalFormData.type === 'running_distance' ? '12' :
                  goalFormData.type === 'calories_burn' ? '6000' :
                  goalFormData.type === 'workout_sessions' ? '10' :
                  goalFormData.type === 'meditation_minutes' ? '30' : '0'
                }
                sx={{ flex: 1 }}
                InputProps={{
                  inputProps: { min: 0 }
                }}
              />
              <TextField
                label="Đơn vị"
                value={goalFormData.targetUnit}
                onChange={(e) => setGoalFormData({...goalFormData, targetUnit: e.target.value})}
                placeholder={
                  goalFormData.type === 'weight_loss' ? 'kg' :
                  goalFormData.type === 'running_distance' ? 'km' :
                  goalFormData.type === 'calories_burn' ? 'kcal' :
                  goalFormData.type === 'meditation_minutes' ? 'phút' : 'buổi'
                }
                sx={{ flex: 1 }}
              />
            </Stack>
            <FormControl fullWidth>
              <InputLabel>Thời gian</InputLabel>
              <Select
                value={goalFormData.period}
                label="Thời gian"
                onChange={(e) => setGoalFormData({...goalFormData, period: e.target.value as 'week' | 'month' | 'custom'})}
              >
                <MenuItem value="week">Tuần</MenuItem>
                <MenuItem value="month">Tháng</MenuItem>
                <MenuItem value="custom">Tùy chỉnh</MenuItem>
              </Select>
            </FormControl>
            {goalFormData.period === 'custom' && (
              <Stack direction="row" spacing={2}>
                <TextField
                  type="date"
                  label="Ngày bắt đầu"
                  value={goalFormData.startDate}
                  onChange={(e) => setGoalFormData({...goalFormData, startDate: e.target.value})}
                  InputLabelProps={{ shrink: true }}
                  sx={{ flex: 1 }}
                />
                <TextField
                  type="date"
                  label="Ngày kết thúc"
                  value={goalFormData.endDate}
                  onChange={(e) => setGoalFormData({...goalFormData, endDate: e.target.value})}
                  InputLabelProps={{ shrink: true }}
                  sx={{ flex: 1 }}
                />
              </Stack>
            )}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 2.5 }}>
          {editingGoal && (
            <Button 
              onClick={async () => {
                if (confirm('Xóa mục tiêu này?')) {
                  try {
                    await personalGoalsService.deleteGoal(editingGoal.id!)
                    setPersonalGoals(personalGoals.filter(g => g.id !== editingGoal.id))
                    setShowGoalModal(false)
                  } catch (error) {
                    console.error('Error deleting goal:', error)
                    alert('Có lỗi xảy ra khi xóa mục tiêu!')
                  }
                }
              }}
              sx={{ borderRadius: '12px', px: 3, color: '#ef4444' }}
            >
              Xóa
            </Button>
          )}
          <Button 
            onClick={() => setShowGoalModal(false)}
            sx={{ borderRadius: '12px', px: 3 }}
          >
            Hủy
          </Button>
          <Button 
            variant="contained"
            onClick={async () => {
              if (!goalFormData.title.trim()) {
                alert('Vui lòng nhập tên mục tiêu!')
                return
              }
              if (goalFormData.targetValue <= 0) {
                alert('Vui lòng nhập giá trị mục tiêu hợp lệ!')
                return
              }
              try {
                // Tự động tính startDate và endDate cho week/month
                let startDate = goalFormData.startDate
                let endDate = goalFormData.endDate || undefined
                
                if (goalFormData.period === 'week' && !editingGoal) {
                  const now = new Date()
                  const dayOfWeek = now.getDay()
                  const diff = dayOfWeek === 0 ? -6 : 1 - dayOfWeek
                  const weekStart = new Date(now)
                  weekStart.setDate(now.getDate() + diff)
                  weekStart.setHours(0, 0, 0, 0)
                  const weekEnd = new Date(weekStart)
                  weekEnd.setDate(weekStart.getDate() + 6)
                  startDate = weekStart.toISOString().split('T')[0]
                  endDate = weekEnd.toISOString().split('T')[0]
                } else if (goalFormData.period === 'month' && !editingGoal) {
                  const now = new Date()
                  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
                  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0)
                  startDate = monthStart.toISOString().split('T')[0]
                  endDate = monthEnd.toISOString().split('T')[0]
                }
                
                const goalData: PersonalGoal = {
                  ...(editingGoal || {}),
                  userId: user?.uid || '',
                  type: goalFormData.type,
                  title: goalFormData.title,
                  targetValue: goalFormData.targetValue,
                  targetUnit: goalFormData.targetUnit,
                  period: goalFormData.period,
                  startDate: startDate,
                  endDate: endDate,
                  currentValue: editingGoal?.currentValue || 0,
                  progress: editingGoal?.progress || 0
                }
                
                const goalId = await personalGoalsService.saveGoal(goalData)
                
                // Tính lại tiến độ
                const { currentValue, progress } = await personalGoalsService.calculateGoalProgress(
                  { ...goalData, id: goalId },
                  user?.uid || ''
                )
                
                const updatedGoal = { ...goalData, id: goalId, currentValue, progress }
                
                if (editingGoal) {
                  setPersonalGoals(personalGoals.map(g => g.id === editingGoal.id ? updatedGoal : g))
                } else {
                  setPersonalGoals([...personalGoals, updatedGoal])
                }
                
                // Tính lại weekly completion
                const weeklyPercent = await personalGoalsService.calculateWeeklyCompletion(user?.uid || '')
                setWeeklyCompletion(weeklyPercent)
                
                setShowGoalModal(false)
                setGoalFormData({
                  type: 'weight_loss',
                  title: '',
                  targetValue: 0,
                  targetUnit: 'kg',
                  period: 'week',
                  startDate: new Date().toISOString().split('T')[0],
                  endDate: ''
                })
              } catch (error) {
                console.error('Error saving goal:', error)
                alert('Có lỗi xảy ra khi lưu mục tiêu!')
              }
            }}
            sx={{
              borderRadius: '12px',
              px: 3,
              background: 'linear-gradient(135deg, #00FFC6, #4A90E2)',
              '&:hover': {
                background: 'linear-gradient(135deg, #00E0C7, #3A80D2)'
              }
            }}
          >
            {editingGoal ? 'Cập nhật' : 'Thêm mục tiêu'}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  )
}


