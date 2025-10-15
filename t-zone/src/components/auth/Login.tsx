import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { onAuthStateChanged, signInWithEmailAndPassword, signInWithCustomToken } from 'firebase/auth'
import { collection, doc, getDoc, getDocs, limit, query, where } from 'firebase/firestore'
import { normalizePhoneVN } from '../../services/phone'
import { getFirebase } from '../../lib/firebase'
import { GoogleAuthProvider, FacebookAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult } from 'firebase/auth'
import { AuthLayout } from './AuthLayout'

export function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({})
  const [serverErr, setServerErr] = useState<string>('')
  const navigate = useNavigate()

  function validate() {
    const next: typeof errors = {}
    if (!email) next.email = 'Vui lòng nhập Email hoặc Số điện thoại'
    if (!password) next.password = 'Vui lòng nhập mật khẩu'
    if (password && password.length < 8) next.password = 'Mật khẩu tối thiểu 8 ký tự'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!validate()) return
    setServerErr('')
    try {
      const { auth, db } = getFirebase()

      // Cho phép đăng nhập bằng email hoặc số điện thoại (và hỗ trợ username nếu cần)
      let emailToUse = email
      const isEmail = /@/.test(email)
      const isPhone = /^\+?\d{6,15}$/.test(email)
      if (!isEmail) {
        if (isPhone) {
          // Tìm theo phone trong Firestore → lấy email
          const { raw } = normalizePhoneVN(email)
          const q = query(collection(db, 'users'), where('phone', '==', raw), limit(1))
          const snap = await getDocs(q)
          if (!snap.empty) {
            emailToUse = String(snap.docs[0].get('email') || '')
          }
        } else {
          // Thử coi như username: doc id = username hoặc field username
          const docRef = doc(collection(db, 'users'), email)
          const docSnap = await getDoc(docRef)
          if (docSnap.exists()) {
            emailToUse = String(docSnap.get('email') || '')
          } else {
            const q = query(collection(db, 'users'), where('username', '==', email), limit(1))
            const snap = await getDocs(q)
            if (!snap.empty) {
              emailToUse = String(snap.docs[0].get('email') || '')
            }
          }
        }
      }

      if (!/@/.test(emailToUse)) {
        throw new Error('Không tìm thấy tài khoản khớp với thông tin đăng nhập')
      }

      // Try server-side password login first to bypass reCAPTCHA (returns Firebase custom token)
      try {
        const res = await fetch('/api/auth/admin-password-login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: emailToUse, password })
        })
        if (res.ok) {
          const { token } = await res.json()
          await signInWithCustomToken(auth, token)
        } else {
          // Fallback to Firebase email/password (if reCAPTCHA disabled)
          await signInWithEmailAndPassword(auth, emailToUse, password)
        }
      } catch {
        // Final fallback to client Firebase if server not reachable
        await signInWithEmailAndPassword(auth, emailToUse, password)
      }

      // Decide landing route based on role from Firestore
      try {
        const qRole = query(collection(db, 'users'), where('email', '==', emailToUse), limit(1))
        const snapRole = await getDocs(qRole)
        const role = !snapRole.empty ? (String(snapRole.docs[0].get('role') || 'user')) : 'user'
        navigate(role === 'admin' ? '/admin' : '/')
      } catch {
        navigate('/')
      }
    } catch (err: any) {
      // Map lỗi Firebase cụ thể để dễ xử lý
      const code: string = err?.code || ''
      let msg = 'Đăng nhập thất bại. Vui lòng kiểm tra thông tin.'
      if (code === 'auth/invalid-email') msg = 'Email không hợp lệ.'
      else if (code === 'auth/user-not-found') msg = 'Tài khoản không tồn tại.'
      else if (code === 'auth/wrong-password') msg = 'Mật khẩu không đúng.'
      else if (code === 'auth/invalid-credential') msg = 'Email hoặc mật khẩu không đúng.'
      else if (code === 'auth/too-many-requests') msg = 'Bạn thao tác quá nhiều. Vui lòng thử lại sau.'
      else if (code === 'auth/network-request-failed') msg = 'Lỗi mạng. Kiểm tra kết nối Internet.'
      else if (code.includes('recaptcha')) msg = 'Yêu cầu reCAPTCHA chưa được cấu hình. Hãy tắt reCAPTCHA Enterprise cho Email/Password trong Firebase Authentication hoặc cấu hình site key.'
      setServerErr(msg)
    }
  }

  // Nếu đã đăng nhập, tự động chuyển về trang chủ và không hiển thị form
  useEffect(() => {
    const { auth, db } = getFirebase()
    // Handle redirect result for social providers (fallback when popup closed)
    getRedirectResult(auth).then(async (cred) => {
      if (!cred || !cred.user) return
      try {
        const token = await cred.user.getIdToken()
        let res = await fetch('/api/auth/social-login', { method: 'POST', headers: { Authorization: `Bearer ${token}` } })
        if (res.status === 404) {
          // Try create via generic register
          res = await fetch('/api/auth/register-social', { method: 'POST', headers: { Authorization: `Bearer ${token}` } })
        }
        if (res.ok) {
          // Determine role from Firestore by email
          const email = cred.user.email || ''
          try {
            const qRole = query(collection(db, 'users'), where('email', '==', email), limit(1))
            const snapRole = await getDocs(qRole)
            const role = !snapRole.empty ? (String(snapRole.docs[0].get('role') || 'user')) : 'user'
            navigate(role === 'admin' ? '/admin' : '/')
          } catch { navigate('/') }
        }
      } catch {}
    }).catch(()=>{})
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (user) {
        const email = user.email || ''
        try {
          const qRole = query(collection(db, 'users'), where('email', '==', email), limit(1))
          const snapRole = await getDocs(qRole)
          const role = !snapRole.empty ? (String(snapRole.docs[0].get('role') || 'user')) : 'user'
          navigate(role === 'admin' ? '/admin' : '/')
        } catch { navigate('/') }
      }
    })
    return () => unsub()
  }, [navigate])

  return (
    <AuthLayout
      title="Chào mừng trở lại 👋"
      subtitle="Theo dõi hành trình luyện tập của bạn cùng T-Zone."
      bottomText={
        <span>
          Chưa có tài khoản?{' '}
          <Link to="/register" className="text-tz-brandOrange hover:underline">Đăng ký ngay</Link>
        </span>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="block text-sm mb-1">Email / Số điện thoại</label>
          <div className={`flex items-center gap-2 px-4 py-3 rounded-xl border ${errors.email ? 'border-red-500' : 'border-white/10'} bg-tz-card/60`}>
            <span className="text-white/60">📧</span>
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="text"
              autoComplete="username email"
              className="bg-transparent outline-none flex-1 text-white placeholder-white/40"
              placeholder="you@example.com"
            />
          </div>
          {errors.email ? <p className="text-red-500 text-xs mt-1">{errors.email}</p> : null}
        </div>

        <div>
          <label className="block text-sm mb-1">Mật khẩu</label>
          <div className={`flex items-center gap-2 px-4 py-3 rounded-xl border ${errors.password ? 'border-red-500' : 'border-white/10'} bg-tz-card/60`}>
            <span className="text-white/60">🔒</span>
            <input
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              type={showPw ? 'text' : 'password'}
              autoComplete="current-password"
              className="bg-transparent outline-none flex-1 text-white placeholder-white/40"
              placeholder="••••••••"
            />
            <button type="button" onClick={() => setShowPw((v) => !v)} className="text-white/60 hover:text-white">
              {showPw ? '🙈' : '👁️'}
            </button>
          </div>
          {errors.password ? <p className="text-red-500 text-xs mt-1">{errors.password}</p> : null}
        </div>

        <div className="flex items-center justify-between text-sm">
          <label className="inline-flex items-center gap-2">
            <input type="checkbox" className="accent-tz-brandOrange" />
            <span>Ghi nhớ tôi</span>
          </label>
          <Link to="/forgot" className="text-white/70 hover:text-white">Quên mật khẩu?</Link>
        </div>

        <button
          type="submit"
          className="btn-primary"
        >
          Đăng nhập ngay
        </button>

        {serverErr ? <p className="text-red-500 text-sm mt-2">{serverErr}</p> : null}

        <div className="flex items-center gap-4 my-4">
          <div className="h-px bg-white/10 flex-1" />
          <span className="text-xs text-white/50">Hoặc đăng nhập với</span>
          <div className="h-px bg-white/10 flex-1" />
        </div>

        <div className="grid grid-cols-3 gap-3">
          <button
            type="button"
            aria-label="Đăng nhập với Google"
            className="tz-card py-2 hover:bg-white/5 flex items-center justify-center"
            onClick={async()=>{
              try {
                const { auth } = getFirebase()
                const provider = new GoogleAuthProvider()
                let token: string | null = null
                try {
                  const cred = await signInWithPopup(auth, provider)
                  token = await cred.user.getIdToken()
                } catch (err:any) {
                  if (err?.code === 'auth/popup-closed-by-user' || err?.code === 'auth/cancelled-popup-request' || err?.code === 'auth/popup-blocked') {
                    await signInWithRedirect(auth, provider)
                    return
                  }
                  throw err
                }
                if (!token) return
                const res = await fetch('/api/auth/social-login', { method: 'POST', headers: { Authorization: `Bearer ${token}` } })
                if (res.ok) {
                  navigate('/')
                } else if (res.status === 404) {
                  // Chuyển hướng qua đăng ký bằng Google
                  const regRes = await fetch('/api/auth/register-google', { method: 'POST', headers: { Authorization: `Bearer ${token}` } })
                  if (regRes.ok) {
                    navigate('/')
                  } else {
                    const body = await regRes.text().catch(()=> '')
                    setServerErr('Không thể đăng ký bằng Google: ' + body)
                  }
                } else {
                  const body = await res.text().catch(()=> '')
                  setServerErr('Đăng nhập Google thất bại: ' + body)
                }
              } catch (e:any) {
                setServerErr('Đăng nhập Google thất bại. ' + (e?.message || ''))
              }
            }}
          >
            {/* Google icon */}
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 48 48" aria-hidden="true">
              <path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303C33.677 31.657 29.223 35 24 35c-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.84 1.154 7.957 3.043l5.657-5.657C34.676 5.053 29.582 3 24 3 12.955 3 4 11.955 4 23s8.955 20 20 20s20-8.955 20-20c0-1.341-.138-2.651-.389-3.917"/>
              <path fill="#FF3D00" d="M6.306 14.691l6.571 4.819C14.464 16.108 18.878 13 24 13c3.059 0 5.84 1.154 7.957 3.043l5.657-5.657C34.676 5.053 29.582 3 24 3C16.318 3 9.656 7.337 6.306 14.691"/>
              <path fill="#4CAF50" d="M24 43c5.166 0 9.861-1.977 13.409-5.204l-6.19-5.238C29.153 34.488 26.715 35 24 35c-5.201 0-9.642-3.317-11.289-7.946l-6.53 5.029C9.495 38.556 16.227 43 24 43"/>
              <path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303c-1.007 2.86-3.102 5.241-5.894 6.558l.001.001l6.19 5.238C33.273 40.16 40 36 40 24c0-1.341-.138-2.651-.389-3.917"/>
            </svg>
          </button>
          <button
            type="button"
            aria-label="Đăng nhập với Facebook"
            className="tz-card py-2 hover:bg-white/5 flex items-center justify-center"
            onClick={async()=>{
              try {
                const { auth } = getFirebase()
                const provider = new FacebookAuthProvider()
                try {
                  const cred = await signInWithPopup(auth, provider)
                  const token = await cred.user.getIdToken()
                  // Try login; if not found, register via generic endpoint
                  let res = await fetch('/api/auth/social-login', { method: 'POST', headers: { Authorization: `Bearer ${token}` } })
                  if (res.status === 404) {
                    res = await fetch('/api/auth/register-social', { method: 'POST', headers: { Authorization: `Bearer ${token}` } })
                  }
                  if (res.ok) {
                    navigate('/')
                  } else {
                    const body = await res.text().catch(()=> '')
                    setServerErr('Đăng nhập Facebook thất bại: ' + body)
                  }
                } catch (err:any) {
                  // Fallback to redirect if popup closed or blocked
                  if (err?.code === 'auth/popup-closed-by-user' || err?.code === 'auth/cancelled-popup-request' || err?.code === 'auth/popup-blocked') {
                    await signInWithRedirect(auth, provider)
                    return
                  }
                  throw err
                }
              } catch (e:any) {
                setServerErr('Đăng nhập Facebook thất bại. ' + (e?.message || ''))
              }
            }}
          >
            {/* Facebook icon */}
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#1877F2" d="M24 12.073C24 5.406 18.627 0 12 0S0 5.406 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.356c0-3.018 1.792-4.688 4.533-4.688c1.312 0 2.686.235 2.686.235v2.953h-1.513c-1.49 0-1.954.927-1.954 1.875v2.25h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073"/>
              <path fill="#fff" d="M16.671 15.563l.532-3.49h-3.328v-2.25c0-.948.464-1.875 1.954-1.875h1.513V4.994s-1.374-.235-2.686-.235c-2.741 0-4.533 1.67-4.533 4.688v2.718H7.078v3.49h3.047V24a12.09 12.09 0 003.75 0v-8.437h2.796z"/>
            </svg>
          </button>
          <button type="button" aria-label="Đăng nhập với Apple" className="tz-card py-2 hover:bg-white/5 flex items-center justify-center">
            {/* Apple icon */}
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="#ffffff">
              <path d="M16.365 1.43c0 1.14-.472 2.25-1.222 3.06-.784.84-2.07 1.5-3.15 1.41-.145-1.095.43-2.25 1.18-3.03.81-.87 2.24-1.53 3.192-1.44zm3.507 17.13c-.6 1.35-1.32 2.67-2.418 2.69-1.065.02-1.41-.69-2.64-.69-1.23 0-1.62.66-2.64.71-1.06.04-1.866-1.46-2.466-2.8-1.34-3.01-1.48-6.54-.654-8.41.72-1.61 2.095-2.62 3.56-2.62 1.32 0 2.155.71 3.246.71 1.06 0 1.704-.71 3.24-.71 1.16 0 2.39.63 3.11 1.72-2.73 1.49-2.29 5.39-.237 7.82z"/>
            </svg>
          </button>
        </div>
      </form>
    </AuthLayout>
  )
}


