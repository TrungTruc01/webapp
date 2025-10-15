export function TopBar({ title }: { title?: string }) {
  return (
    <div className="tz-card p-3 flex items-center justify-between">
      <div className="text-lg font-semibold">{title}</div>
      <div className="flex items-center gap-2 text-sm">
        <input className="bg-white/5 rounded-lg px-3 py-1.5 outline-none placeholder-white/40" placeholder="Tìm kiếm…" />
        <button className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15">Làm mới</button>
      </div>
    </div>
  )
}


