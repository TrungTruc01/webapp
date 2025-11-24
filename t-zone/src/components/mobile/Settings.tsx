import { Box, Button, Container, IconButton, Paper, Stack, Typography, Dialog, DialogTitle, DialogContent, DialogContentText, DialogActions, Divider, FormControlLabel, Switch, TextField, List, ListItem, ListItemText, FormControl, InputLabel, Select, MenuItem, RadioGroup, Radio, FormLabel, Accordion, AccordionSummary, AccordionDetails, FormGroup, Checkbox, Snackbar, Alert, InputAdornment, Tooltip } from '@mui/material'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import SecurityIcon from '@mui/icons-material/Security'
import NotificationsActiveIcon from '@mui/icons-material/NotificationsActive'
import ColorLensIcon from '@mui/icons-material/ColorLens'
import NotificationsIcon from '@mui/icons-material/Notifications'
import HelpCenterIcon from '@mui/icons-material/HelpCenter'
import SupportAgentIcon from '@mui/icons-material/SupportAgent'
import LogoutIcon from '@mui/icons-material/Logout'
import DevicesOtherIcon from '@mui/icons-material/DevicesOther'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline'
import AccessTimeIcon from '@mui/icons-material/AccessTime'
import ArrowBackIosNewIcon from '@mui/icons-material/ArrowBackIosNew'
import OpacityIcon from '@mui/icons-material/Opacity'
import SelfImprovementIcon from '@mui/icons-material/SelfImprovement'
import LanguageIcon from '@mui/icons-material/Language'
import LockIcon from '@mui/icons-material/Lock'
import VpnKeyIcon from '@mui/icons-material/VpnKey'
import Visibility from '@mui/icons-material/Visibility'
import VisibilityOff from '@mui/icons-material/VisibilityOff'
import SmartToyIcon from '@mui/icons-material/SmartToy'
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined'
import { useLocation, useNavigate } from 'react-router-dom'
import { useUserData } from '../../services/userData.tsx'
import { signOut, signInWithEmailAndPassword } from 'firebase/auth'
import { getFirebase } from '../../lib/firebase'
import { useState, useEffect, useRef } from 'react'
import { useTwoFactor } from '../../hooks/useTwoFactor'
import { useDevices } from '../../hooks/useDevices'
import { useReminders } from '../../hooks/useReminders'
import { formatLastActive } from '../../services/deviceService'
import { changePassword, validatePasswordStrength } from '../../services/passwordService'
import { applyUserPreferences, type UserPreferences } from '../../utils/applyUserPreferences'
import { sendNotificationPreview } from '../../services/pushNotifications'
import { submitSupportTicket, type SupportCategory, type SupportPriority } from '../../services/supportService'

export function Settings() {
  const navigate = useNavigate()
  const location = useLocation()
  const sub = location.pathname.split('/')[2] || ''
  const { data, save, uid, username } = useUserData()

  // Hooks cho xác thực
  const twoFactor = useTwoFactor(uid ?? null, username ?? null)
  const devices = useDevices(uid)
  const reminders = useReminders(uid)

  // Scroll to top when component mounts
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  // Tự động lưu thiết bị hiện tại khi vào trang Settings
  useEffect(() => {
    if (uid && sub === 'security') {
      devices.saveCurrentDevice()
    }
  }, [uid, sub])

  useEffect(() => {
    if (!data?.preferences) return
    const prefs = data.preferences as UserPreferences & {
      distanceUnit?: string
      energyUnit?: string
      aiMode?: 'friendly' | 'strict' | 'cold'
      notifications?: {
        all?: boolean
        challenge?: boolean
        weekly?: boolean
        goals?: boolean
      }
    }
    if (prefs.darkMode !== undefined) setDarkMode(!!prefs.darkMode)
    if (prefs.fontSize) setFontSize(prefs.fontSize)
    if (prefs.language) setLanguage(prefs.language)
    if (prefs.aiMode) {
      setAiMode(prefs.aiMode)
      // Sync aiMode to localStorage for immediate use by AI chat
      try {
        const currentPrefs = JSON.parse(localStorage.getItem('tz-preferences') || '{}')
        localStorage.setItem('tz-preferences', JSON.stringify({ ...currentPrefs, aiMode: prefs.aiMode }))
      } catch {}
    }
    applyUserPreferences(prefs)
    if (prefs.distanceUnit) setDistanceUnit(prefs.distanceUnit)
    if (prefs.energyUnit) setEnergyUnit(prefs.energyUnit)
    const notificationPrefs = prefs.notifications
    if (notificationPrefs) {
      setNotifAll(notificationPrefs.all ?? true)
      setNotifChallenge(notificationPrefs.challenge ?? true)
      setNotifWeekly(notificationPrefs.weekly ?? true)
      setNotifGoals(notificationPrefs.goals ?? false)
    } else {
      setNotifAll(true)
      setNotifChallenge(true)
      setNotifWeekly(true)
      setNotifGoals(false)
    }
  }, [data?.preferences])

  // AppBar removed; keeping placeholders for previous handlers removed

  const items = [
    { key: 'security', icon: <SecurityIcon />, title: 'Bảo mật đăng nhập' },
    { key: 'reminders', icon: <NotificationsActiveIcon />, title: 'Cài đặt nhắc nhở' },
    { key: 'notifications', icon: <NotificationsIcon />, title: 'Cài đặt thông báo' },
    { key: 'ai', icon: <SmartToyIcon />, title: 'Cài đặt AI' },
    { key: 'support', icon: <HelpCenterIcon />, title: 'Trung tâm hỗ trợ' },
  ]

  

  // Local demo states for subpages
  const [twoFA_SMS, setTwoFA_SMS] = useState<boolean>(false)
  const [twoFA_Email, setTwoFA_Email] = useState<boolean>(false)
  const [changePwdOpen, setChangePwdOpen] = useState(false)
  const [alertMessage, setAlertMessage] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null)
  const [faceIdEnabled, setFaceIdEnabled] = useState(localStorage.getItem('tz_biometric_enabled') === 'true')
  
  // Face ID password dialog states
  const [faceIdPasswordDialog, setFaceIdPasswordDialog] = useState(false)
  const [faceIdPassword, setFaceIdPassword] = useState('')
  const [showFaceIdPassword, setShowFaceIdPassword] = useState(false)
  const [faceIdPasswordError, setFaceIdPasswordError] = useState('')
  const [savingFaceId, setSavingFaceId] = useState(false)
  
  // Listen for localStorage changes to update Face ID state
  useEffect(() => {
    const handleStorageChange = () => {
      setFaceIdEnabled(localStorage.getItem('tz_biometric_enabled') === 'true')
    }
    window.addEventListener('storage', handleStorageChange)
    return () => window.removeEventListener('storage', handleStorageChange)
  }, [])
  const [supportDialogOpen, setSupportDialogOpen] = useState(false)
  const [supportMode, setSupportMode] = useState<'ticket' | 'chat'>('ticket')
  const [supportSubmitting, setSupportSubmitting] = useState(false)
  const [supportError, setSupportError] = useState<string | null>(null)
  const [supportForm, setSupportForm] = useState<{
    subject: string
    message: string
    category: SupportCategory
    priority: SupportPriority
  }>({
    subject: '',
    message: '',
    category: 'account',
    priority: 'medium',
  })
  
  // Password change states
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [passwordStrength, setPasswordStrength] = useState<{ strength: 'weak' | 'medium' | 'strong'; message: string } | null>(null)
  const [changingPassword, setChangingPassword] = useState(false)

  // Handle Face ID enable/disable
  const handleEnableFaceId = async () => {
    if (!faceIdPassword) {
      setFaceIdPasswordError('Vui lòng nhập mật khẩu')
      return
    }

    setSavingFaceId(true)
    setFaceIdPasswordError('')

    try {
      const { auth } = getFirebase()
      const user = auth.currentUser
      
      if (!user?.email) {
        throw new Error('Không tìm thấy thông tin người dùng')
      }

      // Verify password by signing in
      await signInWithEmailAndPassword(auth, user.email, faceIdPassword)

      // Check if WebAuthn is supported
      if (!window.PublicKeyCredential) {
        throw new Error('Thiết bị không hỗ trợ Face ID/Touch ID')
      }

      // Create WebAuthn credential (this will trigger Face ID/Touch ID on iOS)
      const challenge = new Uint8Array(32)
      crypto.getRandomValues(challenge)
      
      // Get the correct RP ID (remove port if localhost)
      let rpId = window.location.hostname
      if (rpId === 'localhost' || rpId === '127.0.0.1') {
        rpId = 'localhost'
      }
      
      const publicKeyCredentialCreationOptions: PublicKeyCredentialCreationOptions = {
        challenge,
        rp: {
          name: 'T-Zone',
          id: rpId,
        },
        user: {
          id: new TextEncoder().encode(user.uid),
          name: user.email,
          displayName: user.displayName || user.email,
        },
        pubKeyCredParams: [
          { alg: -7, type: 'public-key' },  // ES256
          { alg: -257, type: 'public-key' }, // RS256
        ],
        authenticatorSelection: {
          authenticatorAttachment: 'platform', // Use platform authenticator (Face ID/Touch ID)
          userVerification: 'required',
        },
        timeout: 60000,
      }

      const credential = await navigator.credentials.create({
        publicKey: publicKeyCredentialCreationOptions,
      }) as PublicKeyCredential

      if (!credential) {
        throw new Error('Không thể tạo credential')
      }

      // Save credential ID and password
      // Convert rawId ArrayBuffer to base64 for storage
      const rawIdArray = new Uint8Array(credential.rawId)
      const credentialIdBase64 = btoa(String.fromCharCode(...rawIdArray))
      
      const encodedPassword = btoa(faceIdPassword)
      localStorage.setItem('tz_biometric_password', encodedPassword)
      localStorage.setItem('tz_biometric_credential_id', credentialIdBase64)
      localStorage.setItem('tz_biometric_enabled', 'true')
      localStorage.setItem('tz_remembered_email', user.email)
      
      setFaceIdEnabled(true)
      setFaceIdPasswordDialog(false)
      setFaceIdPassword('')
      setShowFaceIdPassword(false)
      
      setAlertMessage({ 
        type: 'success', 
        text: '✅ Đã bật Face ID thành công!' 
      })
    } catch (error: any) {
      console.error('Face ID enable error:', error)
      let errorMsg = 'Không thể kích hoạt Face ID'
      
      if (error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
        errorMsg = 'Mật khẩu không chính xác'
      } else if (error.code === 'auth/too-many-requests') {
        errorMsg = 'Quá nhiều lần thử. Vui lòng thử lại sau'
      } else if (error.name === 'NotSupportedError') {
        errorMsg = 'Thiết bị không hỗ trợ Face ID/Touch ID'
      } else if (error.name === 'NotAllowedError') {
        errorMsg = 'Người dùng từ chối hoặc timeout'
      }
      
      setFaceIdPasswordError(errorMsg)
    } finally {
      setSavingFaceId(false)
    }
  }

  const handleDisableFaceId = () => {
    localStorage.removeItem('tz_biometric_enabled')
    localStorage.removeItem('tz_biometric_password')
    localStorage.removeItem('tz_biometric_credential_id')
    setFaceIdEnabled(false)
    setAlertMessage({ 
      type: 'info', 
      text: '❌ Đã tắt Face ID và xóa thông tin đã lưu.' 
    })
  }

  // Đồng bộ state từ hook khi settings được load từ server
  const prevSettingsRef = useRef<string>('')
  useEffect(() => {
    // Chỉ sync khi không đang loading
    if (!twoFactor.loading) {
      // Tạo key để so sánh xem settings có thay đổi không
      const settingsKey = `${twoFactor.isEnabled}-${twoFactor.methods?.sms || false}-${twoFactor.methods?.email || false}`
      
      // Chỉ sync nếu settings thay đổi
      if (settingsKey !== prevSettingsRef.current) {
        if (twoFactor.isEnabled && twoFactor.methods) {
          // Khi 2FA đã bật, sync từ server
          setTwoFA_SMS(twoFactor.methods.sms)
          setTwoFA_Email(twoFactor.methods.email)
        } else {
          // Khi 2FA chưa bật hoặc không có settings, reset về false
          setTwoFA_SMS(false)
          setTwoFA_Email(false)
        }
        prevSettingsRef.current = settingsKey
      }
    }
  }, [twoFactor.loading, twoFactor.isEnabled, twoFactor.methods?.sms, twoFactor.methods?.email])
  
  // Reset ref khi userId thay đổi (user khác đăng nhập)
  useEffect(() => {
    prevSettingsRef.current = ''
  }, [uid])
  
  // Yêu cầu quyền notification khi vào trang reminders
  useEffect(() => {
    if (sub === 'reminders' && !reminders.hasPermission) {
      reminders.requestPermission().then((granted) => {
        if (!granted) {
          setAlertMessage({
            type: 'error',
            text: 'Vui lòng cho phép thông báo để sử dụng tính năng nhắc nhở. Kiểm tra cài đặt trình duyệt của bạn.',
          })
        }
      })
    }
  }, [sub, reminders.hasPermission])
  
  const [darkMode, setDarkMode] = useState(true)
  const [fontSize, setFontSize] = useState('md')
  const [language, setLanguage] = useState('vi')
  const [distanceUnit, setDistanceUnit] = useState('km')
  const [energyUnit, setEnergyUnit] = useState('kcal')
  const [intensity, setIntensity] = useState('medium')
  const [notifAll, setNotifAll] = useState(true)
  const [notifChallenge, setNotifChallenge] = useState(true)
  const [notifWeekly, setNotifWeekly] = useState(true)
  const [notifGoals, setNotifGoals] = useState(false)
  const [logoutOpen, setLogoutOpen] = useState(false)
  const [aiMode, setAiMode] = useState<'friendly' | 'strict' | 'cold'>('friendly')

  const persistNotificationSettings = async (next: { all: boolean; challenge: boolean; weekly: boolean; goals: boolean }, showSuccess = false) => {
    const prefs = {
      ...(data?.preferences || {}),
      notifications: next,
    }
    try {
      await save({ preferences: prefs })
      if (showSuccess) {
        setAlertMessage({ type: 'success', text: 'Đã cập nhật cài đặt thông báo!' })
      }
    } catch (err) {
      setAlertMessage({ type: 'error', text: 'Không thể lưu cài đặt thông báo' })
    }
  }

  useEffect(() => {
    if (typeof document === 'undefined') return
    // Allow scrolling on Settings page
    document.body.style.overflow = ''
    document.documentElement.style.overflow = ''
    return () => {
      document.body.style.overflow = ''
      document.documentElement.style.overflow = ''
    }
  }, [sub])

  const openSupportDialog = (mode: 'ticket' | 'chat') => {
    setSupportMode(mode)
    setSupportError(null)
    setSupportForm({
      subject: mode === 'chat' ? 'Chat nhanh với hỗ trợ' : 'Yêu cầu hỗ trợ',
      message: '',
      category: mode === 'chat' ? 'other' : 'account',
      priority: mode === 'chat' ? 'urgent' : 'medium',
    })
    setSupportDialogOpen(true)
  }

  const handleSubmitSupport = async () => {
    if (!uid) {
      setSupportError('Bạn cần đăng nhập để gửi yêu cầu hỗ trợ.')
      return
    }
    if (!supportForm.message.trim()) {
      setSupportError('Vui lòng mô tả vấn đề hoặc câu hỏi của bạn.')
      return
    }

    try {
      setSupportSubmitting(true)
      setSupportError(null)
      const { auth } = getFirebase()
      const email = data?.email || auth.currentUser?.email || ''
      const displayName =
        username ||
        data?.fullName ||
        data?.name ||
        auth.currentUser?.displayName ||
        (email ? email.split('@')[0] : '') ||
        'Người dùng'

      await submitSupportTicket({
        userId: uid,
        username: displayName,
        email,
        subject: supportForm.subject || (supportMode === 'chat' ? 'Chat nhanh với hỗ trợ' : 'Yêu cầu hỗ trợ'),
        message: supportForm.message.trim(),
        category: supportForm.category,
        priority: supportForm.priority,
        metadata: {
          mode: supportMode,
          from: 'mobile_settings_support',
        },
      })

      setSupportDialogOpen(false)
      setSupportForm({
        subject: '',
        message: '',
        category: 'account',
        priority: 'medium',
      })
      setAlertMessage({
        type: 'success',
        text: 'Đã gửi yêu cầu hỗ trợ. Bộ phận CSKH sẽ liên hệ sớm nhất!',
      })
    } catch (error) {
      console.error('[Support] Submit error:', error)
      setSupportError('Không thể gửi yêu cầu lúc này. Vui lòng thử lại sau.')
    } finally {
      setSupportSubmitting(false)
    }
  }


  return (
    <Box sx={{ 
      bgcolor: '#0F1115', 
      minHeight: '100dvh',
      height: '100dvh',
      width: '100vw',
      maxWidth: '100vw',
      margin: 0,
      padding: 0,
      boxSizing: 'border-box',
      overflowY: 'auto',
      overflowX: 'hidden',
      position: 'relative',
      left: 0,
      right: 0,
      '&::before': {
        content: '""',
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'radial-gradient(circle at 20% 30%, rgba(0, 255, 198, 0.08) 0%, transparent 50%), radial-gradient(circle at 80% 70%, rgba(0, 255, 198, 0.05) 0%, transparent 50%)',
        pointerEvents: 'none',
        zIndex: 0
      },
      '@keyframes fadeSlideIn': {
        '0%': {
          opacity: 0,
          transform: 'translateY(20px)'
        },
        '100%': {
          opacity: 1,
          transform: 'translateY(0)'
        }
      }
    }}>
      <Container 
        maxWidth={false}
        disableGutters
        sx={{ 
          px: 0, 
          py: 0, 
          pb: sub ? 14 : 8, 
          position: 'relative', 
          zIndex: 1,
          width: '100%',
          margin: 0,
          marginLeft: 0,
          marginRight: 0,
          marginTop: 0,
          marginBottom: 0,
          paddingLeft: 0,
          paddingRight: 0,
          paddingTop: 0
        }}
      >
        {/* Header */}
        <Stack direction="row" alignItems="center" spacing={2} sx={{ mb: 4, px: 2, pt: 2 }}>
          <IconButton 
            onClick={() => navigate(-1)}
            sx={{
              bgcolor: 'rgba(255,255,255,0.05)',
              backdropFilter: 'blur(10px)',
              border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: '12px',
              width: 44,
              height: 44,
              transition: 'all 0.3s ease',
              '&:hover': {
                
                border: '1px solid rgba(0, 255, 198, 0.3)',
                boxShadow: '0 0 20px rgba(0, 255, 198, 0.2)'
              }
            }}
          >
            <ArrowBackIosNewIcon sx={{ fontSize: 18, color: '#EAEAEA' }} />
        </IconButton>
        <Typography 
          variant="h5" 
          fontWeight={700} 
          sx={{ 
            flex: 1,
            color: '#F9F9F9',
            fontFamily: 'Poppins, Inter, sans-serif',
            background: 'linear-gradient(135deg, #F9F9F9, #00FFB2)',
            backgroundClip: 'text',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}
        >
            ⚙️ Cài đặt
          </Typography>
          </Stack>

        {!sub ? (
          <Stack spacing={2.5} sx={{ px: 2 }}>
            {items.map((it, index) => {
              return (
                <Paper 
                  key={it.key}
                  elevation={0}
                  onClick={() => navigate(`/settings/${it.key}`)}
                  sx={{ 
                    p: 3,
                    borderRadius: '20px',
                    background: 'rgba(43, 43, 43, 0.4)',
                    backdropFilter: 'blur(25px)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    cursor: 'pointer',
                    position: 'relative',
                    overflow: 'hidden',
                    transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
                    animation: `fadeSlideIn 0.5s ease-out ${index * 0.1}s both`,
                    '&::before': {
                      content: '""',
                      position: 'absolute',
                      top: 0,
                      left: -100,
                      width: '100px',
                      height: '100%',
                      background: 'linear-gradient(90deg, transparent, rgba(0, 255, 198, 0.1), transparent)',
                      transition: 'left 0.5s ease',
                    },
                    '&:hover': {
                      background: 'rgba(43, 43, 43, 0.6)',
                      border: '1px solid rgba(0, 255, 198, 0.4)',
                      transform: 'translateX(4px)',
                      boxShadow: '0 8px 32px rgba(0, 255, 198, 0.15)',
                      '&::before': {
                        left: '100%'
                      },
                      '& .icon-box': {
                        background: 'rgba(0, 255, 198, 0.15)',
                        border: '1px solid rgba(0, 255, 198, 0.4)',
                        boxShadow: '0 0 20px rgba(0, 255, 198, 0.3)',
                        color: '#00FFC6'
                      }
                    }
                  }}
                >
                  <Stack direction="row" alignItems="center" spacing={2.5}>
                    <Box 
                      className="icon-box"
                      sx={{ 
                      width: 56,
                      height: 56,
                        borderRadius: '16px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                        background: 'rgba(255,255,255,0.08)',
                        border: '1px solid rgba(255,255,255,0.12)',
                        fontSize: '24px',
                        color: '#EAEAEA',
                        transition: 'all 0.3s ease',
                        filter: 'drop-shadow(0 0 8px rgba(255, 255, 255, 0.1))'
                      }}
                    >
                      {it.icon}
                    </Box>
                    <Typography 
                      variant="subtitle1" 
                      sx={{ 
                        flex: 1, 
                        fontWeight: 600, 
                        fontSize: '16px',
                        fontFamily: 'Poppins, Inter, sans-serif',
                        color: '#EAEAEA'
                      }}
                    >
                      {it.title}
                    </Typography>
                    <ChevronRightIcon sx={{ opacity: 0.6, color: '#EAEAEA', fontSize: 28 }} />
                  </Stack>  
                </Paper>
              )
            })}

            {/* Logout Button */}
            <Button 
              fullWidth
              variant="outlined"
              startIcon={<LogoutIcon />}
              onClick={()=>setLogoutOpen(true)}
              sx={{ 
                mt: 3,
                mb: 2,
                py: 2.5,
                borderRadius: '20px',
                background: 'rgba(239, 68, 68, 0.08)',
                color: '#ef4444',
                fontWeight: 700,
                fontSize: '16px',
                fontFamily: 'Poppins, Inter, sans-serif',
                textTransform: 'none',
                border: '1px solid rgba(239, 68, 68, 0.3)',
                backdropFilter: 'blur(25px)',
                boxShadow: 'none',
                transition: 'all 0.3s ease',
                '&:hover': {
                  background: 'rgba(239, 68, 68, 0.15)',
                  border: '1px solid rgba(239, 68, 68, 0.5)',
                  boxShadow: '0 4px 20px rgba(239, 68, 68, 0.25)',
                  transform: 'translateY(-2px)',
                  color: '#ff5555'
                }
              }}
            >
              Đăng xuất
            </Button>
          </Stack>
        ) : (
          sub === 'security' ? (
            <Stack spacing={3} sx={{ px: 2 }}>
              <Typography 
                variant="h6" 
                sx={{ 
                  fontWeight: 700, 
                  fontSize: '20px',
                  fontFamily: 'Poppins, Inter, sans-serif',
                  color: '#EAEAEA',
                  mb: 1
                }}
              >
                🛡️ Bảo mật đăng nhập
              </Typography>

              {/* Đổi mật khẩu */}
              <Accordion 
                elevation={0} 
                disableGutters 
                expanded={changePwdOpen} 
                onChange={(_,exp)=>setChangePwdOpen(exp)} 
                sx={{ 
                  background: 'rgba(43, 43, 43, 0.4)', 
                  backdropFilter: 'blur(25px)',
                  border: '1px solid rgba(255,255,255,0.1)', 
                  borderRadius: '20px', 
                  '&:before': { display: 'none' },
                  transition: 'all 0.3s ease',
                  '&:hover': {
                    border: '1px solid rgba(0, 255, 198, 0.3)',
                    boxShadow: '0 4px 20px rgba(0, 255, 198, 0.1)'
                  }
                }}
              >
                <AccordionSummary 
                  expandIcon={<ExpandMoreIcon sx={{ color: '#00FFC6' }} />}
                  sx={{ px: 3, py: 1.5, borderRadius: '20px' }}
                >
                  <Stack direction="row" spacing={2} alignItems="center">
                    <Box sx={{
                      width: 40,
                      height: 40,
                      borderRadius: '12px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: 'rgba(255,255,255,0.08)',
                      border: '1px solid rgba(255,255,255,0.12)',
                    }}>
                      <LockIcon sx={{ fontSize: 20, color: '#EAEAEA' }} />
                    </Box>
                    <Typography fontWeight={600} fontSize="15px" fontFamily="Poppins, Inter, sans-serif" color="#EAEAEA">
                      Đổi mật khẩu
                    </Typography>
                  </Stack>
                </AccordionSummary>
                <AccordionDetails sx={{ px: 3, pb: 3 }}>
                  <Stack spacing={2}>
                    <TextField 
                      size="small" 
                      type="password" 
                      label="Mật khẩu hiện tại" 
                      value={currentPassword || ''}
                      onChange={(e) => {
                        setCurrentPassword(e.target.value)
                        setPasswordError(null)
                      }}
                      error={!!passwordError && passwordError.includes('hiện tại')}
                      helperText={passwordError && passwordError.includes('hiện tại') ? passwordError : ''}
                      fullWidth
                      disabled={changingPassword}
                      sx={{
                        '& .MuiOutlinedInput-root': {
                          borderRadius: '12px',
                          background: 'rgba(0,0,0,0.2)',
                          backdropFilter: 'blur(10px)',
                          '& fieldset': { borderColor: 'rgba(255,255,255,0.15)' },
                          '&:hover fieldset': { borderColor: 'rgba(0, 255, 198, 0.3)' },
                          '&.Mui-focused fieldset': { borderColor: 'rgba(0, 255, 198, 0.5)' }
                        },
                        '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.6)' },
                        '& input': { color: '#EAEAEA' },
                        '& .MuiFormHelperText-root': {
                          color: '#ef4444',
                          fontSize: '12px'
                        }
                      }}
                    />
                    <TextField 
                      size="small" 
                      type="password" 
                      label="Mật khẩu mới" 
                      value={newPassword || ''}
                      onChange={(e) => {
                        setNewPassword(e.target.value)
                        setPasswordError(null)
                        // Kiểm tra độ mạnh mật khẩu
                        if (e.target.value.length > 0) {
                          const validation = validatePasswordStrength(e.target.value)
                          setPasswordStrength({
                            strength: validation.strength,
                            message: validation.message
                          })
                        } else {
                          setPasswordStrength(null)
                        }
                      }}
                      error={!!passwordError && passwordError.includes('mới')}
                      helperText={passwordError && passwordError.includes('mới') ? passwordError : ''}
                      fullWidth
                      disabled={changingPassword}
                      sx={{
                        '& .MuiOutlinedInput-root': {
                          borderRadius: '12px',
                          background: 'rgba(0,0,0,0.2)',
                          backdropFilter: 'blur(10px)',
                          '& fieldset': { borderColor: 'rgba(255,255,255,0.15)' },
                          '&:hover fieldset': { borderColor: 'rgba(0, 255, 198, 0.3)' },
                          '&.Mui-focused fieldset': { borderColor: 'rgba(0, 255, 198, 0.5)' }
                        },
                        '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.6)' },
                        '& input': { color: '#EAEAEA' },
                        '& .MuiFormHelperText-root': {
                          color: '#ef4444',
                          fontSize: '12px'
                        }
                      }}
                    />
                    {passwordStrength && (
                      <Paper
                        elevation={0}
                        sx={{
                          p: 1.5,
                          borderRadius: '10px',
                          background: passwordStrength.strength === 'strong'
                            ? 'rgba(0, 255, 198, 0.1)'
                            : passwordStrength.strength === 'medium'
                            ? 'rgba(255, 193, 7, 0.1)'
                            : 'rgba(239, 68, 68, 0.1)',
                          border: `1px solid ${
                            passwordStrength.strength === 'strong'
                              ? 'rgba(0, 255, 198, 0.3)'
                              : passwordStrength.strength === 'medium'
                              ? 'rgba(255, 193, 7, 0.3)'
                              : 'rgba(239, 68, 68, 0.3)'
                          }`,
                        }}
                      >
                        <Typography
                          sx={{
                            fontSize: '12px',
                            color: passwordStrength.strength === 'strong'
                              ? '#00FFC6'
                              : passwordStrength.strength === 'medium'
                              ? '#ffc107'
                              : '#ef4444',
                            fontWeight: 500,
                          }}
                        >
                          {passwordStrength.strength === 'strong' && '✅ '}
                          {passwordStrength.strength === 'medium' && '⚠️ '}
                          {passwordStrength.strength === 'weak' && '❌ '}
                          {passwordStrength.message}
                        </Typography>
                      </Paper>
                    )}
                    <TextField 
                      size="small" 
                      type="password" 
                      label="Nhập lại mật khẩu mới" 
                      value={confirmPassword || ''}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value)
                        setPasswordError(null)
                        // Kiểm tra khớp mật khẩu
                        if (e.target.value && e.target.value !== newPassword) {
                          setPasswordError('Mật khẩu xác nhận không khớp')
                        } else {
                          setPasswordError(null)
                        }
                      }}
                      error={!!passwordError && (passwordError.includes('khớp') || passwordError.includes('xác nhận'))}
                      helperText={passwordError && (passwordError.includes('khớp') || passwordError.includes('xác nhận')) ? passwordError : ''}
                      fullWidth
                      disabled={changingPassword}
                      sx={{
                        '& .MuiOutlinedInput-root': {
                          borderRadius: '12px',
                          background: 'rgba(0,0,0,0.2)',
                          backdropFilter: 'blur(10px)',
                          '& fieldset': { borderColor: 'rgba(255,255,255,0.15)' },
                          '&:hover fieldset': { borderColor: 'rgba(0, 255, 198, 0.3)' },
                          '&.Mui-focused fieldset': { borderColor: 'rgba(0, 255, 198, 0.5)' }
                        },
                        '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.6)' },
                        '& input': { color: '#EAEAEA' },
                        '& .MuiFormHelperText-root': {
                          color: '#ef4444',
                          fontSize: '12px'
                        }
                      }}
                    />
                    <Button 
                      variant="contained" 
                      fullWidth
                      disabled={changingPassword || !currentPassword || !newPassword || !confirmPassword}
                      onClick={async () => {
                        setPasswordError(null)
                        setChangingPassword(true)
                        
                        try {
                          const result = await changePassword(currentPassword, newPassword, confirmPassword)
                          
                          if (result.success) {
                            setAlertMessage({ type: 'success', text: 'Đã đổi mật khẩu thành công!' })
                            // Reset form
                            setCurrentPassword('')
                            setNewPassword('')
                            setConfirmPassword('')
                            setPasswordStrength(null)
                            // Đóng accordion
                            setChangePwdOpen(false)
                          } else {
                            setPasswordError(result.error || 'Không thể đổi mật khẩu')
                            setAlertMessage({ type: 'error', text: result.error || 'Không thể đổi mật khẩu' })
                          }
                        } catch (error) {
                          setPasswordError('Đã xảy ra lỗi. Vui lòng thử lại')
                          setAlertMessage({ type: 'error', text: 'Đã xảy ra lỗi. Vui lòng thử lại' })
                        } finally {
                          setChangingPassword(false)
                        }
                      }}
                      sx={{
                        py: 1.5,
                        borderRadius: '12px',
                        background: 'linear-gradient(135deg, rgba(0, 255, 198, 0.8), rgba(0, 180, 150, 0.8))',
                        fontWeight: 600,
                        fontSize: '14px',
                        textTransform: 'none',
                        fontFamily: 'Poppins, Inter, sans-serif',
                        boxShadow: '0 4px 16px rgba(0, 255, 198, 0.3)',
                        '&:hover': {
                          background: 'linear-gradient(135deg, rgba(0, 255, 198, 0.9), rgba(0, 180, 150, 0.9))',
                          boxShadow: '0 6px 20px rgba(0, 255, 198, 0.4)'
                        },
                        '&:disabled': {
                          opacity: 0.5,
                          cursor: 'not-allowed'
                        }
                      }}
                    >
                      {changingPassword ? 'Đang xử lý...' : 'Lưu'}
                    </Button>
                  </Stack>
                </AccordionDetails>
              </Accordion>

              {/* Face ID Toggle */}
              <Paper
                elevation={0}
                sx={{
                  p: 3,
                  borderRadius: '20px',
                  background: 'rgba(43, 43, 43, 0.4)',
                  backdropFilter: 'blur(25px)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  transition: 'all 0.3s ease',
                  '&:hover': {
                    border: '1px solid rgba(59, 130, 246, 0.3)',
                    boxShadow: '0 4px 20px rgba(59, 130, 246, 0.1)'
                  }
                }}
              >
                <Stack direction="row" alignItems="center" justifyContent="space-between">
                  <Stack direction="row" spacing={2} alignItems="center">
                    <Box sx={{
                      width: 40,
                      height: 40,
                      borderRadius: '12px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: 'rgba(59, 130, 246, 0.15)',
                      border: '1px solid rgba(59, 130, 246, 0.3)',
                    }}>
                      <Box sx={{ width: 20, height: 20, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M2 6V4a2 2 0 0 1 2-2h2M22 6V4a2 2 0 0 0-2-2h-2M2 18v2a2 2 0 0 0 2 2h2M22 18v2a2 2 0 0 1-2 2h-2"/>
                          <circle cx="9" cy="10" r="1" fill="#3b82f6"/>
                          <circle cx="15" cy="10" r="1" fill="#3b82f6"/>
                          <path d="M9 15c1 1 2 1.5 3 1.5s2-.5 3-1.5"/>
                        </svg>
                      </Box>
                    </Box>
                    <Box>
                      <Typography fontWeight={600} fontSize="15px" fontFamily="Poppins, Inter, sans-serif" color="#EAEAEA">
                        Đăng nhập Face ID
                      </Typography>
                      <Typography fontSize="12px" color="rgba(255,255,255,0.5)" fontFamily="Inter, sans-serif">
                        Đăng nhập nhanh bằng sinh trắc học
                      </Typography>
                    </Box>
                  </Stack>
                  <Switch
                    checked={faceIdEnabled}
                    onChange={(e) => {
                      if (e.target.checked) {
                        // Open dialog to enter password
                        setFaceIdPasswordDialog(true)
                        setFaceIdPassword('')
                        setFaceIdPasswordError('')
                        setShowFaceIdPassword(false)
                      } else {
                        // Disable Face ID
                        handleDisableFaceId()
                      }
                    }}
                    sx={{
                      '& .MuiSwitch-switchBase.Mui-checked': {
                        color: '#3b82f6',
                      },
                      '& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': {
                        backgroundColor: '#3b82f6',
                      },
                    }}
                  />
                </Stack>
              </Paper>

              {/* Thiết bị đăng nhập */}
              <Paper 
                elevation={0}
                sx={{ 
                  p: 3, 
                  background: 'rgba(43, 43, 43, 0.4)', 
                  backdropFilter: 'blur(25px)',
                  border: '1px solid rgba(255,255,255,0.1)', 
                  borderRadius: '20px',
                  transition: 'all 0.3s ease',
                  '&:hover': {
                    border: '1px solid rgba(0, 255, 198, 0.3)',
                    boxShadow: '0 4px 20px rgba(0, 255, 198, 0.1)'
                  }
                }}
              >
                <Typography 
                  variant="subtitle2" 
                  sx={{ 
                    mb: 2,
                    fontWeight: 600,
                    fontSize: '15px',
                    fontFamily: 'Poppins, Inter, sans-serif',
                    color: '#EAEAEA'
                  }}
                >
                  💻 Thiết bị đăng nhập
                </Typography>
                {devices.loading ? (
                  <Typography sx={{ color: 'rgba(255,255,255,0.5)', fontSize: '14px', textAlign: 'center', py: 2 }}>
                    Đang tải...
                  </Typography>
                ) : devices.devices.length === 0 ? (
                  <Typography sx={{ color: 'rgba(255,255,255,0.5)', fontSize: '14px', textAlign: 'center', py: 2 }}>
                    Chưa có thiết bị nào
                  </Typography>
                ) : (
                  <List dense sx={{ p: 0 }}>
                    {devices.devices.map((d) => (
                      <ListItem 
                        key={d.id || d.deviceId} 
                        secondaryAction={
                          !d.isCurrentDevice && (
                            <IconButton 
                              edge="end" 
                              onClick={async () => {
                                if (d.deviceId) {
                                  const result = await devices.remove(d.deviceId)
                                  if (result.success) {
                                    setAlertMessage({ type: 'success', text: 'Đã xóa thiết bị' })
                                  } else {
                                    setAlertMessage({ type: 'error', text: result.error || 'Không thể xóa thiết bị' })
                                  }
                                }
                              }}
                              disabled={devices.loading}
                              sx={{
                                color: '#ef4444',
                                '&:hover': {
                                  background: 'rgba(239, 68, 68, 0.15)',
                                  boxShadow: '0 0 12px rgba(239, 68, 68, 0.3)'
                                },
                                '&:disabled': {
                                  opacity: 0.5
                                }
                              }}
                            >
                              <DeleteOutlineIcon />
                            </IconButton>
                          )
                        }
                        sx={{
                          mb: 1.5,
                          py: 1.5,
                          px: 2,
                          background: d.isCurrentDevice ? 'rgba(0, 255, 198, 0.1)' : 'rgba(0,0,0,0.2)',
                          backdropFilter: 'blur(10px)',
                          borderRadius: '16px',
                          border: d.isCurrentDevice 
                            ? '1px solid rgba(0, 255, 198, 0.3)' 
                            : '1px solid rgba(255,255,255,0.08)',
                          transition: 'all 0.2s ease',
                          '&:hover': {
                            border: d.isCurrentDevice 
                              ? '1px solid rgba(0, 255, 198, 0.5)' 
                              : '1px solid rgba(255,255,255,0.15)',
                            background: d.isCurrentDevice 
                              ? 'rgba(0, 255, 198, 0.15)' 
                              : 'rgba(0,0,0,0.3)'
                          },
                          '&:last-child': { mb: 0 }
                        }}
                      >
                        <DevicesOtherIcon style={{ marginRight: 12, color: d.isCurrentDevice ? '#00FFC6' : '#EAEAEA', opacity: 0.8 }} />
                        <ListItemText 
                          primary={
                            <Stack direction="row" alignItems="center" spacing={1}>
                              <Typography
                                sx={{
                                  fontWeight: 600,
                                  fontSize: '14px',
                                  color: '#EAEAEA'
                                }}
                              >
                                {d.name}
                              </Typography>
                              {d.isCurrentDevice && (
                                <Typography
                                  sx={{
                                    fontSize: '11px',
                                    color: '#00FFC6',
                                    fontWeight: 600,
                                    px: 1,
                                    py: 0.3,
                                    borderRadius: '6px',
                                    background: 'rgba(0, 255, 198, 0.2)',
                                    border: '1px solid rgba(0, 255, 198, 0.3)'
                                  }}
                                >
                                  Thiết bị này
                                </Typography>
                              )}
                            </Stack>
                          }
                          secondary={`Hoạt động gần nhất: ${formatLastActive(d.lastActive)}`}
                          primaryTypographyProps={{
                            fontWeight: 600,
                            fontSize: '14px',
                            color: '#EAEAEA'
                          }}
                          secondaryTypographyProps={{
                            fontSize: '12px',
                            color: 'rgba(255,255,255,0.5)'
                          }}
                        />
                      </ListItem>
                    ))}
                  </List>
                )}
        </Paper>

              {/* Xác thực 2 bước */}
              <Paper 
                elevation={0}
                sx={{ 
                  p: 3, 
                  background: 'rgba(43, 43, 43, 0.4)', 
                  backdropFilter: 'blur(25px)',
                  border: '1px solid rgba(255,255,255,0.1)', 
                  borderRadius: '20px',
                  transition: 'all 0.3s ease',
                  '&:hover': {
                    border: '1px solid rgba(0, 255, 198, 0.3)',
                    boxShadow: '0 4px 20px rgba(0, 255, 198, 0.1)'
                  }
                }}
              >
                  <Stack spacing={2}>
                  <Stack direction="row" alignItems="center" justifyContent="space-between">
                    <Stack direction="row" spacing={2} alignItems="center">
                      <Box sx={{
                        width: 40,
                        height: 40,
                        borderRadius: '12px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background: 'rgba(255,255,255,0.08)',
                        border: '1px solid rgba(255,255,255,0.12)',
                      }}>
                        <VpnKeyIcon sx={{ fontSize: 20, color: '#EAEAEA' }} />
                      </Box>
                      <Typography 
                        variant="subtitle2"
                        fontWeight={600}
                        fontSize="15px"
                        fontFamily="Poppins, Inter, sans-serif"
                        color="#EAEAEA"
                      >
                        Xác thực 2 bước
                      </Typography>
                    </Stack>
                    <Switch 
                      checked={twoFactor.isEnabled} 
                      onChange={async (_, v) => {
                        if (v) {
                          // Khi bật: Kiểm tra xem đã chọn phương thức chưa
                          if (!twoFA_SMS && !twoFA_Email) {
                            setAlertMessage({ type: 'error', text: 'Vui lòng chọn ít nhất một phương thức xác thực' })
                            return
                          }
                          
                          // Bật 2FA với phương thức đã chọn
                          if (!uid || !data) {
                            setAlertMessage({ type: 'error', text: 'Vui lòng đăng nhập' })
                            return
                          }
                          
                          const phoneNumber = data.phone || ''
                          const email = data.email || ''
                          
                          const result = await twoFactor.enable(
                            { sms: twoFA_SMS, email: twoFA_Email },
                            twoFA_SMS ? phoneNumber : undefined,
                            twoFA_Email ? email : undefined
                          )
                          
                          if (result.success) {
                            setAlertMessage({ type: 'success', text: 'Đã bật xác thực 2 bước!' })
                          } else {
                            setAlertMessage({ type: 'error', text: result.error || 'Không thể bật' })
                          }
                        } else {
                          // Khi tắt
                          const result = await twoFactor.disable()
                          if (result.success) {
                            setAlertMessage({ type: 'success', text: 'Đã tắt xác thực 2 bước' })
                          } else {
                            setAlertMessage({ type: 'error', text: result.error || 'Không thể tắt' })
                          }
                        }
                      }}
                      disabled={twoFactor.loading}
                      sx={{
                        '& .MuiSwitch-switchBase.Mui-checked': {
                          color: '#00FFC6',
                          '& + .MuiSwitch-track': {
                            backgroundColor: '#00FFC6',
                            opacity: 0.5
                          }
                        },
                        '& .MuiSwitch-track': {
                          backgroundColor: 'rgba(255,255,255,0.2)'
                        }
                      }}
                    />
                  </Stack>
                  {(
                    <>
                      <FormLabel sx={{ mt: 1, color: 'rgba(255,255,255,0.7)', fontSize: '13px' }}>
                        Chọn phương thức
                      </FormLabel>
                      <FormGroup>
                        <FormControlLabel 
                          control={
                            <Checkbox 
                              checked={twoFA_SMS} 
                              onChange={(_, v)=>setTwoFA_SMS(v)}
                              disabled={twoFactor.loading}
                              sx={{
                                color: 'rgba(255,255,255,0.3)',
                                '&.Mui-checked': { color: '#00FFC6' }
                              }}
                            />
                          } 
                          label={<Typography sx={{ color: '#EAEAEA', fontSize: '14px' }}>SMS</Typography>}
                        />
                        <FormControlLabel 
                          control={
                            <Checkbox 
                              checked={twoFA_Email} 
                              onChange={(_, v)=>setTwoFA_Email(v)}
                              disabled={twoFactor.loading}
                              sx={{
                                color: 'rgba(255,255,255,0.3)',
                                '&.Mui-checked': { color: '#00FFC6' }
                              }}
                            />
                          } 
                          label={<Typography sx={{ color: '#EAEAEA', fontSize: '14px' }}>Email</Typography>}
                        />
                      </FormGroup>
                      {!twoFactor.isEnabled && (
                        <Typography 
                          variant="caption" 
                          sx={{ color: 'rgba(255,255,255,0.5)', fontSize: '12px', fontStyle: 'italic' }}
                        >
                          💡 Chọn phương thức và bật công tắc ở trên để kích hoạt xác thực 2 bước
                        </Typography>
                      )}
                      {twoFactor.isEnabled && (
                        <Stack spacing={1.5}>
                          <Paper
                            elevation={0}
                            sx={{
                              p: 1.5,
                              background: 'rgba(0, 255, 198, 0.1)',
                              borderRadius: '10px',
                              border: '1px solid rgba(0, 255, 198, 0.3)',
                            }}
                          >
                            <Typography sx={{ color: '#00FFC6', fontSize: '12px', fontWeight: 600 }}>
                              ✅ Xác thực 2 bước đã được bật
                            </Typography>
                            <Typography sx={{ color: 'rgba(255,255,255,0.6)', fontSize: '11px', mt: 0.5 }}>
                              Phương thức: {twoFA_SMS && 'SMS'} {twoFA_SMS && twoFA_Email && 'và'} {twoFA_Email && 'Email'}
                            </Typography>
                          </Paper>
                          <Button 
                            variant="outlined" 
                            size="small"
                            onClick={async () => {
                              if (!uid || !data) return
                              
                              const phoneNumber = data.phone || ''
                              const email = data.email || ''
                              
                              if (!twoFA_SMS && !twoFA_Email) {
                                setAlertMessage({ type: 'error', text: 'Vui lòng chọn ít nhất một phương thức' })
                                return
                              }
                              
                              const result = await twoFactor.enable(
                                { sms: twoFA_SMS, email: twoFA_Email },
                                twoFA_SMS ? phoneNumber : undefined,
                                twoFA_Email ? email : undefined
                              )
                              
                              if (result.success) {
                                setAlertMessage({ type: 'success', text: 'Đã cập nhật phương thức xác thực 2 bước!' })
                              } else {
                                setAlertMessage({ type: 'error', text: result.error || 'Không thể cập nhật' })
                              }
                            }}
                            disabled={twoFactor.loading}
                            sx={{ 
                              alignSelf: 'flex-start',
                              py: 0.8,
                              px: 2,
                              borderRadius: '10px',
                              border: '1px solid rgba(0, 255, 198, 0.4)',
                              color: '#00FFC6',
                              fontWeight: 600,
                              fontSize: '12px',
                              textTransform: 'none',
                              fontFamily: 'Poppins, Inter, sans-serif',
                              '&:hover': {
                                border: '1px solid rgba(0, 255, 198, 0.6)',
                                background: 'rgba(0, 255, 198, 0.1)',
                              }
                            }}
                          >
                            {twoFactor.loading ? 'Đang cập nhật...' : 'Cập nhật phương thức'}
                          </Button>
                        </Stack>
                      )}
                    </>
                  )}
                </Stack>
              </Paper>
            </Stack>
          ) : sub === 'reminders' ? (
            <Stack spacing={3} sx={{ px: 2 }}>
              <Typography 
                variant="h6" 
                sx={{ 
                  fontWeight: 700, 
                  fontSize: '20px',
                  fontFamily: 'Poppins, Inter, sans-serif',
                  color: '#EAEAEA',
                  mb: 1
                }}
              >
                ⏰ Cài đặt nhắc nhở
              </Typography>

              {/* Thông báo về quyền notification */}
              {typeof window !== 'undefined' && 'Notification' in window && !reminders.hasPermission && (
                <Paper
                  elevation={0}
                  sx={{
                    p: 2,
                    mb: 2,
                    borderRadius: '16px',
                    background: 'rgba(255, 193, 7, 0.1)',
                    border: '1px solid rgba(255, 193, 7, 0.3)',
                  }}
                >
                  <Stack direction="row" spacing={1.5} alignItems="flex-start">
                    <Typography sx={{ fontSize: '20px' }}>⚠️</Typography>
                    <Stack spacing={1} sx={{ flex: 1 }}>
                      <Typography sx={{ color: '#ffc107', fontWeight: 600, fontSize: '14px' }}>
                        Cần cho phép thông báo
                      </Typography>
                      <Typography sx={{ color: 'rgba(255,255,255,0.7)', fontSize: '12px' }}>
                        Để nhận nhắc nhở, vui lòng cho phép thông báo trong cài đặt trình duyệt của bạn.
                      </Typography>
                      <Button
                        size="small"
                        variant="outlined"
                        onClick={async () => {
                          const granted = await reminders.requestPermission()
                          if (granted) {
                            setAlertMessage({ type: 'success', text: 'Đã cho phép thông báo!' })
                          } else {
                            setAlertMessage({ type: 'error', text: 'Vui lòng cho phép thông báo trong cài đặt trình duyệt' })
                          }
                        }}
                        sx={{
                          alignSelf: 'flex-start',
                          mt: 1,
                          borderColor: '#ffc107',
                          color: '#ffc107',
                          fontSize: '12px',
                          '&:hover': {
                            borderColor: '#ffc107',
                            background: 'rgba(255, 193, 7, 0.1)',
                          }
                        }}
                      >
                        Cho phép thông báo
                      </Button>
                    </Stack>
                  </Stack>
                </Paper>
              )}

              <Paper 
                elevation={0}
                sx={{ 
                  p: 3, 
                  background: 'rgba(43, 43, 43, 0.4)', 
                  backdropFilter: 'blur(25px)',
                  border: '1px solid rgba(255,255,255,0.1)', 
                  borderRadius: '20px',
                  transition: 'all 0.3s ease',
                  '&:hover': {
                    border: '1px solid rgba(0, 255, 198, 0.3)',
                    boxShadow: '0 4px 20px rgba(0, 255, 198, 0.1)'
                  }
                }}
              >
                <Stack spacing={2.5}>
                  <Stack spacing={1.5}>
                    <Stack direction="row" alignItems="center" spacing={2}>
                      <Box sx={{
                        width: 40,
                        height: 40,
                        borderRadius: '12px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background: 'rgba(255,255,255,0.08)',
                        border: '1px solid rgba(255,255,255,0.12)',
                      }}>
                        <AccessTimeIcon sx={{ fontSize: 20, color: '#EAEAEA' }} />
                      </Box>
                      <Typography variant="subtitle2" fontWeight={600} fontSize="15px" fontFamily="Poppins, Inter, sans-serif" color="#EAEAEA">
                        Nhắc nhở tập luyện
                      </Typography>
                </Stack>
                    <FormControlLabel 
                      control={
                        <Switch 
                          checked={reminders.settings.workout.enabled} 
                          disabled={reminders.loading}
                          onChange={async (_, v) => {
                            const result = await reminders.save({
                              workout: { ...reminders.settings.workout, enabled: v }
                            })
                            if (result.success) {
                              setAlertMessage({ type: 'success', text: 'Đã cập nhật nhắc nhở tập luyện' })
                            } else {
                              setAlertMessage({ type: 'error', text: result.error || 'Không thể cập nhật' })
                            }
                          }}
                          sx={{
                            '& .MuiSwitch-switchBase.Mui-checked': {
                              color: '#00FFC6',
                              '& + .MuiSwitch-track': {
                                backgroundColor: '#00FFC6',
                                opacity: 0.5
                              }
                            },
                            '& .MuiSwitch-track': {
                              backgroundColor: 'rgba(255,255,255,0.2)'
                            }
                          }}
                        />
                      } 
                      label={<Typography sx={{ color: '#EAEAEA', fontSize: '14px' }}>Bật nhắc nhở</Typography>}
                    />
                    <TextField 
                      size="small" 
                      type="time" 
                      label="Giờ" 
                      value={reminders.settings.workout.time || '18:30'}
                      onChange={async (e) => {
                        const result = await reminders.save({
                          workout: { ...reminders.settings.workout, time: e.target.value }
                        })
                        if (result.success) {
                          setAlertMessage({ type: 'success', text: 'Đã cập nhật giờ nhắc nhở' })
                        }
                      }}
                      InputLabelProps={{ shrink: true }}
                      disabled={reminders.loading || !reminders.settings.workout.enabled}
                      sx={{
                        '& .MuiOutlinedInput-root': {
                          borderRadius: '12px',
                          background: 'rgba(0,0,0,0.2)',
                          backdropFilter: 'blur(10px)',
                          '& fieldset': { borderColor: 'rgba(255,255,255,0.15)' },
                          '&:hover fieldset': { borderColor: 'rgba(0, 255, 198, 0.3)' },
                          '&.Mui-focused fieldset': { borderColor: 'rgba(0, 255, 198, 0.5)' }
                        },
                        '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.6)' },
                        '& input': { color: '#EAEAEA' }
                      }}
                    />
                    <FormControl 
                      size="small"
                      disabled={reminders.loading || !reminders.settings.workout.enabled}
                      sx={{
                        '& .MuiOutlinedInput-root': {
                          borderRadius: '12px',
                          background: 'rgba(0,0,0,0.2)',
                          backdropFilter: 'blur(10px)',
                          '& fieldset': { borderColor: 'rgba(255,255,255,0.15)' },
                          '&:hover fieldset': { borderColor: 'rgba(0, 255, 198, 0.3)' },
                          '&.Mui-focused fieldset': { borderColor: 'rgba(0, 255, 198, 0.5)' }
                        },
                        '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.6)' },
                        '& .MuiSelect-select': { color: '#EAEAEA' }
                      }}
                    >
                      <InputLabel>Tần suất</InputLabel>
                      <Select 
                        label="Tần suất" 
                        value={reminders.settings.workout.frequency || 'daily'}
                        onChange={async (e) => {
                          const result = await reminders.save({
                            workout: { ...reminders.settings.workout, frequency: e.target.value as 'daily' | 'weekdays' | 'custom' }
                          })
                          if (result.success) {
                            setAlertMessage({ type: 'success', text: 'Đã cập nhật tần suất' })
                          }
                        }}
                      >
                        <MenuItem value="daily">Hàng ngày</MenuItem>
                        <MenuItem value="weekdays">Ngày làm việc</MenuItem>
                        <MenuItem value="custom">Tuỳ chỉnh</MenuItem>
                      </Select>
                    </FormControl>
                </Stack>

                  <Divider sx={{ opacity: 0.15, bgcolor: 'rgba(255,255,255,0.1)' }} />

                  <Stack spacing={1.5}>
                    <Stack direction="row" alignItems="center" spacing={2}>
                      <Box sx={{
                        width: 40,
                        height: 40,
                        borderRadius: '12px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background: 'rgba(255,255,255,0.08)',
                        border: '1px solid rgba(255,255,255,0.12)',
                      }}>
                        <OpacityIcon sx={{ fontSize: 20, color: '#EAEAEA' }} />
                      </Box>
                      <Typography variant="subtitle2" fontWeight={600} fontSize="15px" fontFamily="Poppins, Inter, sans-serif" color="#EAEAEA">
                        Nhắc nhở uống nước
                      </Typography>
                    </Stack>
                    <FormControlLabel 
                      control={
                        <Switch 
                          checked={reminders.settings.water.enabled} 
                          disabled={reminders.loading}
                          onChange={async (_, v) => {
                            const result = await reminders.save({
                              water: { ...reminders.settings.water, enabled: v }
                            })
                            if (result.success) {
                              setAlertMessage({ type: 'success', text: 'Đã cập nhật nhắc nhở uống nước' })
                            } else {
                              setAlertMessage({ type: 'error', text: result.error || 'Không thể cập nhật' })
                            }
                          }}
                          sx={{
                            '& .MuiSwitch-switchBase.Mui-checked': {
                              color: '#00FFC6',
                              '& + .MuiSwitch-track': {
                                backgroundColor: '#00FFC6',
                                opacity: 0.5
                              }
                            },
                            '& .MuiSwitch-track': {
                              backgroundColor: 'rgba(255,255,255,0.2)'
                            }
                          }}
                        />
                      } 
                      label={<Typography sx={{ color: '#EAEAEA', fontSize: '14px' }}>Bật nhắc nhở</Typography>}
                    />
                    <FormControl 
                      size="small"
                      disabled={reminders.loading || !reminders.settings.water.enabled}
                      sx={{
                        '& .MuiOutlinedInput-root': {
                          borderRadius: '12px',
                          background: 'rgba(0,0,0,0.2)',
                          backdropFilter: 'blur(10px)',
                          '& fieldset': { borderColor: 'rgba(255,255,255,0.15)' },
                          '&:hover fieldset': { borderColor: 'rgba(0, 255, 198, 0.3)' },
                          '&.Mui-focused fieldset': { borderColor: 'rgba(0, 255, 198, 0.5)' }
                        },
                        '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.6)' },
                        '& .MuiSelect-select': { color: '#EAEAEA' }
                      }}
                    >
                      <InputLabel>Khoảng cách (giờ)</InputLabel>
                      <Select 
                        label="Khoảng cách (giờ)" 
                        value={String(reminders.settings.water.interval ?? 2)}
                        onChange={async (e) => {
                          const result = await reminders.save({
                            water: { ...reminders.settings.water, interval: Number(e.target.value) }
                          })
                          if (result.success) {
                            setAlertMessage({ type: 'success', text: 'Đã cập nhật khoảng cách' })
                          }
                        }}
                      >
                        <MenuItem value="1">1</MenuItem>
                        <MenuItem value="2">2</MenuItem>
                        <MenuItem value="3">3</MenuItem>
                        <MenuItem value="4">4</MenuItem>
                      </Select>
                    </FormControl>
                  </Stack>

                  <Divider sx={{ opacity: 0.15, bgcolor: 'rgba(255,255,255,0.1)' }} />

                  <Stack spacing={1.5}>
                    <Stack direction="row" alignItems="center" spacing={2}>
                      <Box sx={{
                        width: 40,
                        height: 40,
                        borderRadius: '12px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background: 'rgba(255,255,255,0.08)',
                        border: '1px solid rgba(255,255,255,0.12)',
                      }}>
                        <SelfImprovementIcon sx={{ fontSize: 20, color: '#EAEAEA' }} />
                      </Box>
                      <Typography variant="subtitle2" fontWeight={600} fontSize="15px" fontFamily="Poppins, Inter, sans-serif" color="#EAEAEA">
                        Nhắc nhở thiền/giãn cơ
                      </Typography>
                    </Stack>
                    <FormControlLabel 
                      control={
                        <Switch 
                          checked={reminders.settings.meditation.enabled} 
                          disabled={reminders.loading}
                          onChange={async (_, v) => {
                            const result = await reminders.save({
                              meditation: { ...reminders.settings.meditation, enabled: v }
                            })
                            if (result.success) {
                              setAlertMessage({ type: 'success', text: 'Đã cập nhật nhắc nhở thiền/giãn cơ' })
                            } else {
                              setAlertMessage({ type: 'error', text: result.error || 'Không thể cập nhật' })
                            }
                          }}
                          sx={{
                            '& .MuiSwitch-switchBase.Mui-checked': {
                              color: '#00FFC6',
                              '& + .MuiSwitch-track': {
                                backgroundColor: '#00FFC6',
                                opacity: 0.5
                              }
                            },
                            '& .MuiSwitch-track': {
                              backgroundColor: 'rgba(255,255,255,0.2)'
                            }
                          }}
                        />
                      } 
                      label={<Typography sx={{ color: '#EAEAEA', fontSize: '14px' }}>Bật nhắc nhở</Typography>}
                    />
                    <TextField 
                      size="small" 
                      type="time" 
                      label="Thời gian" 
                      value={reminders.settings.meditation.time || '21:00'}
                      onChange={async (e) => {
                        const result = await reminders.save({
                          meditation: { ...reminders.settings.meditation, time: e.target.value }
                        })
                        if (result.success) {
                          setAlertMessage({ type: 'success', text: 'Đã cập nhật giờ nhắc nhở' })
                        }
                      }}
                      InputLabelProps={{ shrink: true }}
                      disabled={reminders.loading || !reminders.settings.meditation.enabled}
                      sx={{
                        '& .MuiOutlinedInput-root': {
                          borderRadius: '12px',
                          background: 'rgba(0,0,0,0.2)',
                          backdropFilter: 'blur(10px)',
                          '& fieldset': { borderColor: 'rgba(255,255,255,0.15)' },
                          '&:hover fieldset': { borderColor: 'rgba(0, 255, 198, 0.3)' },
                          '&.Mui-focused fieldset': { borderColor: 'rgba(0, 255, 198, 0.5)' }
                        },
                        '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.6)' },
                        '& input': { color: '#EAEAEA' }
                      }}
                    />
                </Stack>
              </Stack>
            </Paper>
            </Stack>
          ) : sub === 'appearance' ? (
            <Stack spacing={3} sx={{ px: 2 }}>
              <Typography 
                variant="h6" 
                sx={{ 
                  fontWeight: 700, 
                  fontSize: '20px',
                  fontFamily: 'Poppins, Inter, sans-serif',
                  color: '#EAEAEA',
                  mb: 1
                }}
              >
                🎨 Cài đặt giao diện
              </Typography>

              <Paper 
                elevation={0}
                sx={{ 
                  p: 3, 
                  background: 'rgba(43, 43, 43, 0.4)', 
                  backdropFilter: 'blur(25px)',
                  border: '1px solid rgba(255,255,255,0.1)', 
                  borderRadius: '20px',
                  transition: 'all 0.3s ease',
                  '&:hover': {
                    border: '1px solid rgba(0, 255, 198, 0.3)',
                    boxShadow: '0 4px 20px rgba(0, 255, 198, 0.1)'
                  }
                }}
              >
                <Stack spacing={2.5}>
                  <Stack direction="row" alignItems="center" spacing={2}>
                    <Box sx={{
                      width: 40,
                      height: 40,
                      borderRadius: '12px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: 'rgba(255,255,255,0.08)',
                      border: '1px solid rgba(255,255,255,0.12)',
                    }}>
                      <ColorLensIcon sx={{ fontSize: 20, color: '#EAEAEA' }} />
                    </Box>
                    <Typography variant="subtitle2" fontWeight={600} fontSize="15px" fontFamily="Poppins, Inter, sans-serif" color="#EAEAEA">
                      Chế độ nền
                    </Typography>
                  </Stack>
                  <FormControlLabel 
                    control={
                      <Switch 
                        checked={darkMode} 
                        onChange={async (_, v)=>{ 
                          setDarkMode(v); 
                          const prefs = { ...(data?.preferences || {}), darkMode: v }
                          applyUserPreferences(prefs as UserPreferences)
                          await save({ preferences: prefs }) 
                        }}
                        sx={{
                          '& .MuiSwitch-switchBase.Mui-checked': {
                            color: '#00FFC6',
                            '& + .MuiSwitch-track': {
                              backgroundColor: '#00FFC6',
                              opacity: 0.5
                            }
                          },
                          '& .MuiSwitch-track': {
                            backgroundColor: 'rgba(255,255,255,0.2)'
                          }
                        }}
                      />
                    } 
                    label={<Typography sx={{ color: '#EAEAEA', fontSize: '14px' }}>Dark mode</Typography>}
                  />

                  <Divider sx={{ opacity: 0.15, bgcolor: 'rgba(255,255,255,0.1)' }} />

                <FormControl>
                    <FormLabel sx={{ color: 'rgba(255,255,255,0.7)', fontSize: '13px', mb: 1 }}>Kích thước chữ</FormLabel>
                    <RadioGroup 
                      row 
                      value={fontSize} 
                      onChange={async (e)=>{ 
                        const val = e.target.value as 'sm' | 'md' | 'lg'
                        setFontSize(val); 
                        const prefs = { ...(data?.preferences || {}), fontSize: val }
                        applyUserPreferences(prefs as UserPreferences)
                        await save({ preferences: prefs }) 
                      }}
                    >
                      <FormControlLabel 
                        value="sm" 
                        control={
                          <Radio 
                            sx={{
                              color: 'rgba(255,255,255,0.3)',
                              '&.Mui-checked': { color: '#00FFC6' }
                            }}
                          />
                        } 
                        label={<Typography sx={{ color: '#EAEAEA', fontSize: '14px' }}>Nhỏ</Typography>}
                      />
                      <FormControlLabel 
                        value="md" 
                        control={
                          <Radio 
                            sx={{
                              color: 'rgba(255,255,255,0.3)',
                              '&.Mui-checked': { color: '#00FFC6' }
                            }}
                          />
                        } 
                        label={<Typography sx={{ color: '#EAEAEA', fontSize: '14px' }}>Trung bình</Typography>}
                      />
                      <FormControlLabel 
                        value="lg" 
                        control={
                          <Radio 
                            sx={{
                              color: 'rgba(255,255,255,0.3)',
                              '&.Mui-checked': { color: '#00FFC6' }
                            }}
                          />
                        } 
                        label={<Typography sx={{ color: '#EAEAEA', fontSize: '14px' }}>Lớn</Typography>}
                      />
                  </RadioGroup>
                </FormControl>

                  <Divider sx={{ opacity: 0.15, bgcolor: 'rgba(255,255,255,0.1)' }} />

                  <FormControl 
                    size="small"
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        borderRadius: '12px',
                        background: 'rgba(0,0,0,0.2)',
                        backdropFilter: 'blur(10px)',
                        '& fieldset': { borderColor: 'rgba(255,255,255,0.15)' },
                        '&:hover fieldset': { borderColor: 'rgba(0, 255, 198, 0.3)' },
                        '&.Mui-focused fieldset': { borderColor: 'rgba(0, 255, 198, 0.5)' }
                      },
                      '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.6)' },
                      '& .MuiSelect-select': { color: '#EAEAEA' }
                    }}
                  >
                  <InputLabel><LanguageIcon sx={{ mr: 1 }} />Ngôn ngữ</InputLabel>
                    <Select 
                      label="Ngôn ngữ" 
                      value={language} 
                      onChange={async (e)=>{ 
                        const val = String(e.target.value); 
                        setLanguage(val); 
                        const prefs = { ...(data?.preferences || {}), language: val }
                        applyUserPreferences(prefs as UserPreferences)
                        await save({ preferences: prefs }) 
                      }}
                    >
                    <MenuItem value="vi">Tiếng Việt</MenuItem>
                    <MenuItem value="en">English</MenuItem>
                  </Select>
                </FormControl>
              </Stack>
            </Paper>
            </Stack>
          ) : sub === 'workout' ? (
            <Stack spacing={3} sx={{ px: 2 }}>
              <Typography 
                variant="h6" 
                sx={{ 
                  fontWeight: 700, 
                  fontSize: '20px',
                  fontFamily: 'Poppins, Inter, sans-serif',
                  color: '#EAEAEA',
                  mb: 1
                }}
              >
                🏋️ Cài đặt tập luyện
              </Typography>

              <Paper 
                elevation={0}
                sx={{ 
                  p: 3, 
                  background: 'rgba(43, 43, 43, 0.4)', 
                  backdropFilter: 'blur(25px)',
                  border: '1px solid rgba(255,255,255,0.1)', 
                  borderRadius: '20px',
                  transition: 'all 0.3s ease',
                  '&:hover': {
                    border: '1px solid rgba(0, 255, 198, 0.3)',
                    boxShadow: '0 4px 20px rgba(0, 255, 198, 0.1)'
                  }
                }}
              >
                <Stack spacing={2.5}>
                  <FormControl 
                    size="small"
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        borderRadius: '12px',
                        background: 'rgba(0,0,0,0.2)',
                        backdropFilter: 'blur(10px)',
                        '& fieldset': { borderColor: 'rgba(255,255,255,0.15)' },
                        '&:hover fieldset': { borderColor: 'rgba(0, 255, 198, 0.3)' },
                        '&.Mui-focused fieldset': { borderColor: 'rgba(0, 255, 198, 0.5)' }
                      },
                      '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.6)' },
                      '& .MuiSelect-select': { color: '#EAEAEA' }
                    }}
                  >
                  <InputLabel>Đơn vị quãng đường</InputLabel>
                    <Select 
                      label="Đơn vị quãng đường" 
                      value={distanceUnit} 
                      onChange={async (e)=>{ const val = String(e.target.value); setDistanceUnit(val); await save({ preferences: { ...(data?.preferences||{}), distanceUnit: val } }) }}
                    >
                    <MenuItem value="km">Kilometer (km)</MenuItem>
                    <MenuItem value="mile">Mile</MenuItem>
                  </Select>
                </FormControl>

                  <FormControl 
                    size="small"
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        borderRadius: '12px',
                        background: 'rgba(0,0,0,0.2)',
                        backdropFilter: 'blur(10px)',
                        '& fieldset': { borderColor: 'rgba(255,255,255,0.15)' },
                        '&:hover fieldset': { borderColor: 'rgba(0, 255, 198, 0.3)' },
                        '&.Mui-focused fieldset': { borderColor: 'rgba(0, 255, 198, 0.5)' }
                      },
                      '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.6)' },
                      '& .MuiSelect-select': { color: '#EAEAEA' }
                    }}
                  >
                  <InputLabel>Năng lượng</InputLabel>
                    <Select 
                      label="Năng lượng" 
                      value={energyUnit} 
                      onChange={async (e)=>{ const val = String(e.target.value); setEnergyUnit(val); await save({ preferences: { ...(data?.preferences||{}), energyUnit: val } }) }}
                    >
                    <MenuItem value="kcal">kcal</MenuItem>
                    <MenuItem value="kj">kJ</MenuItem>
                  </Select>
                </FormControl>

                  <Divider sx={{ opacity: 0.15, bgcolor: 'rgba(255,255,255,0.1)' }} />

                <FormControl>
                    <FormLabel sx={{ color: 'rgba(255,255,255,0.7)', fontSize: '13px', mb: 1 }}>Mức độ tập luyện</FormLabel>
                    <RadioGroup 
                      row 
                      value={intensity} 
                      onChange={(e)=>setIntensity(e.target.value)}
                    >
                      <FormControlLabel 
                        value="easy" 
                        control={
                          <Radio 
                            sx={{
                              color: 'rgba(255,255,255,0.3)',
                              '&.Mui-checked': { color: '#00FFC6' }
                            }}
                          />
                        } 
                        label={<Typography sx={{ color: '#EAEAEA', fontSize: '14px' }}>Cơ bản</Typography>}
                      />
                      <FormControlLabel 
                        value="medium" 
                        control={
                          <Radio 
                            sx={{
                              color: 'rgba(255,255,255,0.3)',
                              '&.Mui-checked': { color: '#00FFC6' }
                            }}
                          />
                        } 
                        label={<Typography sx={{ color: '#EAEAEA', fontSize: '14px' }}>Trung bình</Typography>}
                      />
                      <FormControlLabel 
                        value="hard" 
                        control={
                          <Radio 
                            sx={{
                              color: 'rgba(255,255,255,0.3)',
                              '&.Mui-checked': { color: '#00FFC6' }
                            }}
                          />
                        } 
                        label={<Typography sx={{ color: '#EAEAEA', fontSize: '14px' }}>Nâng cao</Typography>}
                      />
                  </RadioGroup>
                </FormControl>

                  <Divider sx={{ opacity: 0.15, bgcolor: 'rgba(255,255,255,0.1)' }} />

                  <Button 
                    variant="outlined" 
                    startIcon={<DevicesOtherIcon />}
                    sx={{
                      py: 1.5,
                      borderRadius: '12px',
                      border: '1px solid rgba(0, 255, 198, 0.4)',
                      color: '#00FFC6',
                      fontWeight: 600,
                      fontSize: '14px',
                      textTransform: 'none',
                      fontFamily: 'Poppins, Inter, sans-serif',
                      '&:hover': {
                        border: '1px solid rgba(0, 255, 198, 0.6)',
                        background: 'rgba(0, 255, 198, 0.1)',
                        boxShadow: '0 4px 16px rgba(0, 255, 198, 0.2)'
                      }
                    }}
                  >
                    Kết nối thiết bị đeo
                  </Button>
              </Stack>
            </Paper>
            </Stack>
          ) : sub === 'notifications' ? (
            <Stack spacing={3} sx={{ px: 2 }}>
              <Typography 
                variant="h6" 
                sx={{ 
                  fontWeight: 700, 
                  fontSize: '20px',
                  fontFamily: 'Poppins, Inter, sans-serif',
                  color: '#EAEAEA',
                  mb: 1
                }}
              >
                🔔 Cài đặt thông báo
              </Typography>

              <Paper 
                elevation={0}
                sx={{ 
                  p: 3, 
                  background: 'rgba(43, 43, 43, 0.4)', 
                  backdropFilter: 'blur(25px)',
                  border: '1px solid rgba(255,255,255,0.1)', 
                  borderRadius: '20px',
                  transition: 'all 0.3s ease',
                  '&:hover': {
                    border: '1px solid rgba(0, 255, 198, 0.3)',
                    boxShadow: '0 4px 20px rgba(0, 255, 198, 0.1)'
                  }
                }}
              >
                <Stack spacing={2}>
                  <FormControlLabel 
                    control={
                      <Switch 
                        checked={notifAll} 
                        onChange={async (_, v)=>{
                          const previousAll = notifAll
                          const next = {
                            all: v,
                            challenge: v ? true : false,
                            weekly: v ? true : false,
                            goals: v ? false : false,
                          }
                          setNotifAll(next.all)
                          setNotifChallenge(next.challenge)
                          setNotifWeekly(next.weekly)
                          setNotifGoals(next.goals)
                          await persistNotificationSettings(next, true)
                          if (!previousAll && next.all) {
                            await sendNotificationPreview({
                              type: 'settings',
                              title: 'Đã bật thông báo',
                              body: 'Bạn sẽ nhận được thông báo thử thách, báo cáo tuần và nhắc nhở mục tiêu.',
                            })
                          }
                        }}
                        sx={{
                          '& .MuiSwitch-switchBase.Mui-checked': {
                            color: '#00FFC6',
                            '& + .MuiSwitch-track': {
                              backgroundColor: '#00FFC6',
                              opacity: 0.5
                            }
                          },
                          '& .MuiSwitch-track': {
                            backgroundColor: 'rgba(255,255,255,0.2)'
                          }
                        }}
                      />
                    } 
                    label={<Typography sx={{ color: '#EAEAEA', fontSize: '15px', fontWeight: 600 }}>Bật tất cả thông báo</Typography>}
                  />

                  <Divider sx={{ opacity: 0.15, bgcolor: 'rgba(255,255,255,0.1)' }} />

                  <FormControlLabel 
                    control={
                      <Switch 
                        checked={notifChallenge} 
                        onChange={async (_, v)=>{
                          const wasEnabled = notifChallenge
                          setNotifChallenge(v)
                          const next = {
                            all: notifAll,
                            challenge: v,
                            weekly: notifWeekly,
                            goals: notifGoals,
                          }
                          await persistNotificationSettings(next, true)
                          if (!wasEnabled && v && notifAll) {
                            await sendNotificationPreview({
                              type: 'challenge',
                              title: 'Đã bật thông báo thử thách',
                              body: 'Bạn sẽ nhận được thông báo khi có thử thách mới hoặc cập nhật quan trọng.',
                            })
                          }
                        }} 
                        disabled={!notifAll}
                        sx={{
                          '& .MuiSwitch-switchBase.Mui-checked': {
                            color: '#00FFC6',
                            '& + .MuiSwitch-track': {
                              backgroundColor: '#00FFC6',
                              opacity: 0.5
                            }
                          },
                          '& .MuiSwitch-track': {
                            backgroundColor: 'rgba(255,255,255,0.2)'
                          }
                        }}
                      />
                    } 
                    label={<Typography sx={{ color: '#EAEAEA', fontSize: '14px' }}>Thông báo thử thách</Typography>}
                  />

                  <FormControlLabel 
                    control={
                      <Switch 
                        checked={notifWeekly} 
                        onChange={async (_, v)=> {
                          const wasEnabled = notifWeekly
                          setNotifWeekly(v)
                          const next = {
                            all: notifAll,
                            challenge: notifChallenge,
                            weekly: v,
                            goals: notifGoals,
                          }
                          await persistNotificationSettings(next, true)
                          if (!wasEnabled && v && notifAll) {
                            await sendNotificationPreview({
                              type: 'weekly',
                              title: 'Đã bật báo cáo tuần',
                              body: 'Chúng tôi sẽ gửi tóm tắt tiến trình tập luyện hàng tuần của bạn.',
                            })
                          }
                        }} 
                        disabled={!notifAll}
                        sx={{
                          '& .MuiSwitch-switchBase.Mui-checked': {
                            color: '#00FFC6',
                            '& + .MuiSwitch-track': {
                              backgroundColor: '#00FFC6',
                              opacity: 0.5
                            }
                          },
                          '& .MuiSwitch-track': {
                            backgroundColor: 'rgba(255,255,255,0.2)'
                          }
                        }}
                      />
                    } 
                    label={<Typography sx={{ color: '#EAEAEA', fontSize: '14px' }}>Thông báo báo cáo tuần</Typography>}
                  />

                  <FormControlLabel 
                    control={
                      <Switch 
                        checked={notifGoals} 
                        onChange={async (_, v)=> {
                          const wasEnabled = notifGoals
                          setNotifGoals(v)
                          const next = {
                            all: notifAll,
                            challenge: notifChallenge,
                            weekly: notifWeekly,
                            goals: v,
                          }
                          await persistNotificationSettings(next, true)
                          if (!wasEnabled && v && notifAll) {
                            await sendNotificationPreview({
                              type: 'goals',
                              title: 'Đã bật nhắc nhở mục tiêu',
                              body: 'Chúng tôi sẽ nhắc bạn hoàn thành mục tiêu và duy trì thói quen tốt.',
                            })
                          }
                        }} 
                        disabled={!notifAll}
                        sx={{
                          '& .MuiSwitch-switchBase.Mui-checked': {
                            color: '#00FFC6',
                            '& + .MuiSwitch-track': {
                              backgroundColor: '#00FFC6',
                              opacity: 0.5
                            }
                          },
                          '& .MuiSwitch-track': {
                            backgroundColor: 'rgba(255,255,255,0.2)'
                          }
                        }}
                      />
                    } 
                    label={<Typography sx={{ color: '#EAEAEA', fontSize: '14px' }}>Thông báo nhắc nhở mục tiêu</Typography>}
                  />
              </Stack>
        </Paper>
            </Stack>
          ) : sub === 'ai' ? (
            <Stack spacing={3} sx={{ px: 2 }}>
              <Typography 
                variant="h6" 
                sx={{ 
                  fontWeight: 700, 
                  fontSize: '20px',
                  fontFamily: 'Poppins, Inter, sans-serif',
                  color: '#EAEAEA',
                  mb: 1
                }}
              >
                🤖 Cài đặt AI
              </Typography>

              <Paper 
                elevation={0}
                sx={{ 
                  p: 3, 
                  background: 'rgba(43, 43, 43, 0.4)', 
                  backdropFilter: 'blur(25px)',
                  border: '1px solid rgba(255,255,255,0.1)', 
                  borderRadius: '20px',
                  transition: 'all 0.3s ease',
                  '&:hover': {
                    border: '1px solid rgba(0, 255, 198, 0.3)',
                    boxShadow: '0 4px 20px rgba(0, 255, 198, 0.1)'
                  }
                }}
              >
                <Stack spacing={3}>
                  <Stack direction="row" alignItems="center" spacing={2}>
                    <Box sx={{
                      width: 40,
                      height: 40,
                      borderRadius: '12px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: 'rgba(255,255,255,0.08)',
                      border: '1px solid rgba(255,255,255,0.12)',
                    }}>
                      <SmartToyIcon sx={{ fontSize: 20, color: '#EAEAEA' }} />
                    </Box>
                    <Typography variant="subtitle2" fontWeight={600} fontSize="15px" fontFamily="Poppins, Inter, sans-serif" color="#EAEAEA">
                      Chế độ AI
                    </Typography>
                    <Tooltip 
                      title="Chọn phong cách giao tiếp của AI. Dễ thương: thân thiện, động viên. Nghiêm khắc: tập trung vào kỷ luật. Lạnh lùng: ngắn gọn, chuyên nghiệp."
                      arrow
                      placement="top"
                    >
                      <InfoOutlinedIcon sx={{ fontSize: 18, color: 'rgba(255,255,255,0.5)', cursor: 'help' }} />
                    </Tooltip>
                  </Stack>

                  <FormControl>
                    <FormLabel sx={{ color: 'rgba(255,255,255,0.7)', fontSize: '13px', mb: 1.5 }}>
                      Chọn phong cách AI
                    </FormLabel>
                    <RadioGroup 
                      value={aiMode} 
                      onChange={async (e) => {
                        const val = e.target.value as 'friendly' | 'strict' | 'cold'
                        setAiMode(val)
                        const prefs = { ...(data?.preferences || {}), aiMode: val }
                        await save({ preferences: prefs })
                        // Sync to localStorage for immediate use
                        try {
                          const currentPrefs = JSON.parse(localStorage.getItem('tz-preferences') || '{}')
                          localStorage.setItem('tz-preferences', JSON.stringify({ ...currentPrefs, aiMode: val }))
                        } catch {}
                        setAlertMessage({ type: 'success', text: 'Đã cập nhật chế độ AI!' })
                      }}
                    >
                      <Stack spacing={2}>
                        <Paper
                          elevation={0}
                          sx={{
                            p: 2,
                            background: aiMode === 'friendly' ? 'rgba(0, 255, 198, 0.1)' : 'rgba(255,255,255,0.05)',
                            border: aiMode === 'friendly' ? '1px solid rgba(0, 255, 198, 0.4)' : '1px solid rgba(255,255,255,0.1)',
                            borderRadius: '12px',
                            transition: 'all 0.3s ease',
                            cursor: 'pointer',
                            '&:hover': {
                              background: aiMode === 'friendly' ? 'rgba(0, 255, 198, 0.15)' : 'rgba(255,255,255,0.08)',
                              border: '1px solid rgba(0, 255, 198, 0.4)',
                            }
                          }}
                          onClick={async () => {
                            setAiMode('friendly')
                            const prefs = { ...(data?.preferences || {}), aiMode: 'friendly' as const }
                            await save({ preferences: prefs })
                            // Sync to localStorage for immediate use
                            try {
                              const currentPrefs = JSON.parse(localStorage.getItem('tz-preferences') || '{}')
                              localStorage.setItem('tz-preferences', JSON.stringify({ ...currentPrefs, aiMode: 'friendly' }))
                            } catch {}
                            setAlertMessage({ type: 'success', text: 'Đã cập nhật chế độ AI!' })
                          }}
                        >
                          <FormControlLabel 
                            value="friendly" 
                            control={
                              <Radio 
                                sx={{
                                  color: 'rgba(255,255,255,0.3)',
                                  '&.Mui-checked': { color: '#00FFC6' }
                                }}
                              />
                            } 
                            label={
                              <Stack spacing={0.5}>
                                <Typography sx={{ color: '#EAEAEA', fontSize: '15px', fontWeight: 600 }}>
                                  😊 Dễ thương
                                </Typography>
                                <Typography sx={{ color: 'rgba(255,255,255,0.6)', fontSize: '12px' }}>
                                  AI sẽ giao tiếp thân thiện, động viên và sử dụng emoji
                                </Typography>
                              </Stack>
                            }
                            sx={{ m: 0 }}
                          />
                        </Paper>

                        <Paper
                          elevation={0}
                          sx={{
                            p: 2,
                            background: aiMode === 'strict' ? 'rgba(0, 255, 198, 0.1)' : 'rgba(255,255,255,0.05)',
                            border: aiMode === 'strict' ? '1px solid rgba(0, 255, 198, 0.4)' : '1px solid rgba(255,255,255,0.1)',
                            borderRadius: '12px',
                            transition: 'all 0.3s ease',
                            cursor: 'pointer',
                            '&:hover': {
                              background: aiMode === 'strict' ? 'rgba(0, 255, 198, 0.15)' : 'rgba(255,255,255,0.08)',
                              border: '1px solid rgba(0, 255, 198, 0.4)',
                            }
                          }}
                          onClick={async () => {
                            setAiMode('strict')
                            const prefs = { ...(data?.preferences || {}), aiMode: 'strict' as const }
                            await save({ preferences: prefs })
                            // Sync to localStorage for immediate use
                            try {
                              const currentPrefs = JSON.parse(localStorage.getItem('tz-preferences') || '{}')
                              localStorage.setItem('tz-preferences', JSON.stringify({ ...currentPrefs, aiMode: 'strict' }))
                            } catch {}
                            setAlertMessage({ type: 'success', text: 'Đã cập nhật chế độ AI!' })
                          }}
                        >
                          <FormControlLabel 
                            value="strict" 
                            control={
                              <Radio 
                                sx={{
                                  color: 'rgba(255,255,255,0.3)',
                                  '&.Mui-checked': { color: '#00FFC6' }
                                }}
                              />
                            } 
                            label={
                              <Stack spacing={0.5}>
                                <Typography sx={{ color: '#EAEAEA', fontSize: '15px', fontWeight: 600 }}>
                                  💪 Nghiêm khắc
                                </Typography>
                                <Typography sx={{ color: 'rgba(255,255,255,0.6)', fontSize: '12px' }}>
                                  AI sẽ tập trung vào kỷ luật, thách thức và động lực mạnh mẽ
                                </Typography>
                              </Stack>
                            }
                            sx={{ m: 0 }}
                          />
                        </Paper>

                        <Paper
                          elevation={0}
                          sx={{
                            p: 2,
                            background: aiMode === 'cold' ? 'rgba(0, 255, 198, 0.1)' : 'rgba(255,255,255,0.05)',
                            border: aiMode === 'cold' ? '1px solid rgba(0, 255, 198, 0.4)' : '1px solid rgba(255,255,255,0.1)',
                            borderRadius: '12px',
                            transition: 'all 0.3s ease',
                            cursor: 'pointer',
                            '&:hover': {
                              background: aiMode === 'cold' ? 'rgba(0, 255, 198, 0.15)' : 'rgba(255,255,255,0.08)',
                              border: '1px solid rgba(0, 255, 198, 0.4)',
                            }
                          }}
                          onClick={async () => {
                            setAiMode('cold')
                            const prefs = { ...(data?.preferences || {}), aiMode: 'cold' as const }
                            await save({ preferences: prefs })
                            // Sync to localStorage for immediate use
                            try {
                              const currentPrefs = JSON.parse(localStorage.getItem('tz-preferences') || '{}')
                              localStorage.setItem('tz-preferences', JSON.stringify({ ...currentPrefs, aiMode: 'cold' }))
                            } catch {}
                            setAlertMessage({ type: 'success', text: 'Đã cập nhật chế độ AI!' })
                          }}
                        >
                          <FormControlLabel 
                            value="cold" 
                            control={
                              <Radio 
                                sx={{
                                  color: 'rgba(255,255,255,0.3)',
                                  '&.Mui-checked': { color: '#00FFC6' }
                                }}
                              />
                            } 
                            label={
                              <Stack spacing={0.5}>
                                <Typography sx={{ color: '#EAEAEA', fontSize: '15px', fontWeight: 600 }}>
                                  🧊 Lạnh lùng
                                </Typography>
                                <Typography sx={{ color: 'rgba(255,255,255,0.6)', fontSize: '12px' }}>
                                  AI sẽ trả lời ngắn gọn, chuyên nghiệp và tập trung vào dữ liệu
                                </Typography>
                              </Stack>
                            }
                            sx={{ m: 0 }}
                          />
                        </Paper>
                      </Stack>
                    </RadioGroup>
                  </FormControl>

                  <Box
                    sx={{
                      mt: 2,
                      p: 2,
                      background: 'rgba(0, 255, 198, 0.05)',
                      border: '1px solid rgba(0, 255, 198, 0.2)',
                      borderRadius: '12px',
                    }}
                  >
                    <Stack direction="row" spacing={1} alignItems="flex-start">
                      <InfoOutlinedIcon sx={{ fontSize: 18, color: '#00FFC6', mt: 0.5 }} />
                      <Stack spacing={0.5}>
                        <Typography sx={{ color: '#EAEAEA', fontSize: '13px', fontWeight: 600 }}>
                          💡 Gợi ý
                        </Typography>
                        <Typography sx={{ color: 'rgba(255,255,255,0.7)', fontSize: '12px', lineHeight: 1.6 }}>
                          • <strong>Dễ thương:</strong> Phù hợp cho người mới bắt đầu, cần động viên và hỗ trợ tích cực<br/>
                          • <strong>Nghiêm khắc:</strong> Phù hợp cho người có kinh nghiệm, muốn thách thức và kỷ luật cao<br/>
                          • <strong>Lạnh lùng:</strong> Phù hợp cho người muốn thông tin nhanh, không cần động viên nhiều
                        </Typography>
                      </Stack>
                    </Stack>
                  </Box>
                </Stack>
              </Paper>
            </Stack>
          ) : (
            <Stack spacing={3} sx={{ px: 2 }}>
              <Typography 
                variant="h6" 
                sx={{ 
                  fontWeight: 700, 
                  fontSize: '20px',
                  fontFamily: 'Poppins, Inter, sans-serif',
                  color: '#EAEAEA',
                  mb: 1
                }}
              >
                💬 Trung tâm hỗ trợ
              </Typography>

              <Paper 
                elevation={0}
                sx={{ 
                  p: 3, 
                  background: 'rgba(43, 43, 43, 0.4)', 
                  backdropFilter: 'blur(25px)',
                  border: '1px solid rgba(255,255,255,0.1)', 
                  borderRadius: '20px',
                  transition: 'all 0.3s ease',
                  '&:hover': {
                    border: '1px solid rgba(0, 255, 198, 0.3)',
                    boxShadow: '0 4px 20px rgba(0, 255, 198, 0.1)'
                  }
                }}
              >
                <Stack spacing={2}>
                  <Button 
                    variant="outlined" 
                    startIcon={<SupportAgentIcon />}
                    sx={{
                      py: 1.5,
                      borderRadius: '12px',
                      border: '1px solid rgba(0, 255, 198, 0.4)',
                      color: '#00FFC6',
                      fontWeight: 600,
                      fontSize: '14px',
                      textTransform: 'none',
                      fontFamily: 'Poppins, Inter, sans-serif',
                      '&:hover': {
                        border: '1px solid rgba(0, 255, 198, 0.6)',
                        background: 'rgba(0, 255, 198, 0.1)',
                        boxShadow: '0 4px 16px rgba(0, 255, 198, 0.2)'
                      }
                    }}
                    onClick={() => openSupportDialog('ticket')}
                  >
                    Liên hệ Admin/CSKH
                  </Button>

                  <Button 
                    variant="outlined" 
                    startIcon={<SupportAgentIcon />}
                    sx={{
                      py: 1.5,
                      borderRadius: '12px',
                      border: '1px solid rgba(0, 255, 198, 0.4)',
                      color: '#00FFC6',
                      fontWeight: 600,
                      fontSize: '14px',
                      textTransform: 'none',
                      fontFamily: 'Poppins, Inter, sans-serif',
                      '&:hover': {
                        border: '1px solid rgba(0, 255, 198, 0.6)',
                        background: 'rgba(0, 255, 198, 0.1)',
                        boxShadow: '0 4px 16px rgba(0, 255, 198, 0.2)'
                      }
                    }}
                    onClick={() => openSupportDialog('chat')}
                  >
                    Chat nhanh với hỗ trợ
                  </Button>

                  <Divider sx={{ opacity: 0.15, bgcolor: 'rgba(255,255,255,0.1)', my: 1 }} />

                  <Typography 
                    variant="subtitle2" 
                    sx={{ 
                      fontWeight: 600, 
                      fontSize: '15px',
                      fontFamily: 'Poppins, Inter, sans-serif',
                      color: '#EAEAEA',
                      mb: 1
                    }}
                  >
                    ❓ FAQ
                  </Typography>

                  <Stack spacing={1.5}>
                    <Paper 
                      elevation={0}
                      sx={{ 
                        p: 2, 
                        background: 'rgba(0,0,0,0.2)',
                        backdropFilter: 'blur(10px)',
                        border: '1px solid rgba(255,255,255,0.08)',
                        borderRadius: '12px',
                        color: '#EAEAEA',
                        fontSize: '14px',
                        transition: 'all 0.2s ease',
                        cursor: 'pointer',
                        '&:hover': {
                          border: '1px solid rgba(255,255,255,0.15)',
                          background: 'rgba(0,0,0,0.3)'
                        }
                      }}
                    >
                      Làm sao để đặt mục tiêu tuần?
                    </Paper>

                    <Paper 
                      elevation={0}
                      sx={{ 
                        p: 2, 
                        background: 'rgba(0,0,0,0.2)',
                        backdropFilter: 'blur(10px)',
                        border: '1px solid rgba(255,255,255,0.08)',
                        borderRadius: '12px',
                        color: '#EAEAEA',
                        fontSize: '14px',
                        transition: 'all 0.2s ease',
                        cursor: 'pointer',
                        '&:hover': {
                          border: '1px solid rgba(255,255,255,0.15)',
                          background: 'rgba(0,0,0,0.3)'
                        }
                      }}
                    >
                      Cách liên kết đồng hồ thông minh?
                    </Paper>

                    <Paper 
                      elevation={0}
                      sx={{ 
                        p: 2, 
                        background: 'rgba(0,0,0,0.2)',
                        backdropFilter: 'blur(10px)',
                        border: '1px solid rgba(255,255,255,0.08)',
                        borderRadius: '12px',
                        color: '#EAEAEA',
                        fontSize: '14px',
                        transition: 'all 0.2s ease',
                        cursor: 'pointer',
                        '&:hover': {
                          border: '1px solid rgba(255,255,255,0.15)',
                          background: 'rgba(0,0,0,0.3)'
                        }
                      }}
                    >
                      Tôi quên mật khẩu, làm thế nào?
                    </Paper>
                </Stack>
          </Stack>
        </Paper>
            </Stack>
          )
        )}
      </Container>

      {/* Logout confirm */}
      <Dialog open={logoutOpen} onClose={()=>setLogoutOpen(false)}>
        <DialogTitle>Xác nhận đăng xuất</DialogTitle>
        <DialogContent>
          <DialogContentText>Bạn có chắc chắn muốn đăng xuất khỏi tài khoản?</DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={()=>setLogoutOpen(false)}>Hủy</Button>
          <Button color="error" variant="contained" onClick={async ()=>{ setLogoutOpen(false); const { auth } = getFirebase(); try { await signOut(auth); } catch {} finally { navigate('/login'); } }}>Đăng xuất</Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={supportDialogOpen}
        onClose={() => {
          if (!supportSubmitting) {
            setSupportDialogOpen(false)
          }
        }}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>
          {supportMode === 'chat' ? 'Chat nhanh với hỗ trợ' : 'Gửi yêu cầu hỗ trợ'}
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            <Typography variant="body2" sx={{ color: 'rgba(0,0,0,0.6)' }}>
              Vui lòng mô tả vấn đề hoặc câu hỏi của bạn. Chúng tôi sẽ phản hồi trong thời gian sớm nhất.
            </Typography>
            <TextField
              label="Tiêu đề"
              fullWidth
              value={supportForm.subject}
              onChange={(e) => setSupportForm((prev) => ({ ...prev, subject: e.target.value }))}
            />
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <FormControl fullWidth>
                <InputLabel>Danh mục</InputLabel>
                <Select
                  value={supportForm.category}
                  label="Danh mục"
                  onChange={(e) =>
                    setSupportForm((prev) => ({ ...prev, category: e.target.value as SupportCategory }))
                  }
                >
                  <MenuItem value="account">👤 Tài khoản</MenuItem>
                  <MenuItem value="bug">🐛 Báo lỗi</MenuItem>
                  <MenuItem value="feature">✨ Yêu cầu tính năng</MenuItem>
                  <MenuItem value="payment">💳 Thanh toán</MenuItem>
                  <MenuItem value="other">📝 Khác</MenuItem>
                </Select>
              </FormControl>
              <FormControl fullWidth>
                <InputLabel>Độ ưu tiên</InputLabel>
                <Select
                  value={supportForm.priority}
                  label="Độ ưu tiên"
                  onChange={(e) =>
                    setSupportForm((prev) => ({ ...prev, priority: e.target.value as SupportPriority }))
                  }
                >
                  <MenuItem value="low">🟢 Thấp</MenuItem>
                  <MenuItem value="medium">🟡 Trung bình</MenuItem>
                  <MenuItem value="high">🔴 Cao</MenuItem>
                  <MenuItem value="urgent">🚨 Khẩn cấp</MenuItem>
                </Select>
              </FormControl>
            </Stack>
            <TextField
              label="Nội dung"
              fullWidth
              multiline
              minRows={4}
              value={supportForm.message}
              onChange={(e) => setSupportForm((prev) => ({ ...prev, message: e.target.value }))}
              placeholder="Mô tả chi tiết vấn đề bạn gặp phải..."
            />
            {supportError ? (
              <Alert severity="error" onClose={() => setSupportError(null)}>
                {supportError}
              </Alert>
            ) : null}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => !supportSubmitting && setSupportDialogOpen(false)} disabled={supportSubmitting}>
            Hủy
          </Button>
          <Button variant="contained" onClick={handleSubmitSupport} disabled={supportSubmitting}>
            {supportSubmitting ? 'Đang gửi...' : 'Gửi yêu cầu'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Face ID Password Dialog */}
      <Dialog
        open={faceIdPasswordDialog}
        onClose={() => !savingFaceId && setFaceIdPasswordDialog(false)}
        maxWidth="xs"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: '20px',
            background: '#1a1a1a',
            border: '1px solid rgba(59, 130, 246, 0.3)',
          }
        }}
      >
        <DialogTitle sx={{ color: '#fff', fontFamily: 'Poppins, sans-serif' }}>
          Xác thực Face ID
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <Typography sx={{ color: 'rgba(255,255,255,0.7)', fontSize: '14px', fontFamily: 'Inter, sans-serif' }}>
              Nhập mật khẩu hiện tại để kích hoạt Face ID
            </Typography>
            <TextField
              fullWidth
              type={showFaceIdPassword ? 'text' : 'password'}
              label="Mật khẩu"
              value={faceIdPassword}
              onChange={(e) => {
                setFaceIdPassword(e.target.value)
                setFaceIdPasswordError('')
              }}
              error={!!faceIdPasswordError}
              helperText={faceIdPasswordError}
              disabled={savingFaceId}
              autoFocus
              onKeyPress={(e) => {
                if (e.key === 'Enter') {
                  handleEnableFaceId()
                }
              }}
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      onClick={() => setShowFaceIdPassword(!showFaceIdPassword)}
                      edge="end"
                      disabled={savingFaceId}
                    >
                      {showFaceIdPassword ? <VisibilityOff /> : <Visibility />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
              sx={{
                '& .MuiOutlinedInput-root': {
                  color: '#fff',
                  '& fieldset': {
                    borderColor: 'rgba(255,255,255,0.2)',
                  },
                  '&:hover fieldset': {
                    borderColor: 'rgba(59, 130, 246, 0.5)',
                  },
                  '&.Mui-focused fieldset': {
                    borderColor: '#3b82f6',
                  },
                },
                '& .MuiInputLabel-root': {
                  color: 'rgba(255,255,255,0.6)',
                },
                '& .MuiFormHelperText-root': {
                  color: '#ef4444',
                },
              }}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button 
            onClick={() => setFaceIdPasswordDialog(false)} 
            disabled={savingFaceId}
            sx={{ color: 'rgba(255,255,255,0.7)' }}
          >
            Hủy
          </Button>
          <Button 
            onClick={handleEnableFaceId} 
            disabled={savingFaceId}
            variant="contained"
            sx={{
              background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
              '&:hover': {
                background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
              },
            }}
          >
            {savingFaceId ? 'Đang xác thực...' : 'Xác nhận'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Alert messages */}
      <Snackbar
        open={!!alertMessage}
        autoHideDuration={4000}
        onClose={() => setAlertMessage(null)}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        <Alert
          onClose={() => setAlertMessage(null)}
          severity={alertMessage?.type || 'info'}
          sx={{ 
            width: '100%',
            borderRadius: '12px',
            backdropFilter: 'blur(20px)',
            background: alertMessage?.type === 'success' 
              ? 'rgba(0, 255, 198, 0.15)' 
              : 'rgba(239, 68, 68, 0.15)',
            border: alertMessage?.type === 'success'
              ? '1px solid rgba(0, 255, 198, 0.3)'
              : '1px solid rgba(239, 68, 68, 0.3)',
            color: '#fff',
            '& .MuiAlert-icon': {
              color: alertMessage?.type === 'success' ? '#00FFC6' : '#ef4444'
            }
          }}
        >
          {alertMessage?.text}
        </Alert>
      </Snackbar>
    </Box>
  )
}


