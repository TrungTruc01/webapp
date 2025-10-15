import { MeditationChart } from '../components/MeditationChart'

const week = [
  { name: 'T2', value: 120 }, { name: 'T3', value: 140 }, { name: 'T4', value: 100 }, { name: 'T5', value: 160 }, { name: 'T6', value: 90 }, { name: 'T7', value: 130 }, { name: 'CN', value: 180 },
]
const streaks = [ 'Nguyễn A – 42 ngày', 'Trần B – 31 ngày', 'Lê C – 25 ngày' ]

export default function Meditation() {
  return (
    <div className="space-y-4">
      <div className="tz-card p-4">
        <div className="text-sm text-white/70 mb-2">Tổng thời gian thiền (phút) trong tuần</div>
        <MeditationChart data={week} />
      </div>
      <div className="tz-card p-4">
        <div className="text-sm text-white/70 mb-2">Người dùng có streak dài nhất</div>
        <ul className="text-sm space-y-1">
          {streaks.map((s) => (<li key={s}>• {s}</li>))}
        </ul>
      </div>
      <div className="tz-card p-4">
        <div className="text-sm text-white/70 mb-1">Gợi ý</div>
        <div className="text-sm">Gửi thông báo khuyến khích thiền mỗi tối lúc 21:00.</div>
      </div>
    </div>
  )
}


