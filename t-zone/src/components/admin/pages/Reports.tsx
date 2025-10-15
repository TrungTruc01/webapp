import { useState } from 'react'
import { LineArea, BarStack } from '../components/Chart'

const gen = (n: number) => Array.from({ length: n }).map((_, i) => ({ name: String(i + 1), value: Math.round(20 + Math.random() * 60) }))

export default function Reports() {
  const [range, setRange] = useState<'7'|'30'|'90'>('30')
  const current = gen(Number(range))
  const previous = gen(Number(range))
  return (
    <div className="space-y-4">
      <div className="tz-card p-4 flex items-center justify-between">
        <div className="text-sm text-white/70">Khoảng thời gian</div>
        <div className="flex items-center gap-2">
          {(['7','30','90'] as const).map((k) => (
            <button key={k} onClick={() => setRange(k)} className={`px-3 py-1.5 rounded-lg text-sm ${range===k?'bg-white/15':'bg-white/5 hover:bg-white/10'}`}>{k} ngày</button>
          ))}
          <button className="ml-2 px-3 py-1.5 rounded-lg text-sm bg-tz-green hover:bg-emerald-600 font-semibold">Xuất PDF</button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="tz-card p-4 lg:col-span-2">
          <div className="text-sm text-white/70 mb-2">So sánh: Tháng này vs tháng trước</div>
          <LineArea data={current} color="#1e3a8a" />
        </div>
        <div className="tz-card p-4">
          <div className="text-sm text-white/70 mb-2">Phân bố hoạt động</div>
          <BarStack data={current} color="#ff6a00" />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="tz-card p-4">
          <div className="text-xs text-white/60">Hiệu suất cộng đồng</div>
          <div className="text-2xl font-bold">76%</div>
        </div>
        <div className="tz-card p-4">
          <div className="text-xs text-white/60">Người dùng mới</div>
          <div className="text-2xl font-bold">+1,230</div>
        </div>
        <div className="tz-card p-4">
          <div className="text-xs text-white/60">Hoạt động ghi nhận</div>
          <div className="text-2xl font-bold">+5,430</div>
        </div>
      </div>
    </div>
  )
}


