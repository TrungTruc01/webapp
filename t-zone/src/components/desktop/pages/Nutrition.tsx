import { PieRatio } from '../components/Chart'

const macros = [
  { name: 'Carb', value: 50 },
  { name: 'Protein', value: 30 },
  { name: 'Fat', value: 20 },
]
const COLORS = ['#60A5FA','#34D399','#FBBF24']

const meals = [
  { name: 'Yến mạch + sữa chua', kcal: 320, time: '07:30' },
  { name: 'Ức gà + khoai lang', kcal: 540, time: '12:15' },
  { name: 'Salad cá hồi', kcal: 410, time: '19:00' },
]

export default function Nutrition() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="tz-card p-4">
          <div className="text-xs text-white/60">Tổng calo nạp hôm nay</div>
          <div className="text-2xl font-bold">1,270 kcal</div>
        </div>
        <div className="tz-card p-4">
          <div className="text-xs text-white/60">Tổng calo tiêu</div>
          <div className="text-2xl font-bold">680 kcal</div>
        </div>
        <div className="tz-card p-4">
          <div className="text-xs text-white/60">Cân bằng</div>
          <div className="text-2xl font-bold">+590 kcal</div>
        </div>
      </div>

      <div className="tz-card p-4">
        <div className="text-sm text-white/70 mb-2">Tỉ lệ dinh dưỡng</div>
        <PieRatio data={macros} colors={COLORS} />
      </div>

      <div className="tz-card p-0 overflow-hidden">
        <div className="px-4 py-3 border-b border-white/10 text-sm text-white/70">Bữa ăn hôm nay</div>
        <div className="divide-y divide-white/5">
          {meals.map((m) => (
            <div key={m.name} className="px-4 py-3 flex items-center justify-between text-sm">
              <div className="flex-1">{m.name}</div>
              <div className="w-24 text-white/70">{m.kcal} kcal</div>
              <div className="w-20 text-white/70">{m.time}</div>
              <button className="px-3 py-1 rounded-lg bg-white/5 hover:bg-white/10">Sửa</button>
            </div>
          ))}
        </div>
      </div>

      <div className="tz-card p-4">
        <div className="text-sm text-white/70 mb-2">Gợi ý theo mục tiêu</div>
        <div className="text-sm">Tập trung Protein nạc và Carb phức hợp để hỗ trợ tăng cơ.</div>
      </div>
    </div>
  )
}


