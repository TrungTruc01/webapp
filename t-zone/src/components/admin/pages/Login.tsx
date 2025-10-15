import { useState } from 'react'
import { getFirebase } from '../../../lib/firebase'
import { signInWithCustomToken } from 'firebase/auth'
import { useNavigate } from 'react-router-dom'

export default function AdminLogin() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      // Call backend to verify password (server) and return Firebase custom token
      const res = await fetch('/api/auth/admin-password-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      })
      if (!res.ok) throw new Error('Đăng nhập admin thất bại')
      const { token } = await res.json()
      const { auth } = getFirebase()
      await signInWithCustomToken(auth, token)
      navigate('/admin', { replace: true })
    } catch (e: any) {
      setError(e?.message || 'Đăng nhập thất bại')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-[70vh] grid place-items-center">
      <form onSubmit={onSubmit} className="w-full max-w-sm tz-card p-6">
        <div className="text-center text-2xl font-extrabold bg-gradient-to-r from-[#ff6a00] to-[#1e3a8a] bg-clip-text text-transparent">T‑Zone Admin</div>
        <div className="mt-4 space-y-3">
          <input value={email} onChange={(e)=>setEmail(e.target.value)} className="w-full bg-white/5 rounded-lg px-3 py-2 outline-none placeholder-white/40 text-sm" placeholder="Email" />
          <input value={password} onChange={(e)=>setPassword(e.target.value)} type="password" className="w-full bg-white/5 rounded-lg px-3 py-2 outline-none placeholder-white/40 text-sm" placeholder="Mật khẩu" />
          {error && <div className="text-sm text-red-400">{error}</div>}
          <button disabled={loading} className="w-full px-4 py-2 rounded-lg bg-tz-green hover:bg-emerald-600 disabled:opacity-60 text-sm font-semibold">{loading?'Đang đăng nhập…':'Đăng nhập'}</button>
        </div>
      </form>
    </div>
  )
}


