type Activity = {
  id: string
  user: string
  date: string
  type: string
  duration: string
  calories: number
  distance?: number
}

export function ActivityTable({ rows }: { rows: Activity[] }) {
  return (
    <div className="tz-card p-0 overflow-hidden">
      <div className="px-4 py-3 border-b border-white/10 flex items-center gap-2">
        <input className="bg-white/5 rounded-lg px-3 py-1.5 outline-none placeholder-white/40 text-sm flex-1" placeholder="Tìm hoạt động…" />
        <button className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-sm">Lọc</button>
      </div>
      <div className="divide-y divide-white/5 text-sm">
        <div className="px-4 py-2 grid grid-cols-6 text-white/60">
          <div>Người dùng</div>
          <div>Ngày</div>
          <div>Loại</div>
          <div>Thời gian</div>
          <div>Calo</div>
          <div>Quãng đường</div>
        </div>
        {rows.map((a) => (
          <div key={a.id} className="px-4 py-3 grid grid-cols-6 items-center">
            <div className="truncate">{a.user}</div>
            <div>{a.date}</div>
            <div>{a.type}</div>
            <div>{a.duration}</div>
            <div>{a.calories}</div>
            <div>{a.distance ? `${a.distance} km` : '-'}</div>
          </div>
        ))}
      </div>
    </div>
  )
}


