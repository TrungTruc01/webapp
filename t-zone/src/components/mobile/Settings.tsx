import { Box, Button, Container, IconButton, Paper, Stack, Typography, Dialog, DialogTitle, DialogContent, DialogContentText, DialogActions, Divider, FormControlLabel, Switch, TextField, List, ListItem, ListItemText, FormControl, InputLabel, Select, MenuItem, RadioGroup, Radio, FormLabel, Accordion, AccordionSummary, AccordionDetails, FormGroup, Checkbox } from '@mui/material'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import SecurityIcon from '@mui/icons-material/Security'
import NotificationsActiveIcon from '@mui/icons-material/NotificationsActive'
import ColorLensIcon from '@mui/icons-material/ColorLens'
import FitnessCenterIcon from '@mui/icons-material/FitnessCenter'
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
import FaceIcon from '@mui/icons-material/Face'
import { useLocation, useNavigate } from 'react-router-dom'
import { useUserData } from '../../services/userData.tsx'
import { signOut } from 'firebase/auth'
import { getFirebase } from '../../lib/firebase'
import { useState, useEffect } from 'react'

export function Settings() {
  const navigate = useNavigate()
  const location = useLocation()
  const sub = location.pathname.split('/')[2] || ''
  const { data, save } = useUserData()

  // Scroll to top when component mounts
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  useEffect(() => {
    if (data?.preferences) {
      const p: any = data.preferences
      if (p.darkMode !== undefined) setDarkMode(!!p.darkMode)
      if (p.fontSize) setFontSize(p.fontSize)
      if (p.language) setLanguage(p.language)
      if (p.distanceUnit) setDistanceUnit(p.distanceUnit)
      if (p.energyUnit) setEnergyUnit(p.energyUnit)
    }
  }, [data])

  // AppBar removed; keeping placeholders for previous handlers removed

  const items = [
    { key: 'security', icon: <SecurityIcon />, title: 'Bảo mật đăng nhập' },
    { key: 'reminders', icon: <NotificationsActiveIcon />, title: 'Cài đặt nhắc nhở' },
    { key: 'appearance', icon: <ColorLensIcon />, title: 'Cài đặt giao diện' },
    { key: 'workout', icon: <FitnessCenterIcon />, title: 'Cài đặt tập luyện' },
    { key: 'notifications', icon: <NotificationsIcon />, title: 'Cài đặt thông báo' },
    { key: 'support', icon: <HelpCenterIcon />, title: 'Trung tâm hỗ trợ' },
  ]

  

  // Local demo states for subpages
  const [twoFA, setTwoFA] = useState(false)
  const [twoFA_SMS, setTwoFA_SMS] = useState<boolean>(false)
  const [twoFA_Email, setTwoFA_Email] = useState<boolean>(false)
  const [faceIdEnabled, setFaceIdEnabled] = useState<boolean>(false)
  const [changePwdOpen, setChangePwdOpen] = useState(false)
  const [devices, setDevices] = useState<Array<{ id: string; name: string; lastActive: string }>>([
    { id: 'd1', name: 'iPhone 13', lastActive: 'Hôm qua 20:10' },
    { id: 'd2', name: 'Pixel 7', lastActive: 'Hôm nay 09:05' },
  ])
  const [workoutReminderOn, setWorkoutReminderOn] = useState(true)
  const [workoutTime, setWorkoutTime] = useState('18:30')
  const [waterReminderOn, setWaterReminderOn] = useState(false)
  const [waterInterval, setWaterInterval] = useState('2')
  const [meditationReminderOn, setMeditationReminderOn] = useState(true)
  const [meditationTime, setMeditationTime] = useState('21:00')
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

  const removeDevice = (id: string) => setDevices(devices.filter(d => d.id !== id))

  return (
    <Box sx={{ 
      bgcolor: '#0F1115', 
      minHeight: '100vh',
      position: 'relative',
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
      <Container sx={{ px: 2.5, py: 3, pb: 10, position: 'relative', zIndex: 1 }}>
        {/* Header */}
        <Stack direction="row" alignItems="center" spacing={2} sx={{ mb: 4 }}>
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
                bgcolor: 'rgba(0, 255, 198, 0.1)',
                border: '1px solid rgba(0, 255, 198, 0.3)',
                boxShadow: '0 0 20px rgba(0, 255, 198, 0.2)'
              }
            }}
          >
            <ArrowBackIosNewIcon sx={{ fontSize: 18, color: '#EAEAEA' }} />
        </IconButton>
          <Typography 
            variant="h5" 
            sx={{ 
              fontWeight: 900, 
              fontSize: '28px',
              fontFamily: 'Poppins, Inter, sans-serif',
              background: 'linear-gradient(135deg, #FFFFFF, rgba(255,255,255,0.7))',
              backgroundClip: 'text',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent'
            }}
          >
            ⚙️ Cài đặt
          </Typography>
          </Stack>

        {!sub ? (
          <Stack spacing={2.5}>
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
            <Stack spacing={3}>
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
                      fullWidth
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
                    <TextField 
                      size="small" 
                      type="password" 
                      label="Mật khẩu mới" 
                      fullWidth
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
                    <TextField 
                      size="small" 
                      type="password" 
                      label="Nhập lại mật khẩu mới" 
                      fullWidth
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
                    <Button 
                      variant="contained" 
                      fullWidth
                      onClick={()=>setChangePwdOpen(false)}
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
                        }
                      }}
                    >
                      Lưu
                    </Button>
                  </Stack>
                </AccordionDetails>
              </Accordion>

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
                <List dense sx={{ p: 0 }}>
                  {devices.map((d) => (
                    <ListItem 
                      key={d.id} 
                      secondaryAction={
                        <IconButton 
                          edge="end" 
                          onClick={() => removeDevice(d.id)}
                          sx={{
                            color: '#ef4444',
                            '&:hover': {
                              background: 'rgba(239, 68, 68, 0.15)',
                              boxShadow: '0 0 12px rgba(239, 68, 68, 0.3)'
                            }
                          }}
                        >
                          <DeleteOutlineIcon />
                        </IconButton>
                      }
                      sx={{
                        mb: 1.5,
                        py: 1.5,
                        px: 2,
                        background: 'rgba(0,0,0,0.2)',
                        backdropFilter: 'blur(10px)',
                        borderRadius: '16px',
                        border: '1px solid rgba(255,255,255,0.08)',
                        transition: 'all 0.2s ease',
                        '&:hover': {
                          border: '1px solid rgba(255,255,255,0.15)',
                          background: 'rgba(0,0,0,0.3)'
                        },
                        '&:last-child': { mb: 0 }
                      }}
                    >
                      <DevicesOtherIcon style={{ marginRight: 12, color: '#EAEAEA', opacity: 0.8 }} />
                      <ListItemText 
                        primary={d.name}
                        secondary={`Hoạt động gần nhất: ${d.lastActive}`}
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
                      checked={twoFA} 
                      onChange={(_, v) => setTwoFA(v)}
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
                  {twoFA && (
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
                              sx={{
                                color: 'rgba(255,255,255,0.3)',
                                '&.Mui-checked': { color: '#00FFC6' }
                              }}
                            />
                          } 
                          label={<Typography sx={{ color: '#EAEAEA', fontSize: '14px' }}>Email</Typography>}
                        />
                      </FormGroup>
                      <Button 
                        variant="contained" 
                        sx={{ 
                          alignSelf: 'flex-start',
                          py: 1.2,
                          px: 3,
                          borderRadius: '12px',
                          background: 'linear-gradient(135deg, rgba(0, 255, 198, 0.8), rgba(0, 180, 150, 0.8))',
                          fontWeight: 600,
                          fontSize: '13px',
                          textTransform: 'none',
                          fontFamily: 'Poppins, Inter, sans-serif',
                          boxShadow: '0 4px 16px rgba(0, 255, 198, 0.3)',
                          '&:hover': {
                            background: 'linear-gradient(135deg, rgba(0, 255, 198, 0.9), rgba(0, 180, 150, 0.9))',
                            boxShadow: '0 6px 20px rgba(0, 255, 198, 0.4)'
                          }
                        }}
                      >
                        Lưu thay đổi
                      </Button>
                    </>
                  )}
          </Stack>
        </Paper>

              {/* Face ID */}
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
                        <FaceIcon sx={{ fontSize: 20, color: '#EAEAEA' }} />
                      </Box>
                      <Typography 
                        variant="subtitle2"
                        fontWeight={600}
                        fontSize="15px"
                        fontFamily="Poppins, Inter, sans-serif"
                        color="#EAEAEA"
                      >
                        Face ID
                      </Typography>
                    </Stack>
                    <Switch 
                      checked={faceIdEnabled} 
                      onChange={(_, v)=>setFaceIdEnabled(v)}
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
                  {faceIdEnabled && (
                    <Stack spacing={1.5}>
                      <Typography 
                        variant="caption" 
                        sx={{ color: 'rgba(255,255,255,0.6)', fontSize: '13px', lineHeight: 1.5 }}
                      >
                        Sử dụng Face ID để xác minh khi đăng nhập và thao tác nhạy cảm.
                      </Typography>
                      <Button 
                        variant="contained" 
                        sx={{ 
                          alignSelf: 'flex-start',
                          py: 1.2,
                          px: 3,
                          borderRadius: '12px',
                          background: 'linear-gradient(135deg, rgba(0, 255, 198, 0.8), rgba(0, 180, 150, 0.8))',
                          fontWeight: 600,
                          fontSize: '13px',
                          textTransform: 'none',
                          fontFamily: 'Poppins, Inter, sans-serif',
                          boxShadow: '0 4px 16px rgba(0, 255, 198, 0.3)',
                          '&:hover': {
                            background: 'linear-gradient(135deg, rgba(0, 255, 198, 0.9), rgba(0, 180, 150, 0.9))',
                            boxShadow: '0 6px 20px rgba(0, 255, 198, 0.4)'
                          }
                        }}
                      >
                        Kích hoạt
                      </Button>
                    </Stack>
                  )}
                </Stack>
              </Paper>
            </Stack>
          ) : sub === 'reminders' ? (
            <Stack spacing={3}>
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
                          checked={workoutReminderOn} 
                          onChange={(_, v) => setWorkoutReminderOn(v)}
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
                      value={workoutTime} 
                      onChange={(e)=>setWorkoutTime(e.target.value)} 
                      InputLabelProps={{ shrink: true }}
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
                      <Select label="Tần suất" defaultValue="daily">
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
                          checked={waterReminderOn} 
                          onChange={(_, v)=>setWaterReminderOn(v)}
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
                      <Select label="Khoảng cách (giờ)" value={waterInterval} onChange={(e)=>setWaterInterval(String(e.target.value))}>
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
                          checked={meditationReminderOn} 
                          onChange={(_, v)=>setMeditationReminderOn(v)}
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
                      value={meditationTime} 
                      onChange={(e)=>setMeditationTime(e.target.value)} 
                      InputLabelProps={{ shrink: true }}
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
            <Stack spacing={3}>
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
                        onChange={async (_, v)=>{ setDarkMode(v); await save({ preferences: { ...(data?.preferences||{}), darkMode: v } }) }}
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
                      onChange={async (e)=>{ const val = e.target.value; setFontSize(val); await save({ preferences: { ...(data?.preferences||{}), fontSize: val } }) }}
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
                      onChange={async (e)=>{ const val = String(e.target.value); setLanguage(val); await save({ preferences: { ...(data?.preferences||{}), language: val } }) }}
                    >
                    <MenuItem value="vi">Tiếng Việt</MenuItem>
                    <MenuItem value="en">English</MenuItem>
                  </Select>
                </FormControl>
              </Stack>
            </Paper>
            </Stack>
          ) : sub === 'workout' ? (
            <Stack spacing={3}>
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
            <Stack spacing={3}>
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
                        onChange={(_, v)=>setNotifAll(v)}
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
                        onChange={(_, v)=>setNotifChallenge(v)} 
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
                        onChange={(_, v)=>setNotifWeekly(v)} 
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
                        onChange={(_, v)=>setNotifGoals(v)} 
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
          ) : (
            <Stack spacing={3}>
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
    </Box>
  )
}


