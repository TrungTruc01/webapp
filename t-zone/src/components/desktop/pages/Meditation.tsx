import { BarMini } from '../components/Chart'

const week = [
  { name: 'T2', value: 5 }, { name: 'T3', value: 12 }, { name: 'T4', value: 8 }, { name: 'T5', value: 0 }, { name: 'T6', value: 10 }, { name: 'T7', value: 6 }, { name: 'CN', value: 14 },
]

export default function Meditation() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="tz-card p-4">
          <div className="text-xs text-white/60">Tổng thời gian hôm nay</div>
          <div className="text-2xl font-bold">18 phút</div>
        </div>
        <div className="tz-card p-4">
          <div className="text-xs text-white/60">Mục tiêu ngày</div>
          <div className="text-2xl font-bold">10 phút</div>
        </div>
        <div className="tz-card p-4">
          <div className="text-xs text-white/60">Chuỗi ngày liên tiếp</div>
          <div className="text-2xl font-bold">4 ngày</div>
        </div>
      </div>

      <div className="tz-card p-4">
        <div className="text-sm text-white/70 mb-2">Phút thiền 7 ngày</div>
        <BarMini data={week} />
      </div>

      <div className="tz-card p-4">
        <div className="text-sm text-white/70 mb-1">Lời nhắc</div>
        <div className="text-sm">Hít thở sâu, thư giãn trong 3 phút.</div>
      </div>
    </div>
  )
}


