import { useState } from 'react'
import { LineMini, BarMini } from '../components/Chart'

const gen = (n: number) => Array.from({ length: n }).map((_, i) => ({ name: String(i + 1), value: Math.round(20 + Math.random() * 40) }))

export default function Reports() {
  const [range, setRange] = useState<'today' | 'week' | 'month'>('week')
  const data = gen(range === 'today' ? 8 : range === 'week' ? 7 : 30)
  return (
    <div className="space-y-4">
      <div className="tz-card p-4 flex items-center justify-between">
        <div className="text-sm text-white/70">Bộ lọc thời gian</div>
        <div className="flex items-center gap-2">
          {['today','week','month'].map((k) => (
            <button key={k} onClick={() => setRange(k as any)} className={`px-3 py-1.5 rounded-lg text-sm ${range===k?'bg-white/15':'bg-white/5 hover:bg-white/10'}`}>
              {k==='today'?'Hôm nay':k==='week'?'Tuần này':'Tháng này'}
            </button>
          ))}
          <button className="ml-2 px-3 py-1.5 rounded-lg text-sm bg-tz-green hover:bg-emerald-600 font-semibold">Xuất PDF</button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="tz-card p-4">
          <div className="text-sm text-white/70 mb-2">Bước</div>
          <LineMini data={data} />
        </div>
        <div className="tz-card p-4">
          <div className="text-sm text-white/70 mb-2">Calo</div>
          <BarMini data={data} />
        </div>
        <div className="tz-card p-4">
          <div className="text-sm text-white/70 mb-2">Quãng đường</div>
          <LineMini data={data} color="#FF6B35" />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="tz-card p-4">
          <div className="text-xs text-white/60">Calo/ngày</div>
          <div className="text-2xl font-bold">512 kcal</div>
        </div>
        <div className="tz-card p-4">
          <div className="text-xs text-white/60">Thời gian luyện tập TB</div>
          <div className="text-2xl font-bold">36 phút</div>
        </div>
        <div className="tz-card p-4">
          <div className="text-xs text-white/60">Số ngày đạt mục tiêu</div>
          <div className="text-2xl font-bold">18 ngày</div>
        </div>
      </div>
    </div>
  )
}


