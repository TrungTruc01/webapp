import { Pie, PieChart, Cell } from 'recharts'
import { Box, Button, Collapse, Stack, Typography } from '@mui/material'
import DirectionsRunIcon from '@mui/icons-material/DirectionsRun'
import SelfImprovementIcon from '@mui/icons-material/SelfImprovement'
import FitnessCenterIcon from '@mui/icons-material/FitnessCenter'
import RestaurantIcon from '@mui/icons-material/Restaurant'
import LeaderboardIcon from '@mui/icons-material/Leaderboard'
import WatchIcon from '@mui/icons-material/Watch'
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth'
import { useNavigate } from 'react-router-dom'

const RING_COLORS = ['#16a34a', 'rgba(255,255,255,0.08)']

function ProgressRing({ percent }: { percent: number }) {
    const data = [{ value: percent }, { value: 100 - percent }]
    return (
        <div className="tz-card p-4">
            <div className="flex items-center gap-4">
                <PieChart width={72} height={72}>
                    <Pie data={data} dataKey="value" startAngle={90} endAngle={-270} innerRadius={22} outerRadius={34} stroke="none">
                        {data.map((_, i) => (
                            <Cell key={i} fill={RING_COLORS[i]} />
                        ))}
                    </Pie>
                </PieChart>
                <div>
                    <div className="text-2xl font-extrabold text-tz-green leading-none">{percent}%</div>
                    <div className="text-xs text-white/60">Mục tiêu hôm nay</div>
                </div>
            </div>
        </div>
    )
}

function MiniCard({ title, value, icon }: { title: string; value: string; icon: string }) {
    return (
        <div className="tz-card p-3">
            <div className="flex items-center justify-between">
                <div>
                    <div className="text-[11px] text-white/60">{title}</div>
                    <div className="text-lg font-bold">{value}</div>
                </div>
                <div className="text-xl">{icon}</div>
            </div>
        </div>
    )
}

function QuickStart() {
    return (
        <div className="tz-card p-3">
            <div className="text-sm text-white/70 mb-2">Bắt đầu nhanh</div>
            <div className="grid grid-cols-3 gap-2 text-center">
                <button className="bg-tz-green/90 hover:bg-emerald-600 text-white text-xs font-medium px-3 py-2 rounded-md col-span-3">Bắt đầu Hoạt động</button>
                <button className="bg-white/5 hover:bg-white/10 rounded-md px-3 py-2 text-xs">🏃 Chạy</button>
                <button className="bg-white/5 hover:bg-white/10 rounded-md px-3 py-2 text-xs">🧘 Thiền</button>
                <button className="bg-white/5 hover:bg-white/10 rounded-md px-3 py-2 text-xs">🏋️ Tập</button>
            </div>
        </div>
    )
}

function NextSchedule() {
    return (
        <div className="tz-card p-3">
            <div className="text-sm text-white/70 mb-1">Lịch tập nhanh</div>
            <div className="text-sm">Tối nay 18:30 – Chạy nhẹ 3km 🏃</div>
        </div>
    )
}

function AIHint() {
    return (
        <div className="tz-card p-3">
            <div className="text-sm text-white/70 mb-1">Gợi ý cá nhân</div>
            <div className="text-sm">Bạn còn thiếu 1.200 bước để hoàn thành mục tiêu hôm nay 🎯</div>
        </div>
    )
}

function MiniChallenge() {
    return (
        <div className="tz-card p-3">
            <div className="text-sm text-white/70 mb-1">Mini Challenge</div>
            <div className="text-sm">Thiền 20 phút không gián đoạn hôm nay 🧘</div>
        </div>
    )
}

type DashProps = { showUtilities: boolean; onToggleUtilities: () => void }

export function Dash({ showUtilities, onToggleUtilities }: DashProps) {
    const navigate = useNavigate()
    const quick = [
        { icon: <DirectionsRunIcon />, label: 'Chạy bộ', route: '/run' },
        { icon: <SelfImprovementIcon />, label: 'Thiền', route: '/meditation' },
        { icon: <FitnessCenterIcon />, label: 'Tập luyện', route: '/workout' },
        { icon: <RestaurantIcon />, label: 'Chế độ ăn', route: '/nutrition' },
        { icon: <LeaderboardIcon />, label: 'Xếp hạng', route: '/ranking' },
        { icon: <WatchIcon />, label: 'Smartwatch', route: '/smartwatch' },
        { icon: <CalendarMonthIcon />, label: 'Lịch', route: '/calendar' },
    ]

    return (
        <div className="space-y-3">
            <ProgressRing percent={70} />
            <div className="grid grid-cols-2 gap-3">
                <MiniCard title="Số bước" value="6,532" icon="👣" />
                <MiniCard title="Quãng đường" value="4.2 km" icon="🏃" />
                <MiniCard title="Calo" value="312 kcal" icon="🔥" />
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
            <NextSchedule />
            <AIHint />
            <MiniChallenge />
        </div>
    )
}



