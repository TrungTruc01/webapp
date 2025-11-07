import { Pie, PieChart, Cell } from 'recharts'
import { Box, Button, Collapse, Stack, Typography } from '@mui/material'
import DirectionsRunIcon from '@mui/icons-material/DirectionsRun'
import SelfImprovementIcon from '@mui/icons-material/SelfImprovement'

import RestaurantIcon from '@mui/icons-material/Restaurant'
import LeaderboardIcon from '@mui/icons-material/Leaderboard'
import WatchIcon from '@mui/icons-material/Watch'
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth'
import { useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { collection, query, where, getDocs, doc, getDoc } from 'firebase/firestore'
import { db } from '../../lib/firebase'
import { useUserData } from '../../services/userData'

const RING_COLORS = ['#16a34a', 'rgba(255,255,255,0.08)']

function ProgressRing({ percent }: { percent: number }) {
    const data = [{ value: percent }, { value: 100 - percent }]
    return (
        <div className="tz-card-neon p-5">
            <div className="flex items-center gap-5">
                <div className="relative tz-progress-ring">
                    <PieChart width={90} height={90}>
                        <Pie data={data} dataKey="value" startAngle={90} endAngle={-270} innerRadius={28} outerRadius={42} stroke="none">
                            {data.map((_, i) => (
                                <Cell key={i} fill={RING_COLORS[i]} />
                            ))}
                        </Pie>
                    </PieChart>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <div className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-br from-emerald-400 to-teal-400">
                            {percent}%
                        </div>
                    </div>
                </div>
                <div className="flex-1">
                    <div className="text-lg font-bold text-white mb-1">Mục tiêu hôm nay</div>
                    <div className="text-sm text-white/70">Bạn đang hoàn thành tốt! 💪</div>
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
        <div className="tz-stat-card group cursor-pointer">
            <div className="flex-1">
                <div className="text-xs text-white/60 mb-1 font-medium">{title}</div>
                <div className="text-xl font-extrabold text-white group-hover:text-emerald-400 transition-colors">
                    {value}
                </div>
            </div>
            <div className="tz-stat-icon group-hover:scale-110 transition-transform">
                {icon}
            </div>
        </div>
    )
}

function QuickStart() {
    return (
        <div className="tz-card p-4">
            <div className="flex items-center justify-between mb-3">
                <div className="text-sm font-bold text-white">⚡ Bắt đầu nhanh</div>
                <div className="text-xs text-emerald-400 font-semibold">HOT</div>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
                <button className="btn-neon text-sm font-bold px-4 py-3 rounded-2xl col-span-3 hover:scale-[1.02] active:scale-[0.98] transition-transform">
                    Bắt đầu Hoạt động ▶
                </button>
                <button className="bg-gradient-to-br from-white/10 to-white/5 hover:from-white/15 hover:to-white/10 border border-white/10 rounded-2xl px-3 py-3 text-xs font-semibold transition-all hover:scale-105 active:scale-95">
                    🏃 Chạy
                </button>
                <button className="bg-gradient-to-br from-white/10 to-white/5 hover:from-white/15 hover:to-white/10 border border-white/10 rounded-2xl px-3 py-3 text-xs font-semibold transition-all hover:scale-105 active:scale-95">
                    🧘 Thiền
                </button>
                <button className="bg-gradient-to-br from-white/10 to-white/5 hover:from-white/15 hover:to-white/10 border border-white/10 rounded-2xl px-3 py-3 text-xs font-semibold transition-all hover:scale-105 active:scale-95">
                    🏋️ Tập
                </button>
            </div>
        </div>
    )
}

function NextSchedule({ userStats }: { userStats: any }) {
    const streak = userStats?.currentStreak || 0
    return (
        <div className="tz-card p-4 hover:scale-[1.01] transition-transform">
            <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-500/30 to-purple-500/20 flex items-center justify-center text-2xl border border-blue-400/30">
                    📅
                </div>
                <div className="flex-1">
                    <div className="text-xs text-white/60 font-semibold mb-1">LỊCH TẬP NHANH</div>
                    <div className="text-sm font-bold text-white">
                        {streak > 0 ? `🔥 ${streak} ngày liên tục - Giữ vững phong độ!` : 'Bắt đầu chuỗi ngày tập luyện của bạn!'}
                    </div>
                </div>
            </div>
        </div>
    )
}

function AIHint() {
    return (
        <div className="tz-card p-4 border-l-4 border-emerald-500 hover:scale-[1.01] transition-transform">
            <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500/30 to-teal-500/20 flex items-center justify-center text-2xl border border-emerald-400/30">
                    💡
                </div>
                <div className="flex-1">
                    <div className="text-xs text-emerald-400 font-bold mb-1">✨ GỢI Ý CÁ NHÂN</div>
                    <div className="text-sm font-semibold text-white">Bạn còn thiếu <span className="text-emerald-400">1.200 bước</span> để hoàn thành mục tiêu hôm nay 🎯</div>
                </div>
            </div>
        </div>
    )
}

function MiniChallenge() {
    return (
        <div className="tz-card p-4 bg-gradient-to-br from-orange-500/15 to-pink-500/10 border border-orange-400/30 hover:scale-[1.01] transition-transform">
            <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-orange-500/30 to-pink-500/20 flex items-center justify-center text-2xl border border-orange-400/30 tz-badge-glow">
                    🎯
                </div>
                <div className="flex-1">
                    <div className="text-xs text-orange-400 font-bold mb-1">🔥 MINI CHALLENGE</div>
                    <div className="text-sm font-bold text-white">Thiền 20 phút không gián đoạn hôm nay 🧘</div>
                </div>
            </div>
        </div>
    )
}

type DashProps = { showUtilities: boolean; onToggleUtilities: () => void }

export function Dash({ showUtilities, onToggleUtilities }: DashProps) {
    const navigate = useNavigate()
    const { uid } = useUserData()
    const [userStats, setUserStats] = useState<any>(null)
    const [todaySessions, setTodaySessions] = useState<any[]>([])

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
            } catch (error) {
                console.error('Error fetching user data:', error)
            }
        }
        
        fetchData()
    }, [uid])

    // Calculate today's stats
    const todayCalories = 0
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
    
    // Weekly progress percentage
    const weeklyPercent = userStats?.weeklyPercentage || 0

    const quick = [
        { icon: <DirectionsRunIcon />, label: 'Chạy bộ', route: '/run' },
        { icon: <SelfImprovementIcon />, label: 'Thiền', route: '/meditation' },
       // { icon: <FitnessCenterIcon />, label: 'Tập luyện', route: '/workout' },
        { icon: <RestaurantIcon />, label: 'Chế độ ăn', route: '/nutrition' },
        { icon: <LeaderboardIcon />, label: 'Xếp hạng', route: '/ranking' },
        { icon: <WatchIcon />, label: 'Smartwatch', route: '/smartwatch' },
        { icon: <CalendarMonthIcon />, label: 'Lịch', route: '/calendar' },
    ]

    return (
        <div className="space-y-3">
            <ProgressRing percent={weeklyPercent} />
            <div className="grid grid-cols-2 gap-3">
                <MiniCard title="Số bước" value={String(Math.max(0, Math.round(todaySteps)))} icon="👣" />
                <MiniCard title="Quãng đường" value={`${Math.round(parseFloat(todayDistance)).toString()} km`} icon="🏃" />
                <MiniCard title="Calo" value={`${todayCalories} kcal`} icon="🔥" />
                <MiniCard title="Nhịp tim" value="82 bpm" icon="❤️" />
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
                                } else if (q.label === 'Smartwatch') {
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
            <QuickStart />
            <NextSchedule userStats={userStats} />
            <AIHint />
            <MiniChallenge />
        </div>
    )
}



