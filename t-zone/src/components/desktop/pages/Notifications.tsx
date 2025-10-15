export default function Notifications() {
  const items = [
    { title: 'Hoàn thành 8,000 bước hôm nay! 🎉', time: '2 phút trước' },
    { title: 'Nhắc chạy 18:30 – Chạy nhẹ 3km', time: '1 giờ trước' },
    { title: 'Cập nhật ứng dụng, hiệu năng tốt hơn', time: 'Hôm qua' },
  ]
  return (
    <div className="space-y-4">
      <div className="tz-card p-4">
        <div className="text-sm text-white/70 mb-2">Thông báo</div>
        <div className="divide-y divide-white/5">
          {items.map((n) => (
            <div key={n.title} className="py-3 flex items-center justify-between">
              <div className="pr-4">
                <div className="font-medium">{n.title}</div>
                <div className="text-xs text-white/60">{n.time}</div>
              </div>
              <button className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-sm">Đánh dấu đã đọc</button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}


