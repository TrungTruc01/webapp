import { mockWorkout } from '../../types/mock'

function Card({ title, value, icon }: { title: string; value: string; icon: string }) {
  return (
    <div className="tz-card p-4">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-xs text-white/60">{title}</div>
          <div className="text-2xl font-bold">{value}</div>
        </div>
        <div className="text-2xl">{icon}</div>
      </div>
    </div>
  )
}

export function DashboardHome() {
  const steps = mockWorkout.steps.toLocaleString('vi-VN')
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        <Card title="Số bước hôm nay" value={`${steps} bước`} icon="👣" />
        <Card title="Quãng đường" value={`${mockWorkout.distanceKm} km`} icon="🏃" />
        <Card title="Calo" value={`${mockWorkout.calories} kcal`} icon="🔥" />
        <Card title="Nhịp tim" value={`82 bpm`} icon="❤️" />
        <Card title="Thời gian thiền" value={`25 phút`} icon="🧘" />
        <Card title="Giấc ngủ" value={`7h 20p`} icon="😴" />
      </div>

      <div className="tz-card p-5 bg-gradient-to-r from-[#ff6a00]/10 to-[#1e3a8a]/10 border-white/10">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm text-white/70">Mục tiêu bước hôm nay</div>
            <div className="text-3xl font-extrabold">8,000</div>
          </div>
          <button className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-sm">Cập nhật mục tiêu</button>
        </div>
      </div>
    </div>
  )
}


