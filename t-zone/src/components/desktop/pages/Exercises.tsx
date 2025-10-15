export default function Exercises() {
  const items = [
    { name: 'Chống đẩy', kcal: 8, tag: 'Sức mạnh' },
    { name: 'Plank', kcal: 5, tag: 'Core' },
    { name: 'Squat', kcal: 7, tag: 'Chân' },
    { name: 'Burpee', kcal: 12, tag: 'Toàn thân' },
  ]
  return (
    <div className="space-y-4">
      <div className="tz-card p-4">
        <div className="text-sm text-white/70 mb-2">Bài tập gợi ý</div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {items.map((i) => (
            <div key={i.name} className="tz-card p-4">
              <div className="font-semibold">{i.name}</div>
              <div className="text-sm text-white/60">{i.tag} • {i.kcal} kcal/phút</div>
              <button className="mt-3 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-sm">Thêm vào kế hoạch</button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}


