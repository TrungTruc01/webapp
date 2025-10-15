import { useState } from 'react'

export function SearchBar({ placeholder = 'Tìm bài tập, thử thách, bạn bè…' }: { placeholder?: string }) {
  const [q, setQ] = useState('')
  return (
    <div className="tz-card px-4 py-2 flex items-center gap-3">
      <span>🔍</span>
      <input
        className="bg-transparent outline-none flex-1 placeholder-white/40 text-sm"
        placeholder={placeholder}
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      {q && (
        <button className="text-white/60 text-sm hover:text-white/90" onClick={() => setQ('')}>Xóa</button>
      )}
    </div>
  )
}


