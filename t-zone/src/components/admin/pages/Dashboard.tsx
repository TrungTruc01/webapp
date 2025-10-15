import { StatCard } from '../components/StatCard'
import { LineArea, BarStack } from '../components/Chart'
import { NotificationPanel } from '../components/NotificationPanel'

const lineData = Array.from({ length: 12 }).map((_, i) => ({ name: `T${i+1}`, value: Math.round(20 + Math.random()*60) }))
const barData = Array.from({ length: 7 }).map((_, i) => ({ name: ['T2','T3','T4','T5','T6','T7','CN'][i], value: Math.round(20 + Math.random()*40) }))
const topUsers = [
  { name: 'Nguyễn A', level: 'Gold', score: 920 },
  { name: 'Trần B', level: 'Silver', score: 870 },
  { name: 'Lê C', level: 'Bronze', score: 790 },
]

export default function Dashboard() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatCard label="Tổng người dùng" value={12840} />
        <StatCard label="Thời gian luyện tập hôm nay" value={`1,245 phút`} />
        <StatCard label="Calo TB / ngày" value={`512 kcal`} />
        <StatCard label="Đang hoạt động" value={`1,203`} hint="Realtime" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="tz-card p-4 lg:col-span-2">
          <div className="text-sm text-white/70 mb-2">Xu hướng luyện tập theo tháng</div>
          <LineArea data={lineData} color="#1e3a8a" />
        </div>
        <div className="tz-card p-4">
          <div className="text-sm text-white/70 mb-2">Tổng phút tập luyện (tuần)</div>
          <BarStack data={barData} color="#ff6a00" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="tz-card p-4 lg:col-span-2">
          <div className="text-sm text-white/70 mb-2">Thống kê nhanh</div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <StatCard label="Chạy bộ" value={`+8%`} hint="tuần này" />
            <StatCard label="Dinh dưỡng" value={`-3%`} hint="calo nạp" />
            <StatCard label="Thiền" value={`+12%`} hint="thời gian" />
          </div>
        </div>
        <div className="tz-card p-4">
          <div className="text-sm text-white/70 mb-2">Top người dùng tích cực</div>
          <ul className="space-y-2 text-sm">
            {topUsers.map((u) => (
              <li key={u.name} className="flex items-center justify-between">
                <div className="truncate">{u.name} – <span className="text-white/60">{u.level}</span></div>
                <div className="font-semibold">{u.score}</div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <NotificationPanel items={[ 'Đồng bộ MySQL ↔ Firestore hoàn tất', 'Có bản cập nhật bảo mật', 'Lịch bảo trì 23:00-23:30' ]} />
    </div>
  )
}


