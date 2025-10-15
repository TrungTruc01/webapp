export default function Settings() {
  return (
    <div className="space-y-4">
      <div className="tz-card p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <div className="text-sm text-white/70 mb-2">Firebase API Keys</div>
          <input className="w-full bg-white/5 rounded-lg px-3 py-2 outline-none placeholder-white/40 text-sm" placeholder="apiKey" />
          <input className="mt-2 w-full bg-white/5 rounded-lg px-3 py-2 outline-none placeholder-white/40 text-sm" placeholder="projectId" />
        </div>
        <div>
          <div className="text-sm text-white/70 mb-2">MySQL API</div>
          <input className="w-full bg-white/5 rounded-lg px-3 py-2 outline-none placeholder-white/40 text-sm" placeholder="Base URL" />
        </div>
      </div>

      <div className="tz-card p-4">
        <div className="text-sm text-white/70 mb-2">Quyền truy cập</div>
        <div className="flex items-center gap-3 text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" defaultChecked /> Admin</label>
          <label className="flex items-center gap-2"><input type="checkbox" /> Coach</label>
          <label className="flex items-center gap-2"><input type="checkbox" /> Viewer</label>
        </div>
      </div>

      <div className="tz-card p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <div className="text-sm text-white/70 mb-2">Tổ chức</div>
          <input className="w-full bg-white/5 rounded-lg px-3 py-2 outline-none placeholder-white/40 text-sm" placeholder="Tên tổ chức" />
        </div>
        <div className="flex items-end justify-end">
          <button className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-sm">Lưu</button>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <button className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-sm">Đồng bộ ngay</button>
        <button className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-sm">Đăng xuất</button>
      </div>
    </div>
  )
}


