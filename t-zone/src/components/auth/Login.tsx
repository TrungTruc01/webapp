import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { onAuthStateChanged, signInWithEmailAndPassword } from 'firebase/auth'
import { collection, doc, getDoc, getDocs, limit, query, where } from 'firebase/firestore'
import { normalizePhoneVN } from '../../services/phone'
import { getFirebase } from '../../lib/firebase'
import { GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult } from 'firebase/auth'
import { AuthLayout } from './AuthLayout'
import { InstallGuide } from './InstallGuide'

export function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [rememberMe, setRememberMe] = useState(false)
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({})
  const [serverErr, setServerErr] = useState<string>('')
  const [showBiometricPrompt, setShowBiometricPrompt] = useState(false)
  const [showInstallGuide, setShowInstallGuide] = useState(false)
  const navigate = useNavigate()

  // Load saved email from localStorage on mount
  useEffect(() => {
    const savedEmail = localStorage.getItem('tz_remembered_email')
    if (savedEmail) {
      setEmail(savedEmail)
      setRememberMe(true)
    }
  }, [])
  
  // Auto-show install guide after intro finishes
  useEffect(() => {
    const checkAndShowGuide = () => {
      const introSeen = localStorage.getItem('tz-intro-seen')
      const installGuideSeen = localStorage.getItem('tz-install-guide-seen')
      
      // Only show if intro has been seen (finished) and guide hasn't been seen
      if (introSeen === '1' && !installGuideSeen) {
        // Small delay to ensure smooth transition after intro
        const timer = setTimeout(() => {
          setShowInstallGuide(true)
        }, 500)
        return () => clearTimeout(timer)
      }
    }
    
    // Check immediately
    checkAndShowGuide()
    
    // Also listen for storage changes (in case intro finishes while on login page)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'tz-intro-seen' && e.newValue === '1') {
        checkAndShowGuide()
      }
    }
    
    window.addEventListener('storage', handleStorageChange)
    
    // Also check periodically (fallback for same-tab changes)
    const interval = setInterval(() => {
      const introSeen = localStorage.getItem('tz-intro-seen')
      const installGuideSeen = localStorage.getItem('tz-install-guide-seen')
      if (introSeen === '1' && !installGuideSeen && !showInstallGuide) {
        setShowInstallGuide(true)
      }
    }, 500)
    
    return () => {
      window.removeEventListener('storage', handleStorageChange)
      clearInterval(interval)
    }
  }, [showInstallGuide])

  // Biometric login function
  const handleBiometricLogin = async () => {
    try {
      setServerErr('')
      
      // Check if biometric is enabled in settings
      const biometricEnabledFlag = localStorage.getItem('tz_biometric_enabled')
      if (biometricEnabledFlag !== 'true') {
        setServerErr('⚙️ Bạn chưa bật Face ID trong cài đặt. Vui lòng bật trong phần Cài đặt sau khi đăng nhập.')
        return
      }
      
      // Check if user has logged in before
      const savedPassword = localStorage.getItem('tz_biometric_password')
      const savedEmail = localStorage.getItem('tz_remembered_email')
      const credentialId = localStorage.getItem('tz_biometric_credential_id')
      
      if (!savedPassword || !savedEmail || !credentialId) {
        setServerErr('🔐 Bạn phải đăng nhập ít nhất một lần để sử dụng Face ID. Vui lòng đăng nhập bằng mật khẩu trước.')
        return
      }

      // Check if WebAuthn is supported
      if (!window.PublicKeyCredential) {
        setServerErr('❌ Thiết bị không hỗ trợ Face ID/Touch ID')
        return
      }

      // Use WebAuthn to authenticate (this will trigger Face ID/Touch ID on iOS)
      // iOS will automatically show the Face ID prompt
      const challenge = new Uint8Array(32)
      crypto.getRandomValues(challenge)
      
      // Decode credential ID from base64
      const credentialIdBinary = atob(credentialId)
      const credentialIdArray = Uint8Array.from(credentialIdBinary, c => c.charCodeAt(0))
      
      const publicKeyCredentialRequestOptions: PublicKeyCredentialRequestOptions = {
        challenge,
        allowCredentials: [{
          id: credentialIdArray,
          type: 'public-key',
          transports: ['internal'],
        }],
        userVerification: 'required',
        timeout: 60000,
      }

      // This will show Face ID/Touch ID prompt on iOS automatically
      const assertion = await navigator.credentials.get({
        publicKey: publicKeyCredentialRequestOptions,
      }) as PublicKeyCredential

      if (!assertion) {
        throw new Error('Xác thực thất bại')
      }

      // Show loading while processing login after biometric success
      setShowBiometricPrompt(true)

      // If biometric authentication succeeded, decode the password
      const decodedPassword = atob(savedPassword)
      
      // Perform login
      const { auth, db } = getFirebase()
      let emailToUse = savedEmail
      const isEmail = /@/.test(savedEmail)
      
      if (!isEmail) {
        // Handle phone/username lookup
        const isPhone = /^\+?\d{6,15}$/.test(savedEmail)
        if (isPhone) {
          const { raw } = normalizePhoneVN(savedEmail)
          const q = query(collection(db, 'users'), where('phone', '==', raw), limit(1))
          const snap = await getDocs(q)
          if (!snap.empty) {
            emailToUse = String(snap.docs[0].get('email') || '')
          }
        } else {
          const docRefWithPrefix = doc(collection(db, 'users'), `user_${savedEmail.toLowerCase().replace(/[^a-z0-9]/g, '_')}`)
          const docSnapWithPrefix = await getDoc(docRefWithPrefix)
          if (docSnapWithPrefix.exists()) {
            emailToUse = String(docSnapWithPrefix.get('email') || '')
          } else {
            const q = query(collection(db, 'users'), where('username', '==', savedEmail), limit(1))
            const snap = await getDocs(q)
            if (!snap.empty) {
              emailToUse = String(snap.docs[0].get('email') || '')
            }
          }
        }
      }

      await signInWithEmailAndPassword(auth, emailToUse, decodedPassword)
      
      // Success - close prompt and navigate
      setShowBiometricPrompt(false)
      navigate('/')
    } catch (err: any) {
      setShowBiometricPrompt(false)
      
      const code: string = err?.code || ''
      const name: string = err?.name || ''
      let msg = 'Đăng nhập Face ID thất bại.'
      
      if (code === 'auth/wrong-password' || code === 'auth/invalid-credential') {
        msg = 'Thông tin đăng nhập đã lưu không còn hợp lệ. Vui lòng đăng nhập lại.'
        // Clear biometric data
        localStorage.removeItem('tz_biometric_password')
        localStorage.removeItem('tz_biometric_credential_id')
        localStorage.removeItem('tz_biometric_enabled')
      } else if (name === 'NotAllowedError') {
        msg = '❌ Xác thực Face ID bị hủy hoặc thất bại'
      } else if (name === 'NotSupportedError') {
        msg = '❌ Thiết bị không hỗ trợ Face ID/Touch ID'
      }
      
      setServerErr(msg)
    }
  }

  function validate() {
    const next: typeof errors = {}
    if (!email) next.email = 'Vui lòng nhập Email hoặc Số điện thoại'
    if (!password) next.password = 'Vui lòng nhập mật khẩu'
    if (password && password.length < 6) next.password = 'Mật khẩu tối thiểu 6 ký tự'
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
          // Thử coi như username: tìm theo field username hoặc doc id = user_{username}
          // Try with user_ prefix first (new format)
          const docRefWithPrefix = doc(collection(db, 'users'), `user_${email.toLowerCase().replace(/[^a-z0-9]/g, '_')}`)
          const docSnapWithPrefix = await getDoc(docRefWithPrefix)
          if (docSnapWithPrefix.exists()) {
            emailToUse = String(docSnapWithPrefix.get('email') || '')
          } else {
            // Fallback: query by username field (for old users or if prefix doesn't match)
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

      // Chỉ sử dụng Firebase Authentication, không gọi backend
      await signInWithEmailAndPassword(auth, emailToUse, password)

      // Save or remove email from localStorage based on remember me
      if (rememberMe) {
        localStorage.setItem('tz_remembered_email', email)
        
        // Check if Face ID is enabled in settings, save password if yes
        const biometricEnabledFlag = localStorage.getItem('tz_biometric_enabled')
        if (biometricEnabledFlag === 'true') {
          // Simple base64 encoding (in production, use proper encryption)
          const encodedPassword = btoa(password)
          localStorage.setItem('tz_biometric_password', encodedPassword)
        }
      } else {
        localStorage.removeItem('tz_remembered_email')
        // Don't remove biometric settings, they're managed in Settings page
      }

      // App.tsx will handle redirect based on role automatically via useUserData
      // Just navigate to trigger the routing logic
      navigate('/')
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

  // Nếu đã đăng nhập, tự động chuyển về trang chủ (App.tsx will redirect based on role)
  useEffect(() => {
    const { auth } = getFirebase()
    // Handle redirect result for social providers (fallback when popup closed)
    getRedirectResult(auth).then(async (cred) => {
      if (!cred || !cred.user) return
      try {
        // Chỉ sử dụng Firebase, không gọi backend
        // userData.tsx sẽ tự động tạo Firestore document nếu cần
        navigate('/')
      } catch {}
    }).catch(()=>{})
    const unsub = onAuthStateChanged(auth, (user) => {
      if (user) {
        // App.tsx will handle redirect based on role
        navigate('/')
      }
    })
    return () => unsub()
  }, [navigate])

  return (
    <AuthLayout
      title="Chào mừng đến với T-Zone 👋"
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
              placeholder="you@gmail.com"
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
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input 
              type="checkbox" 
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="accent-tz-brandOrange cursor-pointer" 
            />
            <span>Ghi nhớ tôi</span>
          </label>
          <Link to="/forgot-password" className="text-white/70 hover:text-white">Quên mật khẩu?</Link>
        </div>

        <div className="flex gap-3">
        <button
          type="submit"
            className="btn-primary flex-1"
        >
          Đăng nhập ngay
        </button>
          
          <button
            type="button"
            onClick={handleBiometricLogin}
            className="px-4 py-3 rounded-xl bg-gradient-to-r from-blue-500/20 to-purple-500/20 border border-blue-400/30 hover:from-blue-500/30 hover:to-purple-500/30 transition-all flex items-center justify-center group"
            title="Đăng nhập bằng Face ID"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-blue-400 group-hover:scale-110 transition-transform">
              {/* Corner brackets */}
              <path d="M2 6V4a2 2 0 0 1 2-2h2M22 6V4a2 2 0 0 0-2-2h-2M2 18v2a2 2 0 0 0 2 2h2M22 18v2a2 2 0 0 1-2 2h-2"/>
              {/* Face */}
              <circle cx="9" cy="10" r="1" fill="currentColor"/>
              <circle cx="15" cy="10" r="1" fill="currentColor"/>
              <path d="M9 15c1 1 2 1.5 3 1.5s2-.5 3-1.5"/>
            </svg>
          </button>
        </div>

        {serverErr ? <p className="text-red-500 text-sm mt-2">{serverErr}</p> : null}

        <div className="flex items-center gap-4 my-4">
          <div className="h-px bg-white/10 flex-1" />
          <span className="text-xs text-white/50">Hoặc đăng nhập với</span>
          <div className="h-px bg-white/10 flex-1" />
        </div>

          <button
            type="button"
            aria-label="Đăng nhập với Google"
          className="tz-card py-3 hover:bg-white/5 flex items-center justify-center gap-3 w-full"
            onClick={async()=>{
              try {
                const { auth } = getFirebase()
                const provider = new GoogleAuthProvider()
                try {
                  await signInWithPopup(auth, provider)
                } catch (err:any) {
                  if (err?.code === 'auth/popup-closed-by-user' || err?.code === 'auth/cancelled-popup-request' || err?.code === 'auth/popup-blocked') {
                    await signInWithRedirect(auth, provider)
                    return
                  }
                  throw err
                }
                // Chỉ sử dụng Firebase, không gọi backend
                // userData.tsx sẽ tự động tạo Firestore document nếu cần
                navigate('/')
              } catch (e:any) {
                setServerErr('Đăng nhập Google thất bại. ' + (e?.message || ''))
              }
            }}
          >
            {/* Google icon */}
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
              <path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303C33.677 31.657 29.223 35 24 35c-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.84 1.154 7.957 3.043l5.657-5.657C34.676 5.053 29.582 3 24 3 12.955 3 4 11.955 4 23s8.955 20 20 20s20-8.955 20-20c0-1.341-.138-2.651-.389-3.917"/>
              <path fill="#FF3D00" d="M6.306 14.691l6.571 4.819C14.464 16.108 18.878 13 24 13c3.059 0 5.84 1.154 7.957 3.043l5.657-5.657C34.676 5.053 29.582 3 24 3C16.318 3 9.656 7.337 6.306 14.691"/>
              <path fill="#4CAF50" d="M24 43c5.166 0 9.861-1.977 13.409-5.204l-6.19-5.238C29.153 34.488 26.715 35 24 35c-5.201 0-9.642-3.317-11.289-7.946l-6.53 5.029C9.495 38.556 16.227 43 24 43"/>
              <path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303c-1.007 2.86-3.102 5.241-5.894 6.558l.001.001l6.19 5.238C33.273 40.16 40 36 40 24c0-1.341-.138-2.651-.389-3.917"/>
            </svg>
          <span className="text-white">Đăng nhập với Google</span>
          </button>
      </form>

      {/* Biometric Authentication Dialog */}
      {showBiometricPrompt && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 animate-fadeIn">
          <div className="bg-gradient-to-br from-gray-900 to-gray-800 border-2 border-blue-500/30 rounded-3xl p-8 max-w-sm w-full mx-4 shadow-2xl animate-scaleIn">
            <div className="flex flex-col items-center space-y-6">
              {/* Face ID Icon with Animation */}
              <div className="relative">
                <div className="w-32 h-32 rounded-full bg-blue-500/10 border-2 border-blue-500/30 flex items-center justify-center animate-pulse">
                  <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M2 6V4a2 2 0 0 1 2-2h2M22 6V4a2 2 0 0 0-2-2h-2M2 18v2a2 2 0 0 0 2 2h2M22 18v2a2 2 0 0 1-2 2h-2"/>
                    <circle cx="9" cy="10" r="1.5" fill="#3b82f6"/>
                    <circle cx="15" cy="10" r="1.5" fill="#3b82f6"/>
                    <path d="M9 15c1 1 2 1.5 3 1.5s2-.5 3-1.5"/>
            </svg>
                </div>
                
                {/* Scanning Animation */}
                <div className="absolute inset-0 overflow-hidden rounded-full">
                  <div className="absolute inset-0 bg-gradient-to-b from-blue-500/0 via-blue-500/50 to-blue-500/0 animate-scan"></div>
                </div>
              </div>

              {/* Text */}
              <div className="text-center space-y-2">
                <h3 className="text-xl font-bold text-white">
                  Đang đăng nhập...
                </h3>
                <p className="text-sm text-gray-400">
                  Vui lòng đợi
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes scaleIn {
          from { transform: scale(0.9); opacity: 0; }
          to { transform: scale(1); opacity: 1; }
        }
        @keyframes scan {
          0% { transform: translateY(-100%); }
          100% { transform: translateY(200%); }
        }
        .animate-fadeIn {
          animation: fadeIn 0.2s ease-out;
        }
        .animate-scaleIn {
          animation: scaleIn 0.3s ease-out;
        }
        .animate-scan {
          animation: scan 2s linear infinite;
        }
      `}</style>
      
      {/* Install Guide Modal */}
      {showInstallGuide && (
        <InstallGuide onClose={() => setShowInstallGuide(false)} />
      )}
    </AuthLayout>
  )
}


