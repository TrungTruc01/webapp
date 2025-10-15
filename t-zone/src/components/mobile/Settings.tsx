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
    <Box>
      {/* Top AppBar removed as requested */}

      <Container sx={{ px: 0, py: 2, pb: 10 }}>
        <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2 }}>
        <IconButton color="inherit" onClick={() => navigate(-1)}>
          <ArrowBackIosNewIcon fontSize="small" />
        </IconButton>
            <Typography variant="h6" fontWeight={800}>Cài đặt</Typography>
          </Stack>
        {!sub ? (
          <Stack spacing={1.25}>
            {items.map((it) => (
              <Paper key={it.key} variant="outlined" sx={{ p: 1.25, borderRadius: 3 }} onClick={() => navigate(`/settings/${it.key}`)}>
                <Stack direction="row" alignItems="center" spacing={1.25}>
                  <Box sx={{ width: 36, height: 36, borderRadius: 2, display: 'grid', placeItems: 'center', bgcolor: 'rgba(255,255,255,0.06)' }}>{it.icon}</Box>
                  <Typography variant="subtitle2" sx={{ flex: 1 }}>{it.title}</Typography>
                  <ChevronRightIcon />
          </Stack>  
        </Paper>
            ))}

            {/* Logout button */}
            <Button fullWidth variant="outlined" color="error" startIcon={<LogoutIcon />} sx={{ mt: 0.5 }} onClick={()=>setLogoutOpen(true)}>Đăng xuất</Button>
          </Stack>
        ) : (
          sub === 'security' ? (
            <Stack spacing={2}>
              {/* Đổi mật khẩu - Accordion */}
              <Accordion elevation={0} disableGutters expanded={changePwdOpen} onChange={(_,exp)=>setChangePwdOpen(exp)} sx={{ border: '1px solid rgba(255,255,255,0.12)', borderRadius: 2, '&:before': { display: 'none' } }}>
                <AccordionSummary expandIcon={<ExpandMoreIcon />} sx={{ borderRadius: 2 }}>
                  <Typography variant="subtitle2">Đổi mật khẩu</Typography>
                </AccordionSummary>
                <AccordionDetails>
                  <Stack spacing={1.25}>
                    <TextField size="small" type="password" label="Mật khẩu hiện tại" fullWidth />
                    <TextField size="small" type="password" label="Mật khẩu mới" fullWidth />
                    <TextField size="small" type="password" label="Nhập lại mật khẩu mới" fullWidth />
                    <Button variant="contained" color="success" onClick={()=>setChangePwdOpen(false)}>Lưu</Button>
                  </Stack>
                </AccordionDetails>
              </Accordion>

              {/* Thiết bị đăng nhập */}
              <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 3 }}>
                <Typography variant="subtitle2" sx={{ mb: 1 }}>Thiết bị đăng nhập</Typography>
                <List dense>
                  {devices.map((d) => (
                    <ListItem key={d.id} secondaryAction={<IconButton edge="end" color="error" onClick={() => removeDevice(d.id)}><DeleteOutlineIcon /></IconButton>}>
                      <DevicesOtherIcon style={{ marginRight: 8, opacity: 0.8 }} />
                      <ListItemText primary={d.name} secondary={`Hoạt động gần nhất: ${d.lastActive}`} />
                    </ListItem>
                  ))}
                </List>
        </Paper>

              {/* Xác thực 2 bước */}
              <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 3 }}>
                <Stack spacing={1}>
                  <Stack direction="row" alignItems="center" justifyContent="space-between">
                    <Typography variant="subtitle2">Xác thực 2 bước</Typography>
                    <Switch checked={twoFA} onChange={(_, v) => setTwoFA(v)} />
                  </Stack>
                  {twoFA && (
                    <>
                      <FormLabel sx={{ mt: 0.5 }}>Chọn phương thức</FormLabel>
                      <FormGroup>
                        <FormControlLabel control={<Checkbox checked={twoFA_SMS} onChange={(_, v)=>setTwoFA_SMS(v)} />} label="SMS" />
                        <FormControlLabel control={<Checkbox checked={twoFA_Email} onChange={(_, v)=>setTwoFA_Email(v)} />} label="Email" />
                      </FormGroup>
                      <Button variant="contained" color="success" sx={{ alignSelf: 'flex-start' }}>Lưu thay đổi</Button>
                    </>
                  )}
          </Stack>
        </Paper>

              {/* Face ID (separate) */}
              <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 3 }}>
                <Stack spacing={1}>
                  <Stack direction="row" alignItems="center" justifyContent="space-between">
                    <Typography variant="subtitle2">Face ID</Typography>
                    <Switch checked={faceIdEnabled} onChange={(_, v)=>setFaceIdEnabled(v)} />
                  </Stack>
                  {faceIdEnabled && (
                    <Stack spacing={1}>
                      <Typography variant="caption" color="text.secondary">Sử dụng Face ID để xác minh khi đăng nhập và thao tác nhạy cảm.</Typography>
                      <Button variant="contained" color="success" sx={{ alignSelf: 'flex-start' }}>Kích hoạt</Button>
                    </Stack>
                  )}
                </Stack>
              </Paper>
            </Stack>
          ) : sub === 'reminders' ? (
            <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 3 }}>
              <Stack spacing={2}>
                <Stack spacing={1}>
                  <Stack direction="row" alignItems="center" spacing={1}><AccessTimeIcon /><Typography variant="subtitle2">Nhắc nhở tập luyện</Typography></Stack>
                  <FormControlLabel control={<Switch checked={workoutReminderOn} onChange={(_, v) => setWorkoutReminderOn(v)} />} label="Bật nhắc nhở" />
                  <TextField size="small" type="time" label="Giờ" value={workoutTime} onChange={(e)=>setWorkoutTime(e.target.value)} InputLabelProps={{ shrink: true }} />
                  <FormControl size="small"><InputLabel>Tần suất</InputLabel><Select label="Tần suất" defaultValue="daily"><MenuItem value="daily">Hàng ngày</MenuItem><MenuItem value="weekdays">Ngày làm việc</MenuItem><MenuItem value="custom">Tuỳ chỉnh</MenuItem></Select></FormControl>
                </Stack>
                <Divider sx={{ opacity: 0.1 }} />
                <Stack spacing={1}>
                  <Stack direction="row" alignItems="center" spacing={1}><OpacityIcon /><Typography variant="subtitle2">Nhắc nhở uống nước</Typography></Stack>
                  <FormControlLabel control={<Switch checked={waterReminderOn} onChange={(_, v)=>setWaterReminderOn(v)} />} label="Bật nhắc nhở" />
                  <FormControl size="small"><InputLabel>Khoảng cách (giờ)</InputLabel><Select label="Khoảng cách (giờ)" value={waterInterval} onChange={(e)=>setWaterInterval(String(e.target.value))}><MenuItem value="1">1</MenuItem><MenuItem value="2">2</MenuItem><MenuItem value="3">3</MenuItem><MenuItem value="4">4</MenuItem></Select></FormControl>
                </Stack>
                <Divider sx={{ opacity: 0.1 }} />
                <Stack spacing={1}>
                  <Stack direction="row" alignItems="center" spacing={1}><SelfImprovementIcon /><Typography variant="subtitle2">Nhắc nhở thiền/giãn cơ</Typography></Stack>
                  <FormControlLabel control={<Switch checked={meditationReminderOn} onChange={(_, v)=>setMeditationReminderOn(v)} />} label="Bật nhắc nhở" />
                  <TextField size="small" type="time" label="Thời gian" value={meditationTime} onChange={(e)=>setMeditationTime(e.target.value)} InputLabelProps={{ shrink: true }} />
                </Stack>
              </Stack>
            </Paper>
          ) : sub === 'appearance' ? (
            <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 3 }}>
              <Stack spacing={2}>
                <Stack direction="row" alignItems="center" spacing={1}><ColorLensIcon /><Typography variant="subtitle2">Chế độ nền</Typography></Stack>
                <FormControlLabel control={<Switch checked={darkMode} onChange={async (_, v)=>{ setDarkMode(v); await save({ preferences: { ...(data?.preferences||{}), darkMode: v } }) }} />} label="Dark mode" />
                <Divider sx={{ opacity: 0.1 }} />
                <FormControl>
                  <FormLabel>Kích thước chữ</FormLabel>
                  <RadioGroup row value={fontSize} onChange={async (e)=>{ const val = e.target.value; setFontSize(val); await save({ preferences: { ...(data?.preferences||{}), fontSize: val } }) }}>
                    <FormControlLabel value="sm" control={<Radio />} label="Nhỏ" />
                    <FormControlLabel value="md" control={<Radio />} label="Trung bình" />
                    <FormControlLabel value="lg" control={<Radio />} label="Lớn" />
                  </RadioGroup>
                </FormControl>
                <Divider sx={{ opacity: 0.1 }} />
                <FormControl size="small">
                  <InputLabel><LanguageIcon sx={{ mr: 1 }} />Ngôn ngữ</InputLabel>
                  <Select label="Ngôn ngữ" value={language} onChange={async (e)=>{ const val = String(e.target.value); setLanguage(val); await save({ preferences: { ...(data?.preferences||{}), language: val } }) }}>
                    <MenuItem value="vi">Tiếng Việt</MenuItem>
                    <MenuItem value="en">English</MenuItem>
                  </Select>
                </FormControl>
              </Stack>
            </Paper>
          ) : sub === 'workout' ? (
            <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 3 }}>
              <Stack spacing={2}>
                <FormControl size="small">
                  <InputLabel>Đơn vị quãng đường</InputLabel>
                  <Select label="Đơn vị quãng đường" value={distanceUnit} onChange={async (e)=>{ const val = String(e.target.value); setDistanceUnit(val); await save({ preferences: { ...(data?.preferences||{}), distanceUnit: val } }) }}>
                    <MenuItem value="km">Kilometer (km)</MenuItem>
                    <MenuItem value="mile">Mile</MenuItem>
                  </Select>
                </FormControl>
                <FormControl size="small">
                  <InputLabel>Năng lượng</InputLabel>
                  <Select label="Năng lượng" value={energyUnit} onChange={async (e)=>{ const val = String(e.target.value); setEnergyUnit(val); await save({ preferences: { ...(data?.preferences||{}), energyUnit: val } }) }}>
                    <MenuItem value="kcal">kcal</MenuItem>
                    <MenuItem value="kj">kJ</MenuItem>
                  </Select>
                </FormControl>
                <FormControl>
                  <FormLabel>Mức độ tập luyện</FormLabel>
                  <RadioGroup row value={intensity} onChange={(e)=>setIntensity(e.target.value)}>
                    <FormControlLabel value="easy" control={<Radio />} label="Cơ bản" />
                    <FormControlLabel value="medium" control={<Radio />} label="Trung bình" />
                    <FormControlLabel value="hard" control={<Radio />} label="Nâng cao" />
                  </RadioGroup>
                </FormControl>
                <Button variant="outlined" startIcon={<DevicesOtherIcon />}>Kết nối thiết bị đeo</Button>
              </Stack>
            </Paper>
          ) : sub === 'notifications' ? (
            <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 3 }}>
              <Stack spacing={1.5}>
                <FormControlLabel control={<Switch checked={notifAll} onChange={(_, v)=>setNotifAll(v)} />} label="Bật tất cả thông báo" />
                <Divider sx={{ opacity: 0.1 }} />
                <FormControlLabel control={<Switch checked={notifChallenge} onChange={(_, v)=>setNotifChallenge(v)} disabled={!notifAll} />} label="Thông báo thử thách" />
                <FormControlLabel control={<Switch checked={notifWeekly} onChange={(_, v)=>setNotifWeekly(v)} disabled={!notifAll} />} label="Thông báo báo cáo tuần" />
                <FormControlLabel control={<Switch checked={notifGoals} onChange={(_, v)=>setNotifGoals(v)} disabled={!notifAll} />} label="Thông báo nhắc nhở mục tiêu" />
              </Stack>
        </Paper>
          ) : (
            <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 3 }}>
              <Stack spacing={1.25}>
                <Button variant="outlined" startIcon={<SupportAgentIcon />}>Liên hệ Admin/CSKH</Button>
                <Button variant="outlined" startIcon={<SupportAgentIcon />}>Chat nhanh với hỗ trợ</Button>
                <Divider sx={{ opacity: 0.1 }} />
                <Typography variant="subtitle2">FAQ</Typography>
                <Stack spacing={1}>
                  <Paper variant="outlined" sx={{ p: 1 }}>Làm sao để đặt mục tiêu tuần?</Paper>
                  <Paper variant="outlined" sx={{ p: 1 }}>Cách liên kết đồng hồ thông minh?</Paper>
                  <Paper variant="outlined" sx={{ p: 1 }}>Tôi quên mật khẩu, làm thế nào?</Paper>
                </Stack>
          </Stack>
        </Paper>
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


