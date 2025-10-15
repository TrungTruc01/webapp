export default function Support() {
  return (
    <div className="space-y-4">
      <div className="tz-card p-4">
        <div className="text-sm text-white/70 mb-2">Hỗ trợ</div>
        <div className="text-sm">Nếu bạn gặp vấn đề, vui lòng mô tả chi tiết và gửi yêu cầu.</div>
        <div className="mt-3 space-y-2">
          <input className="w-full bg-white/5 rounded-lg px-3 py-2 outline-none placeholder-white/40 text-sm" placeholder="Tiêu đề" />
          <textarea className="w-full bg-white/5 rounded-lg px-3 py-2 outline-none placeholder-white/40 text-sm h-32" placeholder="Mô tả" />
          <div className="flex items-center justify-end">
            <button className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-sm">Gửi</button>
          </div>
        </div>
      </div>
      <div className="tz-card p-4">
        <div className="text-sm text-white/70 mb-2">Câu hỏi thường gặp</div>
        <ul className="text-sm space-y-1">
          <li>• Làm sao để kết nối smartwatch?</li>
          <li>• Không ghi nhận bước chân, xử lý thế nào?</li>
          <li>• Cách đồng bộ dữ liệu sang thiết bị mới?</li>
        </ul>
      </div>
    </div>
  )
}


