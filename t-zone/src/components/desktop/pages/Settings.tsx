export default function Settings() {
  return (
    <div className="space-y-4">
      <div className="tz-card p-4">
        <div className="text-sm text-white/70 mb-2">Theme</div>
        <div className="flex items-center gap-2 text-sm">
          <button className="px-3 py-1.5 rounded-lg bg-tz-green hover:bg-emerald-600 font-semibold">Dark</button>
          <button className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10">Light</button>
        </div>
      </div>

      <div className="tz-card p-4">
        <div className="text-sm text-white/70 mb-2">Thông báo</div>
        <div className="flex items-center gap-3 text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" defaultChecked /> Đẩy (Push)</label>
          <label className="flex items-center gap-2"><input type="checkbox" defaultChecked /> Email</label>
          <label className="flex items-center gap-2"><input type="checkbox" /> SMS</label>
        </div>
      </div>

      <div className="tz-card p-4">
        <div className="text-sm text-white/70 mb-2">Smartwatch</div>
        <button className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-sm">Liên kết thiết bị</button>
      </div>

      <div className="tz-card p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <div className="text-sm text-white/70 mb-2">Đồng bộ dữ liệu</div>
          <button className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-sm">Đồng bộ với Firebase</button>
        </div>
        <div>
          <div className="text-sm text-white/70 mb-2">Backend MySQL</div>
          <button className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-sm">Kiểm tra kết nối API</button>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <div />
        <button className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-sm">Đăng xuất</button>
      </div>
    </div>
  )
}


