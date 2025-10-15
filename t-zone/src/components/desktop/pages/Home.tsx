import { DashboardCard } from '../components/DashboardCard'
import { ProgressRing } from '../components/Chart'
import { mockWorkout } from '../../../types/mock'

export default function Home() {
  const steps = mockWorkout.steps.toLocaleString('vi-VN')
  return (
    <div className="space-y-4">
      <div className="tz-card p-5 bg-gradient-to-r from-[#ff6a00]/10 to-[#1e3a8a]/10 border-white/10">
        <div className="flex items-center justify-between gap-6">
          <div>
            <div className="text-sm text-white/70">Mục tiêu hôm nay</div>
            <div className="text-3xl font-extrabold">72% hoàn thành</div>
          </div>
          <ProgressRing percent={72} />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        <DashboardCard title="Số bước hôm nay" value={`${steps} bước`} icon="👣" />
        <DashboardCard title="Quãng đường" value={`${mockWorkout.distanceKm} km`} icon="🏃" />
        <DashboardCard title="Calo" value={`${mockWorkout.calories} kcal`} icon="🔥" />
        <DashboardCard title="Nhịp tim trung bình" value={`82 bpm`} icon="❤️" />
        <DashboardCard title="Thời gian thiền" value={`25 phút`} icon="🧘" />
        <DashboardCard title="Giấc ngủ" value={`7h 20p`} icon="😴" />
      </div>

      <div className="tz-card p-5">
        <div className="text-sm text-white/70 mb-2">Thử thách tuần này</div>
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="text-base font-semibold">Chạy 10Km để nhận huy hiệu vàng</div>
            <div className="text-sm text-white/60">Tiến độ: 6.5/10 Km</div>
          </div>
          <button className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-sm">Tham gia</button>
        </div>
      </div>
    </div>
  )
}


