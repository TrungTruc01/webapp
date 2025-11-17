import { useState, useEffect, useCallback } from 'react'
import { useUserData } from '../../../services/userData'
import { getFirebase } from '../../../lib/firebase'
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore'
import { db } from '../../../lib/firebase'

type Settings = {
  siteName: string
  language: string
  theme: string
  emailNotifications: boolean
  pushNotifications: boolean
  dataBackup: boolean
  autoBackupTime: string
  maintenanceMode: boolean
  maxUploadSize: number // MB
  sessionTimeout: number // minutes
  apiRateLimit: number // requests per minute
}

export default function Settings() {
  const env = (import.meta as any)?.env ?? {}
  const API_BASE = env?.VITE_API_BASE || (window.location.hostname === 'localhost' ? 'http://localhost:5175' : '')
  const ENABLE_ADMIN_API = String(env?.VITE_ENABLE_ADMIN_API ?? 'false').toLowerCase() === 'true'
  const { uid, loading: authLoading } = useUserData()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [settings, setSettings] = useState<Settings>({
    siteName: 'T-Zone',
    language: 'vi',
    theme: 'dark',
    emailNotifications: true,
    pushNotifications: true,
    dataBackup: true,
    autoBackupTime: '02:00',
    maintenanceMode: false,
    maxUploadSize: 10,
    sessionTimeout: 30,
    apiRateLimit: 100
  })

  const loadSettings = useCallback(async () => {
    if (!uid) return
    try {
      setLoading(true)
      // Backend first
      let response: Response | undefined
      if (API_BASE && ENABLE_ADMIN_API) {
        const { auth } = getFirebase()
        const token = await auth.currentUser?.getIdToken()
        response = await fetch(`${API_BASE}/api/admin-dashboard/settings`, {
          mode: 'cors',
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        })
      } else if (!ENABLE_ADMIN_API) {
        console.info('ℹ️ Admin settings API disabled; using Firestore fallback')
      }
      if (response && response.ok) {
        const data = await response.json()
        setSettings(prev => ({ ...prev, ...(data.settings || {}) }))
        return
      }

      const { auth } = getFirebase()
      if (auth.currentUser && !auth.currentUser.isAnonymous) {
        const settingsRef = doc(db, 'admin_settings', 'default')
        const snap = await getDoc(settingsRef)
        if (snap.exists()) {
          const data = snap.data() as Partial<Settings>
          setSettings(prev => ({ ...prev, ...data }))
          return
        }
      }
    } catch (error) {
      console.error('Error loading settings:', error)
    } finally {
      setLoading(false)
    }
  }, [uid])

  useEffect(() => {
    if (!authLoading && uid) {
      loadSettings()
    }
  }, [authLoading, uid, loadSettings])

  async function handleSave() {
    try {
      setSaving(true)
      let savedViaApi = false
      if (API_BASE && ENABLE_ADMIN_API) {
        try {
          const { auth } = getFirebase()
          const token = await auth.currentUser?.getIdToken()
          const res = await fetch(`${API_BASE}/api/admin-dashboard/settings`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
            body: JSON.stringify(settings),
          })
          if (!res.ok) throw new Error(`API save failed ${res.status}`)
          savedViaApi = true
        } catch (apiError) {
          console.warn('API settings save failed, falling back to Firestore', apiError)
        }
      }

      if (!savedViaApi) {
        const { auth } = getFirebase()
        if (!auth.currentUser || auth.currentUser.isAnonymous) {
          throw new Error('Bạn cần đăng nhập admin để lưu cài đặt')
        }
        const settingsRef = doc(db, 'admin_settings', 'default')
        await setDoc(settingsRef, {
          ...settings,
          updatedAt: serverTimestamp(),
          updatedBy: auth.currentUser.email || auth.currentUser.uid
        }, { merge: true })
      }

      alert('✅ Cài đặt đã được lưu thành công!')
    } catch (error) {
      console.error('Error saving settings:', error)
      alert('❌ Lỗi khi lưu cài đặt')
    } finally {
      setSaving(false)
    }
  }

  if (authLoading || loading) {
    return (
      <div className="text-center py-20">
        <div className="inline-block w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-white/60 mt-4">Đang tải cài đặt...</p>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white">⚙️ Cài đặt hệ thống</h1>
        <p className="text-white/60 mt-1">Quản lý cấu hình và tùy chỉnh hệ thống</p>
      </div>

      {/* General Settings */}
      <div className="tz-card p-6">
        <h3 className="text-lg font-semibold mb-4">Cài đặt chung</h3>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm mb-2 text-white/60">Tên hệ thống</label>
              <input
                value={settings.siteName}
                onChange={(e) => setSettings({...settings, siteName: e.target.value})}
                className="w-full bg-white/5 rounded-lg px-4 py-2 outline-none"
              />
            </div>
            <div>
              <label className="block text-sm mb-2 text-white/60">Ngôn ngữ</label>
              <select
                value={settings.language}
                onChange={(e) => setSettings({...settings, language: e.target.value})}
                className="w-full bg-white/5 rounded-lg px-4 py-2 outline-none"
              >
                <option value="vi">🇻🇳 Tiếng Việt</option>
                <option value="en">🇬🇧 English</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm mb-2 text-white/60">Giao diện</label>
            <div className="flex gap-3">
              <button
                onClick={() => setSettings({...settings, theme: 'dark'})}
                className={`flex-1 px-4 py-3 rounded-lg border-2 transition ${
                  settings.theme === 'dark' ? 'border-orange-500 bg-orange-500/20' : 'border-white/10 bg-white/5'
                }`}
              >
                🌙 Dark Mode
              </button>
              <button
                onClick={() => setSettings({...settings, theme: 'light'})}
                className={`flex-1 px-4 py-3 rounded-lg border-2 transition ${
                  settings.theme === 'light' ? 'border-orange-500 bg-orange-500/20' : 'border-white/10 bg-white/5'
                }`}
              >
                ☀️ Light Mode
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Notifications */}
      <div className="tz-card p-6">
        <h3 className="text-lg font-semibold mb-4">Thông báo</h3>
        <div className="space-y-3">
          <label className="flex items-center justify-between p-3 rounded-lg bg-white/5 cursor-pointer">
            <div>
              <div className="font-medium">Email thông báo</div>
              <div className="text-sm text-white/50">Nhận thông báo qua email</div>
            </div>
            <input
              type="checkbox"
              checked={settings.emailNotifications}
              onChange={(e) => setSettings({...settings, emailNotifications: e.target.checked})}
              className="w-5 h-5 accent-orange-500"
            />
          </label>

          <label className="flex items-center justify-between p-3 rounded-lg bg-white/5 cursor-pointer">
            <div>
              <div className="font-medium">Push notifications</div>
              <div className="text-sm text-white/50">Nhận thông báo đẩy trên trình duyệt</div>
            </div>
            <input
              type="checkbox"
              checked={settings.pushNotifications}
              onChange={(e) => setSettings({...settings, pushNotifications: e.target.checked})}
              className="w-5 h-5 accent-orange-500"
            />
          </label>
        </div>
      </div>

      {/* Data & Backup */}
      <div className="tz-card p-6">
        <h3 className="text-lg font-semibold mb-4">Dữ liệu & Sao lưu</h3>
        <div className="space-y-4">
          <label className="flex items-center justify-between p-3 rounded-lg bg-white/5 cursor-pointer">
            <div>
              <div className="font-medium">Tự động sao lưu</div>
              <div className="text-sm text-white/50">Backup dữ liệu tự động hàng ngày</div>
            </div>
            <input
              type="checkbox"
              checked={settings.dataBackup}
              onChange={(e) => setSettings({...settings, dataBackup: e.target.checked})}
              className="w-5 h-5 accent-orange-500"
            />
          </label>

          {settings.dataBackup && (
            <div>
              <label className="block text-sm mb-2 text-white/60">Thời gian backup</label>
              <input
                type="time"
                value={settings.autoBackupTime}
                onChange={(e) => setSettings({...settings, autoBackupTime: e.target.value})}
                className="bg-white/5 rounded-lg px-4 py-2 outline-none"
              />
            </div>
          )}

          <div className="flex gap-3">
            <button className="px-4 py-2 rounded-lg bg-blue-500/20 hover:bg-blue-500/30 text-blue-300">
              💾 Backup ngay
            </button>
            <button className="px-4 py-2 rounded-lg bg-green-500/20 hover:bg-green-500/30 text-green-300">
              📥 Khôi phục
            </button>
          </div>
        </div>
      </div>

      {/* System */}
      <div className="tz-card p-6">
        <h3 className="text-lg font-semibold mb-4">Hệ thống</h3>
        <div className="space-y-3">
          <label className="flex items-center justify-between p-3 rounded-lg bg-white/5 cursor-pointer">
            <div>
              <div className="font-medium text-yellow-400">⚠️ Chế độ bảo trì</div>
              <div className="text-sm text-white/50">Tạm khóa hệ thống cho người dùng</div>
            </div>
            <input
              type="checkbox"
              checked={settings.maintenanceMode}
              onChange={(e) => setSettings({...settings, maintenanceMode: e.target.checked})}
              className="w-5 h-5 accent-yellow-500"
            />
          </label>

          <div className="grid grid-cols-2 gap-3 mt-4">
            <button className="px-4 py-2 rounded-lg bg-orange-500/20 hover:bg-orange-500/30 text-orange-300">
              🔄 Restart Server
            </button>
            <button className="px-4 py-2 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-300">
              🗑️ Xóa cache
            </button>
          </div>
        </div>
      </div>

      {/* Advanced Settings */}
      <div className="bg-gradient-to-br from-white/10 to-white/5 backdrop-blur-sm rounded-2xl border border-white/10 p-6">
        <h3 className="text-lg font-semibold mb-4 text-white">Cài đặt nâng cao</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm mb-2 text-white/70">Dung lượng upload tối đa (MB)</label>
            <input
              type="number"
              value={settings.maxUploadSize}
              onChange={(e) => setSettings({...settings, maxUploadSize: parseInt(e.target.value)})}
              className="w-full bg-white/5 rounded-lg px-4 py-3 text-white outline-none focus:border-blue-500/50 border border-transparent"
              min="1"
              max="100"
            />
          </div>
          <div>
            <label className="block text-sm mb-2 text-white/70">Session timeout (phút)</label>
            <input
              type="number"
              value={settings.sessionTimeout}
              onChange={(e) => setSettings({...settings, sessionTimeout: parseInt(e.target.value)})}
              className="w-full bg-white/5 rounded-lg px-4 py-3 text-white outline-none focus:border-blue-500/50 border border-transparent"
              min="5"
              max="120"
            />
          </div>
          <div>
            <label className="block text-sm mb-2 text-white/70">API Rate Limit (req/min)</label>
            <input
              type="number"
              value={settings.apiRateLimit}
              onChange={(e) => setSettings({...settings, apiRateLimit: parseInt(e.target.value)})}
              className="w-full bg-white/5 rounded-lg px-4 py-3 text-white outline-none focus:border-blue-500/50 border border-transparent"
              min="10"
              max="1000"
            />
          </div>
        </div>
      </div>

      {/* Database Sync */}
      <div className="bg-gradient-to-br from-white/10 to-white/5 backdrop-blur-sm rounded-2xl border border-white/10 p-6">
        <h3 className="text-lg font-semibold mb-4 text-white">Đồng bộ dữ liệu</h3>
        <div className="space-y-3">
          <div className="flex items-center justify-between p-4 rounded-lg bg-white/5 border border-white/10">
            <div>
              <div className="font-medium text-white">🔗 MySQL ↔ Firestore</div>
              <div className="text-sm text-white/50 mt-1">Lần cuối: 2 phút trước</div>
            </div>
            <span className="px-3 py-1.5 rounded-full bg-gradient-to-r from-green-500/20 to-emerald-500/20 border border-green-500/30 text-green-300 text-xs font-semibold">
              ✓ Đã đồng bộ
            </span>
          </div>

          <button className="w-full px-4 py-3 rounded-lg bg-gradient-to-r from-blue-500 to-cyan-500 hover:opacity-90 font-semibold transition-all">
            🔄 Đồng bộ ngay
          </button>
        </div>
        <p className="text-xs text-white/50 mt-3">💡 Dữ liệu sẽ được đồng bộ giữa MySQL và Firebase Firestore</p>
      </div>

      {/* Save Button */}
      <div className="flex gap-3">
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex-1 px-6 py-3 rounded-lg bg-gradient-to-r from-orange-500 to-blue-800 hover:opacity-90 font-semibold text-white disabled:opacity-50 transition-all"
        >
          {saving ? '⏳ Đang lưu...' : '💾 Lưu tất cả cài đặt'}
        </button>
        <button onClick={() => loadSettings()} className="px-6 py-3 rounded-lg bg-white/10 hover:bg-white/20 font-semibold text-white transition-colors">
          🔄 Khôi phục
        </button>
      </div>
    </div>
  )
}
