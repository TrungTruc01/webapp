import { Pie, PieChart, Cell } from 'recharts'
import { Box, Button, Collapse, Stack, Typography } from '@mui/material'
import DirectionsRunIcon from '@mui/icons-material/DirectionsRun'
import SelfImprovementIcon from '@mui/icons-material/SelfImprovement'

import RestaurantIcon from '@mui/icons-material/Restaurant'
import LeaderboardIcon from '@mui/icons-material/Leaderboard'
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth'
import { useNavigate } from 'react-router-dom'
import { useState, useEffect, useMemo } from 'react'
import { collection, query, where, getDocs, doc, getDoc } from 'firebase/firestore'
import { db } from '../../lib/firebase'
import { useUserData } from '../../services/userData'
import { personalGoalsService } from '../../services/personalGoalsService'
import { countCompletedSessions, Plan } from '../../services/planProgressService'
import { useMobileFirebase } from '../MobileFirebaseIntegration'

const RING_COLORS = ['#16a34a', 'rgba(255,255,255,0.08)']

function ProgressRing({ percent, message }: { percent: number; message?: string }) {
    const data = [{ value: percent }, { value: 100 - percent }]
    const getMessage = () => {
        if (message) return message
        if (percent === 0) return 'Bắt đầu hành trình của bạn hôm nay! 🚀'
        if (percent < 30) return 'Bạn đang trên đúng hướng! 💪'
        if (percent < 60) return 'Tiếp tục phát huy! 🔥'
        if (percent < 90) return 'Bạn đang hoàn thành tốt! ⭐'
        if (percent < 100) return 'Sắp hoàn thành rồi! 🎯'
        return 'Xuất sắc! Bạn đã hoàn thành mục tiêu! 🏆'
    }
    return (
        <div className="tz-card-neon p-5">
            <div className="flex items-center gap-5">
                <div className="relative tz-progress-ring">
                    <PieChart width={110} height={110}>
                        <Pie data={data} dataKey="value" startAngle={90} endAngle={-270} innerRadius={34} outerRadius={50} stroke="none">
                            {data.map((_, i) => (
                                <Cell key={i} fill={RING_COLORS[i]} />
                            ))}
                        </Pie>
                    </PieChart>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <div className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-br from-emerald-400 to-teal-400">
                            {percent}%
                        </div>
                    </div>
                </div>
                <div className="flex-1">
                    <div className="text-lg font-bold text-white mb-1">Mục tiêu hôm nay</div>
                    <div className="text-sm text-white/70">{getMessage()}</div>
                    <div className="mt-2 flex items-center gap-2">
                        <div className="h-2 flex-1 bg-white/10 rounded-full overflow-hidden">
                            <div 
                                className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-500 ease-out"
                                style={{ width: `${percent}%` }}
                            />
                        </div>
                        <span className="text-xs text-emerald-400 font-semibold">{percent}%</span>
                    </div>
                </div>
            </div>
        </div>
    )
}

function MiniCard({ title, value, icon }: { title: string; value: string; icon: string }) {
    return (
        <div className="tz-stat-card group cursor-pointer h-24 flex flex-col items-center justify-center">
            <div className="tz-stat-icon group-hover:scale-110 transition-transform mb-1">
                {icon}
            </div>
            <div className="text-xs text-white/60 font-medium whitespace-nowrap">{title}</div>
            <div className="text-xl font-extrabold text-white group-hover:text-emerald-400 transition-colors whitespace-nowrap">
                    {value}
            </div>
        </div>
    )
}

function QuickStart({ navigate }: { navigate: any }) {
    return (
        <div className="tz-card p-4">
            <div className="flex items-center justify-between mb-3">
                <div className="text-sm font-bold text-white">⚡ Bắt đầu nhanh</div>
                <div className="text-xs text-emerald-400 font-semibold">HOT</div>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
                <button 
                    onClick={() => navigate('/run')}
                    className="btn-neon text-sm font-bold px-4 py-3 rounded-2xl col-span-3 hover:scale-[1.02] active:scale-[0.98] transition-transform"
                >
                    Bắt đầu Hoạt động ▶
                </button>
                <button 
                    onClick={() => navigate('/run')}
                    className="bg-gradient-to-br from-white/10 to-white/5 hover:from-white/15 hover:to-white/10 border border-white/10 rounded-2xl px-3 py-3 text-xs font-semibold transition-all hover:scale-105 active:scale-95"
                >
                    🏃 Chạy
                </button>
                <button 
                    onClick={() => navigate('/meditation')}
                    className="bg-gradient-to-br from-white/10 to-white/5 hover:from-white/15 hover:to-white/10 border border-white/10 rounded-2xl px-3 py-3 text-xs font-semibold transition-all hover:scale-105 active:scale-95"
                >
                    🧘 Thiền
                </button>
                <button 
                    onClick={() => navigate('/workout')}
                    className="bg-gradient-to-br from-white/10 to-white/5 hover:from-white/15 hover:to-white/10 border border-white/10 rounded-2xl px-3 py-3 text-xs font-semibold transition-all hover:scale-105 active:scale-95"
                >
                    🏋️ Tập
                </button>
            </div>
        </div>
    )
}

function NextSchedule({ userStats, activePlans }: { userStats: any; activePlans: Plan[] }) {
    const streak = userStats?.currentStreak || 0
    
    // Lấy lịch tập hôm nay từ các kế hoạch active
    const getTodaySchedule = () => {
        if (!activePlans || activePlans.length === 0) {
            return 'Chưa có lịch tập. Tạo kế hoạch ngay!'
        }
        
        // Lọc các plan có lịch trong ngày hôm nay
        const todayDay = new Date().getDay() // 0 = Sunday, 1 = Monday, ...
        const daysMap = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']
        const todayName = daysMap[todayDay]
        
        const todayPlans = activePlans.filter(plan => {
            if (plan.frequency === 'daily') return true
            if (plan.scheduledDays && Array.isArray(plan.scheduledDays)) {
                return plan.scheduledDays.includes(todayName)
            }
            return false
        })
        
        if (todayPlans.length === 0) {
            return streak > 0 
                ? `🔥 ${streak} ngày liên tục - Giữ vững phong độ!` 
                : 'Không có lịch tập hôm nay. Nghỉ ngơi nhé!'
        }
        
        // Hiển thị kế hoạch đầu tiên
        const firstPlan = todayPlans[0]
        const categoryNames: Record<string, string> = {
            'running': '🏃 Chạy bộ',
            'meditation': '🧘 Thiền',
            'workout': '🏋️ Tập luyện',
            'nutrition': '🥗 Dinh dưỡng'
        }
        
        const remaining = todayPlans.length > 1 ? ` +${todayPlans.length - 1} hoạt động` : ''
        
        return `${categoryNames[firstPlan.category] || firstPlan.category}${remaining}`
    }
    
    return (
        <div className="tz-card p-4 hover:scale-[1.01] transition-transform">
            <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-500/30 to-purple-500/20 flex items-center justify-center text-2xl border border-blue-400/30">
                    📅
                </div>
                <div className="flex-1">
                    <div className="text-xs text-white/60 font-semibold mb-1">LỊCH TẬP NHANH</div>
                    <div className="text-sm font-bold text-white">
                        {getTodaySchedule()}
                    </div>
                </div>
            </div>
        </div>
    )
}


type DashProps = { showUtilities: boolean; onToggleUtilities: () => void }

export function Dash({ showUtilities, onToggleUtilities }: DashProps) {
    const navigate = useNavigate()
    const { uid } = useUserData()
    const { activityLogs } = useMobileFirebase()
    const [userStats, setUserStats] = useState<any>(null)
    const [todaySessions, setTodaySessions] = useState<any[]>([])
    const [todayGoalPercent, setTodayGoalPercent] = useState<number>(0)
    const [goalMessage, setGoalMessage] = useState<string>('')
    const [activePlans, setActivePlans] = useState<Plan[]>([])
    const [todayCaloriesBurned, setTodayCaloriesBurned] = useState<number>(0)
    const [todayDuration, setTodayDuration] = useState<number>(0) // in minutes

    // Fetch user stats and today's activities
    useEffect(() => {
        async function fetchData() {
            if (!uid) return
            
            try {
                // Fetch user stats
                const statsDoc = await getDoc(doc(db, 'user_stats', uid))
                if (statsDoc.exists()) {
                    setUserStats(statsDoc.data())
                }
                
                // Fetch today's running sessions (completed)
                const today = new Date()
                today.setHours(0, 0, 0, 0)
                const todayEnd = new Date()
                todayEnd.setHours(23, 59, 59, 999)
                
                const sessionsQuery = query(
                    collection(db, 'running_sessions'),
                    where('userId', '==', uid),
                    where('isCompleted', '==', true)
                )
                const sessionsSnapshot = await getDocs(sessionsQuery)
                const sessionsAll = sessionsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
                // Filter by startTime on client to avoid composite index requirement
                const sessions = sessionsAll.filter((s: any) => {
                    const ts = s.startTime
                    const date = ts?.toDate ? ts.toDate() : new Date(ts)
                    return date >= today
                })
                setTodaySessions(sessions)
                
                // Tính tổng thời gian tập + calo tiêu thụ hôm nay
                let totalDuration = 0
                let totalCaloriesBurned = 0
                
                // Thời gian + calo từ running sessions
                sessions.forEach((s: any) => {
                    if (s.duration && typeof s.duration === 'number') {
                        totalDuration += Math.round(s.duration / 60) // convert seconds to minutes
                    }
                    if (typeof s.calories === 'number') {
                        totalCaloriesBurned += s.calories
                    }
                })
                
                // Thời gian từ workout sessions
                try {
                    const workoutQuery = query(
                        collection(db, 'workout_sessions'),
                        where('userId', '==', uid),
                        where('date', '>=', today)
                    )
                    const workoutSnapshot = await getDocs(workoutQuery)
                    workoutSnapshot.forEach((doc) => {
                        const data = doc.data()
                        const duration = data.totalDuration || data.duration || 0
                        totalDuration += Math.round(duration / 60) // convert seconds to minutes
                        const calories = typeof data.calories === 'number' ? data.calories : 0
                        totalCaloriesBurned += calories
                    })
                } catch (err) {
                    console.error('Error fetching workout sessions:', err)
                }
                
                // Thời gian từ meditation sessions
                try {
                    const meditationQuery = query(
                        collection(db, 'meditation_sessions'),
                        where('userId', '==', uid),
                        where('date', '>=', today)
                    )
                    const meditationSnapshot = await getDocs(meditationQuery)
                    meditationSnapshot.forEach((doc) => {
                        const data = doc.data()
                        const duration = data.duration || 0
                        totalDuration += duration // already in minutes
                        const calories = typeof data.calories === 'number' ? data.calories : 0
                        totalCaloriesBurned += calories
                    })
                } catch (err) {
                    console.error('Error fetching meditation sessions:', err)
                }
                
                setTodayDuration(totalDuration)
                setTodayCaloriesBurned(Math.round(totalCaloriesBurned))
                
                // Tính toán mục tiêu hôm nay từ cả Plans và Personal Goals
                
                // 1. Tính tiến độ từ Plans (kế hoạch)
                const plansQuery = query(
                    collection(db, 'user_plans'),
                    where('userId', '==', uid)
                )
                const plansSnapshot = await getDocs(plansQuery)
                const activePlansData: Plan[] = []
                
                plansSnapshot.docs.forEach(docSnapshot => {
                    const planData = { id: docSnapshot.id, ...docSnapshot.data() } as Plan
                    const startDate = typeof planData.startDate === 'string' 
                        ? new Date(planData.startDate) 
                        : planData.startDate
                    const endDate = planData.endDate 
                        ? (typeof planData.endDate === 'string' ? new Date(planData.endDate) : planData.endDate)
                        : undefined
                    
                    // Kiểm tra xem plan có hoạt động trong ngày hôm nay không
                    if (startDate <= todayEnd && (!endDate || endDate >= today)) {
                        activePlansData.push(planData)
                    }
                })
                
                // Lưu activePlans vào state
                setActivePlans(activePlansData)
                
                let plansTodayProgress = 0
                if (activePlansData.length > 0) {
                    // Tính tiến độ cho từng plan trong ngày hôm nay
                    const plansProgress = await Promise.all(
                        activePlansData.map(async (plan) => {
                            // Tính số buổi cần hoàn thành trong ngày hôm nay
                            // Nếu frequency = daily, thì cần 1 buổi/ngày
                            // Nếu frequency = weekly, thì chia đều cho số ngày trong tuần
                            let todayTargetSessions = 0
                            if (plan.frequency === 'daily') {
                                todayTargetSessions = 1
                            } else if (plan.frequency === 'weekly') {
                                // Chia đều cho số ngày trong tuần
                                todayTargetSessions = plan.daysPerWeek ? (1 / 7) * plan.daysPerWeek : 0
                            } else if (plan.frequency === 'monthly') {
                                // Chia đều cho số ngày trong tháng
                                const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate()
                                todayTargetSessions = 1 / daysInMonth
                            }
                            
                            // Đếm số buổi đã hoàn thành trong ngày hôm nay
                            const completedToday = await countCompletedSessions(
                                plan.userId,
                                plan.category,
                                today,
                                todayEnd
                            )
                            
                            // Tính progress cho ngày hôm nay
                            if (todayTargetSessions > 0) {
                                const progress = Math.min(100, Math.round((completedToday / todayTargetSessions) * 100))
                                return progress
                            }
                            return 0
                        })
                    )
                    
                    // Tính trung bình progress của tất cả plans
                    plansTodayProgress = plansProgress.length > 0
                        ? Math.round(plansProgress.reduce((sum, p) => sum + p, 0) / plansProgress.length)
                        : 0
                }
                
                // 2. Tính tiến độ từ Personal Goals
                const goalsTodayProgress = await personalGoalsService.calculateTodayCompletion(uid)
                
                // 3. Kết hợp cả hai: Tính trung bình có trọng số
                // Nếu có cả plans và goals, tính trung bình
                // Nếu chỉ có một loại, dùng loại đó
                let combinedProgress = 0
                if (activePlansData.length > 0 && goalsTodayProgress > 0) {
                    // Có cả plans và goals: tính trung bình
                    combinedProgress = Math.round((plansTodayProgress + goalsTodayProgress) / 2)
                } else if (activePlansData.length > 0) {
                    // Chỉ có plans
                    combinedProgress = plansTodayProgress
                } else {
                    // Chỉ có goals hoặc không có gì
                    combinedProgress = goalsTodayProgress
                }
                
                setTodayGoalPercent(combinedProgress)
                
                // Tạo message động dựa trên tiến độ
                if (combinedProgress === 0) {
                    setGoalMessage('Bắt đầu hành trình của bạn hôm nay! 🚀')
                } else if (combinedProgress < 30) {
                    setGoalMessage('Bạn đang trên đúng hướng! 💪')
                } else if (combinedProgress < 60) {
                    setGoalMessage('Tiếp tục phát huy! 🔥')
                } else if (combinedProgress < 90) {
                    setGoalMessage('Bạn đang hoàn thành tốt! ⭐')
                } else if (combinedProgress < 100) {
                    setGoalMessage('Sắp hoàn thành rồi! 🎯')
                } else {
                    setGoalMessage('Xuất sắc! Bạn đã hoàn thành mục tiêu! 🏆')
                }
            } catch (error) {
                console.error('Error fetching user data:', error)
            }
        }
        
        fetchData()
    }, [uid])

    // Calculate today's stats
    const todayDistance = todaySessions
        .filter(s => typeof s.distance === 'number')
        .reduce((sum, s) => sum + (s.distance || 0), 0)
        .toFixed(0)
    const todaySteps = todaySessions
        .reduce((sum, s: any) => {
            const hasSteps = typeof s.steps === 'number' && !isNaN(s.steps)
            const steps = hasSteps ? s.steps : Math.round((s.distance || 0) * 1300)
            return sum + (steps || 0)
        }, 0)

    // Weekly progress percentage (fallback)
    const weeklyPercent = userStats?.weeklyPercentage || 0

    // Tổng calo và thời gian từ báo cáo (user_stats) nếu có, fallback về hôm nay
    const totalCaloriesFromReport =
        (userStats?.totalCalories as number | undefined) ??
        (userStats?.totalCaloriesBurned as number | undefined) ??
        (userStats?.overallCalories as number | undefined) ??
        0

    const rawTotalDurationFromReport =
        (userStats?.totalDuration as number | undefined) ??
        (userStats?.totalMinutes as number | undefined) ??
        (userStats?.overallMinutes as number | undefined) ??
        0

    // Chuẩn hoá sang phút (nếu value có vẻ là giây thì chia 60)
    const totalDurationFromReportMinutes =
        rawTotalDurationFromReport > 0 && rawTotalDurationFromReport < 10000
            ? rawTotalDurationFromReport
            : Math.round(rawTotalDurationFromReport / 60)

    // Tổng thời gian tuần hiện tại tính trực tiếp từ activityLogs (giống tab Báo cáo)
    const totalWeeklyMinutesFromLogs = useMemo(() => {
        if (!activityLogs || activityLogs.length === 0) return 0

        const now = new Date()
        const weekday = (now.getDay() + 6) % 7 // Monday = 0
        const weekStart = new Date(now)
        weekStart.setDate(now.getDate() - weekday)
        weekStart.setHours(0, 0, 0, 0)
        const weekEnd = new Date(weekStart)
        weekEnd.setDate(weekStart.getDate() + 6)
        weekEnd.setHours(23, 59, 59, 999)

        const startMs = weekStart.getTime()
        const endMs = weekEnd.getTime()

        const total = activityLogs.reduce((sum: number, log: any) => {
            if (!log.date) return sum
            const time = new Date(log.date).getTime()
            if (time < startMs || time > endMs) return sum

            const raw = Number(log.duration || 0)
            if (!Number.isFinite(raw) || raw <= 0) return sum

            // Nếu duration có vẻ là giây (rất lớn) thì quy đổi sang phút
            const minutes = raw > 0 && raw < 10000 ? raw : raw / 60
            return sum + minutes
        }, 0)

        return Math.round(total)
    }, [activityLogs])

    const displayTotalCalories =
        totalCaloriesFromReport > 0 ? Math.round(totalCaloriesFromReport) : todayCaloriesBurned

    // Thời gian hiển thị ưu tiên:
    // 1) Tổng thời gian tuần từ activityLogs (đồng bộ tab Báo cáo)
    // 2) Fallback: tổng thời gian từ user_stats (nếu có)
    // 3) Fallback cuối: thời gian tập trong ngày hôm nay
    const displayTotalDuration =
        totalWeeklyMinutesFromLogs > 0
            ? totalWeeklyMinutesFromLogs
            : totalDurationFromReportMinutes > 0
                ? Math.round(totalDurationFromReportMinutes)
                : todayDuration

    const quick = [
        { icon: <DirectionsRunIcon />, label: 'Chạy bộ', route: '/run' },
        { icon: <SelfImprovementIcon />, label: 'Thiền', route: '/meditation' },
       // { icon: <FitnessCenterIcon />, label: 'Tập luyện', route: '/workout' },
        { icon: <RestaurantIcon />, label: 'Chế độ ăn', route: '/nutrition' },
        { icon: <LeaderboardIcon />, label: 'Xếp hạng', route: '/ranking' },
        { icon: <CalendarMonthIcon />, label: 'Lịch', route: '/calendar' },
    ]

    return (
        <div className="space-y-3">
            <ProgressRing percent={todayGoalPercent || weeklyPercent} message={goalMessage} />
            <div className="grid grid-cols-2 gap-3">
                <MiniCard title="Số bước" value={String(Math.max(0, Math.round(todaySteps)))} icon="👣" />
                <MiniCard title="Quãng đường" value={`${Math.round(parseFloat(todayDistance)).toString()} km`} icon="🏃" />
                <MiniCard title="Calo tiêu thụ" value={`${displayTotalCalories} kcal`} icon="🔥" />
                <MiniCard title="Thời gian" value={`${displayTotalDuration} phút`} icon="⏱️" />
            </div>
            <Stack direction="row" alignItems="center" justifyContent="space-between">
                <Typography variant="subtitle2" color="text.secondary">Tiện ích mở rộng</Typography>
                <Button size="small" variant="outlined" onClick={onToggleUtilities} sx={{ textTransform: 'none', borderColor: 'rgba(255,255,255,0.16)' }}>
                    {showUtilities ? 'Thu gọn' : 'Hiện tiện ích'}
                </Button>
            </Stack>
            <Collapse in={showUtilities} timeout={200} unmountOnExit>
                <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: 'repeat(4, 1fr)' }}>
                    {quick.map((q) => (
                        <Box
                            key={q.label}
                            onClick={() => { 
                              if (q.route) {
                                if (q.label === 'Lịch') {
                                  navigate(q.route, { state: { from: 'home' } })
                                } else if (q.label === 'Xếp hạng') {
                                  navigate(q.route, { state: { from: 'home' } })
                                } else if (q.label === 'Chế độ ăn') {
                                  navigate(q.route, { state: { from: 'home' } })
                                } else {
                                  navigate(q.route)
                                }
                              }
                            }}
                            className="rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 transition"
                            sx={{ cursor: 'pointer' }}
                        >
                            <Stack alignItems="center" justifyContent="center" spacing={0.75} sx={{ py: 2.5 }}>
                                <Box sx={{ color: 'rgba(255,255,255,0.9)' }}>{q.icon}</Box>
                                <Typography variant="caption" align="center" sx={{ lineHeight: 1.1 }}>{q.label}</Typography>
                            </Stack>
                        </Box>
                    ))}
                </Box>
            </Collapse>
            <QuickStart navigate={navigate} />
            <NextSchedule userStats={userStats} activePlans={activePlans} />
        </div>
    )
}



