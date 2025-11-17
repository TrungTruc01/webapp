/**
 * Component Demo để test các tính năng bảo mật
 * Sử dụng component này để test Face ID, Touch ID, SMS OTP, Email OTP
 */

import { useState } from 'react'
import { Box, Button, Container, Paper, Stack, Typography, TextField, Alert } from '@mui/material'
import FingerprintIcon from '@mui/icons-material/Fingerprint'
import SmsIcon from '@mui/icons-material/Sms'
import EmailIcon from '@mui/icons-material/Email'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import { useBiometric } from '../../hooks/useBiometric'
import { useTwoFactor } from '../../hooks/useTwoFactor'
import { useUserData } from '../../services/userData'

export function SecurityDemo() {
  const { uid, username, data } = useUserData()
  const biometric = useBiometric(uid)
  const twoFactor = useTwoFactor(uid ?? null, username ?? null)

  const [phoneNumber, setPhoneNumber] = useState('')
  const [email, setEmail] = useState('')
  const [smsCode, setSmsCode] = useState('')
  const [emailCode, setEmailCode] = useState('')
  const [result, setResult] = useState<{ type: 'success' | 'error'; message: string } | null>(null)

  // Test Face ID/Touch ID
  const testBiometric = async () => {
    if (!uid || !data) {
      setResult({ type: 'error', message: 'Vui lòng đăng nhập trước' })
      return
    }

    if (!biometric.isSupported) {
      setResult({ type: 'error', message: 'Trình duyệt không hỗ trợ WebAuthn' })
      return
    }

    if (!biometric.isAvailable) {
      setResult({ type: 'error', message: 'Thiết bị không có xác thực sinh trắc học' })
      return
    }

    const userName = data.fullName || data.name || data.email || 'User'
    const registerResult = await biometric.register(userName)

    if (registerResult.success) {
      setResult({ type: 'success', message: '✅ Đã đăng ký xác thực sinh trắc học thành công!' })
    } else {
      setResult({ type: 'error', message: `❌ ${registerResult.error}` })
    }
  }

  const testBiometricAuth = async () => {
    if (!biometric.isEnabled) {
      setResult({ type: 'error', message: 'Chưa đăng ký xác thực sinh trắc học' })
      return
    }

    const authResult = await biometric.authenticate()

    if (authResult.success) {
      setResult({ type: 'success', message: '✅ Xác thực thành công!' })
    } else {
      setResult({ type: 'error', message: `❌ ${authResult.error}` })
    }
  }

  // Test SMS OTP
  const testSendSMS = async () => {
    if (!phoneNumber) {
      setResult({ type: 'error', message: 'Vui lòng nhập số điện thoại' })
      return
    }

    const sendResult = await twoFactor.sendSMS(phoneNumber)

    if (sendResult.success) {
      setResult({ type: 'success', message: '✅ Đã gửi mã OTP qua SMS! Kiểm tra điện thoại của bạn.' })
    } else {
      setResult({ type: 'error', message: `❌ ${sendResult.error}` })
    }
  }

  const testVerifySMS = async () => {
    if (!smsCode) {
      setResult({ type: 'error', message: 'Vui lòng nhập mã OTP' })
      return
    }

    const verifyResult = await twoFactor.verifySMS(smsCode)

    if (verifyResult.success) {
      setResult({ type: 'success', message: '✅ Xác thực SMS thành công!' })
      setSmsCode('')
    } else {
      setResult({ type: 'error', message: `❌ ${verifyResult.error}` })
    }
  }

  // Test Email OTP
  const testSendEmail = async () => {
    if (!email) {
      setResult({ type: 'error', message: 'Vui lòng nhập email' })
      return
    }

    const sendResult = await twoFactor.sendEmail(email)

    if (sendResult.success) {
      setResult({
        type: 'success',
        message: `✅ Đã tạo mã OTP! Mã của bạn: ${sendResult.code} (Trong production sẽ gửi qua email)`,
      })
    } else {
      setResult({ type: 'error', message: `❌ ${sendResult.error}` })
    }
  }

  const testVerifyEmail = async () => {
    if (!emailCode) {
      setResult({ type: 'error', message: 'Vui lòng nhập mã OTP' })
      return
    }

    const verifyResult = await twoFactor.verifyEmail(emailCode)

    if (verifyResult.success) {
      setResult({ type: 'success', message: '✅ Xác thực Email thành công!' })
      setEmailCode('')
    } else {
      setResult({ type: 'error', message: `❌ ${verifyResult.error}` })
    }
  }

  return (
    <Box
      sx={{
        minHeight: '100vh',
        bgcolor: '#0F1115',
        background: 'radial-gradient(circle at 20% 30%, rgba(0, 255, 198, 0.08) 0%, transparent 50%)',
        py: 4,
      }}
    >
      <Container maxWidth="md">
        <Typography
          variant="h4"
          sx={{
            mb: 4,
            fontWeight: 900,
            background: 'linear-gradient(135deg, #00FFC6, #00B496)',
            backgroundClip: 'text',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}
        >
          🔐 Security Features Demo
        </Typography>

        {result && (
          <Alert
            severity={result.type}
            onClose={() => setResult(null)}
            sx={{
              mb: 3,
              borderRadius: '12px',
              backdropFilter: 'blur(20px)',
            }}
          >
            {result.message}
          </Alert>
        )}

        <Stack spacing={3}>
          {/* Biometric Authentication */}
          <Paper
            elevation={0}
            sx={{
              p: 3,
              borderRadius: '20px',
              background: 'rgba(43, 43, 43, 0.4)',
              backdropFilter: 'blur(25px)',
              border: '1px solid rgba(255,255,255,0.1)',
            }}
          >
            <Stack spacing={2}>
              <Stack direction="row" alignItems="center" spacing={2}>
                <FingerprintIcon sx={{ color: '#00FFC6', fontSize: 32 }} />
                <Typography variant="h6" sx={{ color: '#EAEAEA', fontWeight: 700 }}>
                  Xác Thực Sinh Trắc Học (Face ID / Touch ID)
                </Typography>
              </Stack>

              <Typography sx={{ color: 'rgba(255,255,255,0.6)', fontSize: '14px' }}>
                {!biometric.isSupported
                  ? '❌ Trình duyệt không hỗ trợ WebAuthn'
                  : !biometric.isAvailable
                  ? '❌ Thiết bị không có xác thực sinh trắc học'
                  : biometric.isEnabled
                  ? '✅ Đã kích hoạt'
                  : '💡 Chưa kích hoạt'}
              </Typography>

              {biometric.isSupported && biometric.isAvailable && (
                <Stack direction="row" spacing={2}>
                  <Button
                    variant="contained"
                    onClick={testBiometric}
                    disabled={biometric.loading || biometric.isEnabled}
                    sx={{
                      background: 'linear-gradient(135deg, #00FFC6, #00B496)',
                      color: '#000',
                      fontWeight: 600,
                      '&:disabled': { opacity: 0.5 },
                    }}
                  >
                    {biometric.isEnabled ? '✅ Đã Đăng Ký' : '📝 Đăng Ký'}
                  </Button>

                  {biometric.isEnabled && (
                    <Button
                      variant="outlined"
                      onClick={testBiometricAuth}
                      disabled={biometric.loading}
                      sx={{
                        borderColor: '#00FFC6',
                        color: '#00FFC6',
                        '&:hover': {
                          borderColor: '#00FFC6',
                          background: 'rgba(0, 255, 198, 0.1)',
                        },
                      }}
                    >
                      🔓 Test Xác Thực
                    </Button>
                  )}
                </Stack>
              )}
            </Stack>
          </Paper>

          {/* SMS OTP */}
          <Paper
            elevation={0}
            sx={{
              p: 3,
              borderRadius: '20px',
              background: 'rgba(43, 43, 43, 0.4)',
              backdropFilter: 'blur(25px)',
              border: '1px solid rgba(255,255,255,0.1)',
            }}
          >
            <Stack spacing={2}>
              <Stack direction="row" alignItems="center" spacing={2}>
                <SmsIcon sx={{ color: '#00FFC6', fontSize: 32 }} />
                <Typography variant="h6" sx={{ color: '#EAEAEA', fontWeight: 700 }}>
                  SMS OTP
                </Typography>
              </Stack>

              <TextField
                label="Số điện thoại"
                placeholder="+84 9xx xxx xxx"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                fullWidth
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: '12px',
                    background: 'rgba(0,0,0,0.2)',
                    color: '#EAEAEA',
                  },
                  '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.6)' },
                }}
              />

              <Button
                variant="contained"
                startIcon={<SmsIcon />}
                onClick={testSendSMS}
                disabled={twoFactor.loading}
                sx={{
                  background: 'linear-gradient(135deg, #00FFC6, #00B496)',
                  color: '#000',
                  fontWeight: 600,
                }}
              >
                Gửi Mã OTP
              </Button>

              <TextField
                label="Mã OTP"
                placeholder="Nhập mã 6 số"
                value={smsCode}
                onChange={(e) => setSmsCode(e.target.value)}
                fullWidth
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: '12px',
                    background: 'rgba(0,0,0,0.2)',
                    color: '#EAEAEA',
                  },
                  '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.6)' },
                }}
              />

              <Button
                variant="outlined"
                startIcon={<CheckCircleIcon />}
                onClick={testVerifySMS}
                disabled={twoFactor.loading}
                sx={{
                  borderColor: '#00FFC6',
                  color: '#00FFC6',
                  '&:hover': {
                    borderColor: '#00FFC6',
                    background: 'rgba(0, 255, 198, 0.1)',
                  },
                }}
              >
                Xác Thực
              </Button>
            </Stack>
          </Paper>

          {/* Email OTP */}
          <Paper
            elevation={0}
            sx={{
              p: 3,
              borderRadius: '20px',
              background: 'rgba(43, 43, 43, 0.4)',
              backdropFilter: 'blur(25px)',
              border: '1px solid rgba(255,255,255,0.1)',
            }}
          >
            <Stack spacing={2}>
              <Stack direction="row" alignItems="center" spacing={2}>
                <EmailIcon sx={{ color: '#00FFC6', fontSize: 32 }} />
                <Typography variant="h6" sx={{ color: '#EAEAEA', fontWeight: 700 }}>
                  Email OTP
                </Typography>
              </Stack>

              <Alert severity="info" sx={{ borderRadius: '12px' }}>
                ⚠️ Hiện tại mã OTP sẽ hiển thị trong thông báo. Trong production sẽ gửi qua email.
              </Alert>

              <TextField
                label="Email"
                placeholder="email@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                fullWidth
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: '12px',
                    background: 'rgba(0,0,0,0.2)',
                    color: '#EAEAEA',
                  },
                  '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.6)' },
                }}
              />

              <Button
                variant="contained"
                startIcon={<EmailIcon />}
                onClick={testSendEmail}
                disabled={twoFactor.loading}
                sx={{
                  background: 'linear-gradient(135deg, #00FFC6, #00B496)',
                  color: '#000',
                  fontWeight: 600,
                }}
              >
                Tạo Mã OTP
              </Button>

              <TextField
                label="Mã OTP"
                placeholder="Nhập mã 6 số"
                value={emailCode}
                onChange={(e) => setEmailCode(e.target.value)}
                fullWidth
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: '12px',
                    background: 'rgba(0,0,0,0.2)',
                    color: '#EAEAEA',
                  },
                  '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.6)' },
                }}
              />

              <Button
                variant="outlined"
                startIcon={<CheckCircleIcon />}
                onClick={testVerifyEmail}
                disabled={twoFactor.loading}
                sx={{
                  borderColor: '#00FFC6',
                  color: '#00FFC6',
                  '&:hover': {
                    borderColor: '#00FFC6',
                    background: 'rgba(0, 255, 198, 0.1)',
                  },
                }}
              >
                Xác Thực
              </Button>
            </Stack>
          </Paper>
        </Stack>

        <Paper
          elevation={0}
          sx={{
            mt: 4,
            p: 3,
            borderRadius: '20px',
            background: 'rgba(43, 43, 43, 0.4)',
            backdropFilter: 'blur(25px)',
            border: '1px solid rgba(255,255,255,0.1)',
          }}
        >
          <Typography variant="h6" sx={{ color: '#EAEAEA', fontWeight: 700, mb: 2 }}>
            📚 Hướng Dẫn
          </Typography>
          <Stack spacing={1}>
            <Typography sx={{ color: 'rgba(255,255,255,0.8)', fontSize: '14px' }}>
              1. <strong>Face ID/Touch ID</strong>: Nhấn "Đăng Ký" để kích hoạt xác thực sinh trắc học trên thiết bị
            </Typography>
            <Typography sx={{ color: 'rgba(255,255,255,0.8)', fontSize: '14px' }}>
              2. <strong>SMS OTP</strong>: Nhập số điện thoại (định dạng +84...) và nhấn "Gửi Mã OTP"
            </Typography>
            <Typography sx={{ color: 'rgba(255,255,255,0.8)', fontSize: '14px' }}>
              3. <strong>Email OTP</strong>: Nhập email và nhấn "Tạo Mã OTP" (mã sẽ hiển thị trong thông báo)
            </Typography>
          </Stack>
        </Paper>
      </Container>
    </Box>
  )
}

