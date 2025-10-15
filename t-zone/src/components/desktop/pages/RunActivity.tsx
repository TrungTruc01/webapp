import { DashboardCard } from '../components/DashboardCard'
import { LineMini } from '../components/Chart'

const week = [
  { name: 'T2', value: 2.1 }, { name: 'T3', value: 0 }, { name: 'T4', value: 4.2 }, { name: 'T5', value: 3.0 }, { name: 'T6', value: 1.8 }, { name: 'T7', value: 2.7 }, { name: 'CN', value: 0 },
]

const recent = [
  { date: '14/10', duration: '42:30', pace: '5:40/km', distance: '7.5 km' },
  { date: '12/10', duration: '28:15', pace: '6:10/km', distance: '4.3 km' },
  { date: '10/10', duration: '18:45', pace: '5:20/km', distance: '3.2 km' },
]

export default function RunActivity() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <DashboardCard title="Mục tiêu tuần" value={`12/15 Km`} footer="Còn 3 Km nữa" />
        <DashboardCard title="Chạy gần nhất" value={`7.5 km`} footer="42:30 • 5:40/km" />
        <DashboardCard title="Tổng tháng này" value={`54.2 km`} />
      </div>

      <div className="tz-card p-4">
        <div className="text-sm text-white/70 mb-2">Quãng đường theo tuần</div>
        <LineMini data={week} />
      </div>

      <div className="tz-card p-0 overflow-hidden">
        <div className="px-4 py-3 border-b border-white/10 text-sm text-white/70">Lịch sử gần đây</div>
        <div className="divide-y divide-white/5">
          {recent.map((r, i) => (
            <div key={i} className="px-4 py-3 flex items-center justify-between text-sm">
              <div className="text-white/80 w-16">{r.date}</div>
              <div className="flex-1">{r.distance}</div>
              <div className="w-24 text-white/70">{r.duration}</div>
              <div className="w-24 text-white/70">{r.pace}</div>
              <button className="px-3 py-1 rounded-lg bg-white/5 hover:bg-white/10">Xem</button>
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button className="px-4 py-2 rounded-lg bg-tz-green hover:bg-emerald-600 text-sm font-semibold">Bắt đầu chạy</button>
        <button className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-sm">Xem bản đồ</button>
      </div>
    </div>
  )
}


