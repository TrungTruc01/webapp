import { ActivityTable } from '../components/ActivityTable'
import { LineArea } from '../components/Chart'

const rows = Array.from({ length: 10 }).map((_, i) => ({
  id: String(i+1),
  user: `User ${i+1}`,
  date: `2025-10-${(i+10).toString().padStart(2,'0')}`,
  type: i % 2 ? 'Run' : 'Meditation',
  duration: i % 2 ? `${20 + i}:00` : `${5 + i} phút`,
  calories: 120 + i * 15,
  distance: i % 2 ? 2.5 + i * 0.3 : undefined,
}))

const series = Array.from({ length: 14 }).map((_, i) => ({ name: String(i+1), value: Math.round(20 + Math.random()*40) }))

export default function Activities() {
  return (
    <div className="space-y-4">
      <div className="tz-card p-4">
        <div className="text-sm text-white/70 mb-2">Xu hướng tổng thời gian tập luyện</div>
        <LineArea data={series} color="#16a34a" />
      </div>
      <ActivityTable rows={rows as any} />
    </div>
  )
}


