import { useEffect, useMemo, useState } from 'react'
import { collection, getDocs, query, setDoc, doc, serverTimestamp, updateDoc, deleteDoc } from 'firebase/firestore'
import { db, getFirebase } from '../../../lib/firebase'

type Exercise = {
  id: string
  name: string
  image?: string
  type?: string
  category?: string
  level?: string
  trainedCount?: number
  likedCount?: number
  updatedAt?: Date
}

type ExploreContent = {
  id: string
  title: string
  image?: string
  tag?: string
  category?: string
  visible?: boolean
  createdAt?: Date
  updatedAt?: Date
}

export default function ExploreAdmin() {
  const [loading, setLoading] = useState(true)
  const [exercises, setExercises] = useState<Exercise[]>([])
  const [meditations, setMeditations] = useState<Array<{ id: string; title: string; image?: string }>>([])
  const [runs, setRuns] = useState<Array<{ id: string; title: string; image?: string }>>([])
  const [contents, setContents] = useState<ExploreContent[]>([])
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState<Partial<ExploreContent>>({ title: '', image: '', tag: '', category: 'general', visible: true })

  // filters
  const [filterType, setFilterType] = useState<string>('all')
  const [filterLevel, setFilterLevel] = useState<string>('all')

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true)
        const { auth } = getFirebase()
        if (!auth.currentUser || auth.currentUser.isAnonymous) {
          setExercises([])
          setContents([])
          return
        }
        let exSnap, ctSnap, medSnap, runSnap
        try {
          ;[exSnap, medSnap, runSnap, ctSnap] = await Promise.all([
            getDocs(query(collection(db, 'exercises'))),
            getDocs(query(collection(db, 'meditations'))),
            getDocs(query(collection(db, 'run_activities'))),
            getDocs(query(collection(db, 'explore_content')))
          ])
          // Fallback: some datasets may live in alternate collections
          if (!medSnap || medSnap.empty) {
            try { medSnap = await getDocs(query(collection(db, 'meditation_sessions'))) } catch {}
          }
        } catch {
          setExercises([])
          setContents([])
          return
        }

        const normalizeDate = (v: any) => (v && typeof v.toDate === 'function') ? v.toDate() : (v instanceof Date ? v : undefined)

        const ex = exSnap.docs.map(d => {
          const data: any = d.data()
          return {
            id: d.id,
            name: String(data.name || data.title || 'Bài tập'),
            image: data.image || data.thumbnail || '',
            type: data.type || data.category || '',
            category: data.category || data.type || '',
            level: data.level || data.difficulty || '',
            trainedCount: typeof data.trainedCount === 'number' ? data.trainedCount : 0,
            likedCount: typeof data.likedCount === 'number' ? data.likedCount : 0,
            updatedAt: normalizeDate(data.updatedAt)
          } as Exercise
        })

        const ct = ctSnap.docs.map(d => {
          const data: any = d.data()
          return {
            id: d.id,
            title: String(data.title || 'Nội dung'),
            image: data.image || data.thumbnail || '',
            tag: data.tag || data.tags?.[0] || '',
            category: data.category || '',
            visible: data.visible !== false,
            createdAt: normalizeDate(data.createdAt),
            updatedAt: normalizeDate(data.updatedAt)
          } as ExploreContent
        })

        setExercises(ex)
        setMeditations(medSnap.docs.map(d => {
          const data: any = d.data()
          return { id: d.id, title: data.title || data.name || 'Phiên thiền', image: data.image || data.thumbnail || '' }
        }))
        setRuns(runSnap.docs.map(d => ({ id: d.id, title: (d.data() as any)?.username ? `${(d.data() as any)?.username} - ${Math.round(((d.data() as any)?.distance || 0))} km` : 'Chạy bộ', image: '' })))
        setContents(ct)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const popular = useMemo(() => {
    return exercises
      .filter(e => (filterType === 'all' || e.type === filterType) && (filterLevel === 'all' || e.level === filterLevel))
      .sort((a, b) => (b.trainedCount || 0) - (a.trainedCount || 0))
  }, [exercises, filterType, filterLevel])

  const favorites = useMemo(() => {
    return exercises
      .filter(e => (filterType === 'all' || e.type === filterType) && (filterLevel === 'all' || e.level === filterLevel))
      .sort((a, b) => (b.likedCount || 0) - (a.likedCount || 0))
  }, [exercises, filterType, filterLevel])

  const top5Popular = popular.slice(0, 5)
  const top5Favorites = favorites.slice(0, 5)

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">⚡ Quản trị Khám phá</h1>
          <p className="text-white/60 mt-1">Quản lý xu hướng và nội dung hiển thị cho người dùng</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setShowModal(true)} className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white">
            ➕ Thêm nội dung
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white outline-none"
        >
          <option value="all">Tất cả loại</option>
          {[...new Set(exercises.map(e => e.type).filter(Boolean))].map(t => (
            <option key={String(t)} value={String(t)}>{String(t)}</option>
          ))}
        </select>
        <select
          value={filterLevel}
          onChange={(e) => setFilterLevel(e.target.value)}
          className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white outline-none"
        >
          <option value="all">Tất cả cấp độ</option>
          {[...new Set(exercises.map(e => e.level).filter(Boolean))].map(l => (
            <option key={String(l)} value={String(l)}>{String(l)}</option>
          ))}
        </select>
        <div className="flex items-center gap-2 text-white/70">Tổng bài tập: <span className="text-white">{exercises.length}</span></div>
      </div>

      {/* Add Content Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl border border-white/10 w-full max-w-lg p-6 space-y-4">
            <div className="text-lg font-semibold text-white">Thêm nội dung Khám phá</div>
            <div className="grid grid-cols-1 gap-3">
              <input value={form.title || ''} onChange={(e)=>setForm({...form, title: e.target.value})} placeholder="Tiêu đề" className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white outline-none" />
              <input value={form.image || ''} onChange={(e)=>setForm({...form, image: e.target.value})} placeholder="Ảnh (URL)" className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white outline-none" />
            <div className="grid grid-cols-2 gap-3">
                <input value={form.tag || ''} onChange={(e)=>setForm({...form, tag: e.target.value})} placeholder="Tag" className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white outline-none" />
                <input value={form.category || ''} onChange={(e)=>setForm({...form, category: e.target.value})} placeholder="Danh mục" className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white outline-none" />
              </div>
            {/* Link nguồn: luyện tập / thiền / chạy bộ */}
            <div className="grid grid-cols-1 gap-2">
              <select onChange={(e)=>{
                const v = e.target.value
                if (v.startsWith('ex:')) {
                  const id = v.slice(3); const it = exercises.find(x=>x.id===id);
                  if (it) setForm(f=>({...f, title: it.name, image: it.image || '', tag: it.type || '', category: it.category || 'workout'}))
                } else if (v.startsWith('med:')) {
                  const id = v.slice(4); const it = meditations.find(x=>x.id===id);
                  if (it) setForm(f=>({...f, title: it.title, image: it.image || '', tag: 'meditation', category: 'meditation'}))
                } else if (v.startsWith('run:')) {
                  const id = v.slice(4); const it = runs.find(x=>x.id===id);
                  if (it) setForm(f=>({...f, title: it.title, image: '', tag: 'running', category: 'running'}))
                }
              }} className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white outline-none">
                <option value="">Chọn nhanh từ dữ liệu có sẵn…</option>
                <optgroup label="Bài tập (luyện tập)">
                  {exercises.map(e=> <option key={e.id} value={`ex:${e.id}`}>{e.name}</option>)}
                </optgroup>
                <optgroup label="Thiền">
                  {meditations.map(m=> <option key={m.id} value={`med:${m.id}`}>{m.title}</option>)}
                </optgroup>
                <optgroup label="Chạy bộ (hoạt động)">
                  {runs.map(r=> <option key={r.id} value={`run:${r.id}`}>{r.title}</option>)}
                </optgroup>
              </select>
            </div>
              <label className="flex items-center gap-2 text-white/80 text-sm">
                <input type="checkbox" checked={form.visible !== false} onChange={(e)=>setForm({...form, visible: e.target.checked})} />
                Hiển thị (public)
              </label>
            </div>
            <div className="flex gap-2 justify-end">
              <button onClick={()=>setShowModal(false)} className="px-4 py-2 rounded-lg bg-white/10 text-white">Hủy</button>
              <button
                onClick={async()=>{
                  try {
                    setLoading(true)
                    const { auth } = getFirebase()
                    if (!auth.currentUser || auth.currentUser.isAnonymous) {
                      alert('Bạn cần đăng nhập tài khoản admin để thêm nội dung')
                      return
                    }
                    if (!form.title) { alert('Vui lòng nhập tiêu đề'); return }
                    const id = `exp-${Date.now()}`
                    await setDoc(doc(db, 'explore_content', id), {
                      title: form.title || 'Nội dung',
                      image: form.image || '',
                      tag: form.tag || '',
                      category: form.category || 'general',
                      visible: form.visible !== false,
                      createdAt: serverTimestamp(),
                      updatedAt: serverTimestamp(),
                    }, { merge: true })
                    // reload
                    const ctSnap = await getDocs(query(collection(db, 'explore_content')))
                    const normalizeDate = (v: any) => (v && typeof v.toDate === 'function') ? v.toDate() : (v instanceof Date ? v : undefined)
                    setContents(ctSnap.docs.map(d => { const data: any = d.data(); return ({ id: d.id, title: data.title || 'Nội dung', image: data.image, tag: data.tag, category: data.category, visible: data.visible !== false, createdAt: normalizeDate(data.createdAt), updatedAt: normalizeDate(data.updatedAt) }) as ExploreContent }))
                    setShowModal(false)
                  } catch (e) {
                    console.warn('Add explore content failed:', e)
                    alert('Không thể thêm nội dung (kiểm tra quyền Firestore).')
                  } finally { setLoading(false) }
                }}
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white"
              >Lưu</button>
            </div>
          </div>
        </div>
      )}
      {/* Popular section */}
      <div className="tz-card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-white">🏋️ Bài tập phổ biến</h2>
          <span className="text-white/60">Top theo lượt tập</span>
        </div>

        {/* Top5 Chart placeholder */}
        <div className="grid grid-cols-5 gap-3">
          {top5Popular.map((e, idx) => (
            <div key={e.id} className="bg-white/5 border border-white/10 rounded-lg p-3 text-center">
              <div className="text-white text-sm font-semibold truncate">{idx + 1}. {e.name}</div>
              <div className="text-green-400 text-sm">{e.trainedCount || 0} lượt tập</div>
            </div>
          ))}
          {top5Popular.length === 0 && (
            <div className="text-white/60 col-span-5">Chưa có dữ liệu</div>
          )}
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm text-white/90">
            <thead className="text-white/70">
              <tr>
                <th className="text-left py-2 pr-4">Ảnh</th>
                <th className="text-left py-2 pr-4">Tên</th>
                <th className="text-left py-2 pr-4">Lượt tập</th>
                <th className="text-left py-2 pr-4">Loại</th>
                <th className="text-left py-2 pr-4">Cấp độ</th>
                <th className="text-left py-2 pr-4">Cập nhật</th>
              </tr>
            </thead>
            <tbody>
              {popular.map(e => (
                <tr key={e.id} className="border-t border-white/10">
                  <td className="py-2 pr-4">
                    {e.image ? <img src={e.image} alt={e.name} className="w-12 h-12 object-cover rounded-md" /> : <div className="w-12 h-12 bg-white/10 rounded-md"></div>}
                  </td>
                  <td className="py-2 pr-4 font-semibold">{e.name}</td>
                  <td className="py-2 pr-4 text-green-400">{e.trainedCount || 0}</td>
                  <td className="py-2 pr-4">{e.type}</td>
                  <td className="py-2 pr-4">{e.level}</td>
                  <td className="py-2 pr-4">{e.updatedAt ? new Date(e.updatedAt).toLocaleDateString('vi-VN') : '-'}</td>
                </tr>
              ))}
              {popular.length === 0 && (
                <tr><td className="py-4 text-white/60" colSpan={6}>Không có dữ liệu</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Favorites section */}
      <div className="tz-card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-white">❤️ Được yêu thích nhiều</h2>
          <span className="text-white/60">Top theo lượt thích</span>
        </div>

        <div className="grid grid-cols-5 gap-3">
          {top5Favorites.map((e, idx) => (
            <div key={e.id} className="bg-white/5 border border-white/10 rounded-lg p-3 text-center">
              <div className="text-white text-sm font-semibold truncate">{idx + 1}. {e.name}</div>
              <div className="text-pink-400 text-sm">{e.likedCount || 0} lượt thích</div>
            </div>
          ))}
          {top5Favorites.length === 0 && (
            <div className="text-white/60 col-span-5">Chưa có dữ liệu</div>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-sm text-white/90">
            <thead className="text-white/70">
              <tr>
                <th className="text-left py-2 pr-4">Ảnh</th>
                <th className="text-left py-2 pr-4">Tên</th>
                <th className="text-left py-2 pr-4">Lượt thích</th>
                <th className="text-left py-2 pr-4">Loại</th>
                <th className="text-left py-2 pr-4">Cấp độ</th>
              </tr>
            </thead>
            <tbody>
              {favorites.map(e => (
                <tr key={e.id} className="border-t border-white/10">
                  <td className="py-2 pr-4">
                    {e.image ? <img src={e.image} alt={e.name} className="w-12 h-12 object-cover rounded-md" /> : <div className="w-12 h-12 bg-white/10 rounded-md"></div>}
                  </td>
                  <td className="py-2 pr-4 font-semibold">{e.name}</td>
                  <td className="py-2 pr-4 text-pink-400">{e.likedCount || 0}</td>
                  <td className="py-2 pr-4">{e.type}</td>
                  <td className="py-2 pr-4">{e.level}</td>
                </tr>
              ))}
              {favorites.length === 0 && (
                <tr><td className="py-4 text-white/60" colSpan={5}>Không có dữ liệu</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Manage Explore Content */}
      <div className="tz-card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-white">✏️ Quản lý nội dung Khám phá</h2>
          <button className="px-4 py-2 rounded-lg bg-blue-600 text-white">+ Thêm nội dung</button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {contents.map(c => (
            <div key={c.id} className="bg-white/5 border border-white/10 rounded-xl overflow-hidden">
              {c.image ? (
                <img src={c.image} alt={c.title} className="w-full h-36 object-cover" />
              ) : (
                <div className="w-full h-36 bg-white/10" />
              )}
              <div className="p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-white font-semibold truncate">{c.title}</h3>
                  <span className={`text-xs px-2 py-0.5 rounded ${c.visible ? 'bg-green-500/20 text-green-300' : 'bg-white/10 text-white/60'}`}>{c.visible ? 'Public' : 'Hidden'}</span>
                </div>
                <div className="text-white/60 text-sm">{c.tag || c.category}</div>
                <div className="flex gap-2 pt-1">
                  <button
                    onClick={()=>{ setForm({ id: c.id, title: c.title, image: c.image, tag: c.tag, category: c.category, visible: c.visible }); setShowModal(true) }}
                    className="px-3 py-1.5 text-sm rounded bg-blue-500/20 text-blue-300">✏️ Sửa</button>
                  <button
                    onClick={async()=>{
                      try { setLoading(true); await updateDoc(doc(db,'explore_content', c.id), { visible: !c.visible, updatedAt: serverTimestamp() });
                        setContents(prev=> prev.map(x=> x.id===c.id ? { ...x, visible: !c.visible } : x)) }
                      finally { setLoading(false) }
                    }}
                    className="px-3 py-1.5 text-sm rounded bg-white/10 text-white/70">👁️ Ẩn/Hiện</button>
                  <button
                    onClick={async()=>{ if (!confirm('Xóa nội dung này?')) return; try { setLoading(true); await deleteDoc(doc(db,'explore_content', c.id)); setContents(prev=>prev.filter(x=>x.id!==c.id)) } finally { setLoading(false) } }}
                    className="px-3 py-1.5 text-sm rounded bg-red-500/20 text-red-300">🗑️ Xóa</button>
                </div>
              </div>
            </div>
          ))}
          {contents.length === 0 && (
            <div className="text-white/60">Chưa có nội dung</div>
          )}
        </div>
      </div>

      {loading && (
        <div className="text-center py-10 text-white/60">Đang tải dữ liệu…</div>
      )}
    </div>
  )
}


