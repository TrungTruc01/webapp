import { ResponsiveContainer, LineChart, Line, XAxis, YAxis } from 'recharts'

const week = [
  { d: 'T2', v: 32 }, { d: 'T3', v: 41 }, { d: 'T4', v: 28 }, { d: 'T5', v: 36 }, { d: 'T6', v: 48 }, { d: 'T7', v: 52 }, { d: 'CN', v: 40 },
]

export function InsightsPanel() {
  return (
    <aside className="hidden xl:block w-80 shrink-0">
      <div className="sticky top-4 space-y-4">
        <div className="tz-card p-4">
          <div className="text-sm text-white/70">Mục tiêu hôm nay</div>
          <div className="mt-2 flex items-end gap-2">
            <div className="text-3xl font-extrabold text-tz-green">72%</div>
            <div className="text-white/60 text-sm">Hoàn thành</div>
          </div>
        </div>

        <div className="tz-card p-4">
          <div className="text-sm text-white/70 mb-2">Xu hướng tuần</div>
          <div className="h-24">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={week} margin={{ top: 2, right: 6, left: 0, bottom: 0 }}>
                <XAxis dataKey="d" hide />
                <YAxis hide domain={[0, 'dataMax + 10']} />
                <Line type="monotone" dataKey="v" stroke="#16a34a" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="tz-card p-4">
          <div className="text-sm text-white/70 mb-1">Thông báo</div>
          <ul className="text-sm space-y-1">
            <li className="text-white/80">• Bạn còn 1.200 bước để đạt mục tiêu</li>
            <li className="text-white/80">• 18:30 – Chạy nhẹ 3km</li>
          </ul>
        </div>

        <div className="tz-card p-4">
          <div className="text-sm text-white/70 mb-2">Quá trình</div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div>
              <div className="text-lg font-bold">6,532</div>
              <div className="text-xs text-white/60">bước</div>
            </div>
            <div>
              <div className="text-lg font-bold">4.2</div>
              <div className="text-xs text-white/60">km</div>
            </div>
            <div>
              <div className="text-lg font-bold">312</div>
              <div className="text-xs text-white/60">kcal</div>
            </div>
          </div>
        </div>
      </div>
    </aside>
  )
}


