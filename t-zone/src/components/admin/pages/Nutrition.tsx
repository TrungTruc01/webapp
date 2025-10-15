import { NutritionChart } from '../components/NutritionChart'

const macros = [ { name: 'Carb', value: 52 }, { name: 'Protein', value: 28 }, { name: 'Fat', value: 20 } ]
const COLORS = ['#60A5FA','#34D399','#FBBF24']
const popular = ['Cơm gà', 'Bún bò', 'Bánh mì trứng', 'Salad cá hồi', 'Yến mạch sữa']
const topHighCal = [ { name: 'Bánh mì thịt', kcal: 520 }, { name: 'Cơm sườn', kcal: 680 }, { name: 'Pizza', kcal: 740 }, { name: 'Xôi mặn', kcal: 620 }, { name: 'Gà rán', kcal: 560 } ]

export default function Nutrition() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="tz-card p-4 lg:col-span-2">
          <div className="text-sm text-white/70 mb-2">Tỉ lệ dinh dưỡng cộng đồng</div>
          <NutritionChart data={macros} colors={COLORS} />
        </div>
        <div className="tz-card p-4">
          <div className="text-sm text-white/70 mb-2">Calo nạp TB/người/ngày</div>
          <div className="text-3xl font-extrabold">1,820 kcal</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="tz-card p-4">
          <div className="text-sm text-white/70 mb-2">Món ăn phổ biến</div>
          <ul className="text-sm space-y-1">
            {popular.map((m) => (<li key={m}>• {m}</li>))}
          </ul>
        </div>
        <div className="tz-card p-4">
          <div className="text-sm text-white/70 mb-2">Top 5 món nhiều calo</div>
          <ul className="text-sm space-y-1">
            {topHighCal.map((t) => (<li key={t.name} className="flex items-center justify-between"><span>• {t.name}</span><span className="font-semibold">{t.kcal} kcal</span></li>))}
          </ul>
        </div>
      </div>
    </div>
  )
}


