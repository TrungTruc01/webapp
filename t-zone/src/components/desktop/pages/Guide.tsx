export default function Guide() {
  const topics = [
    { title: 'Bắt đầu với T‑Zone', desc: 'Thiết lập hồ sơ, mục tiêu và kết nối thiết bị.' },
    { title: 'Theo dõi chạy bộ', desc: 'Cách bật theo dõi GPS và lưu hoạt động.' },
    { title: 'Chế độ ăn thông minh', desc: 'Ghi bữa ăn và theo dõi macro hằng ngày.' },
    { title: 'Thiền mỗi ngày', desc: 'Lập thói quen thiền 10 phút.' },
  ]
  return (
    <div className="space-y-4">
      <div className="tz-card p-4">
        <div className="text-sm text-white/70 mb-2">Hướng dẫn sử dụng</div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {topics.map((t) => (
            <div key={t.title} className="tz-card p-4">
              <div className="font-semibold">{t.title}</div>
              <div className="text-sm text-white/70">{t.desc}</div>
              <button className="mt-3 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-sm">Xem chi tiết</button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}


