import { 
  Box, 
  Container, 
  IconButton, 
  Stack, 
  Typography, 
  Paper, 
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Chip,
  LinearProgress,
  Switch,
  FormControlLabel,
  Card,
  CardContent,
  Alert,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Avatar,
  Tooltip
} from '@mui/material'
import { 
  ArrowBackIosNew, 
  HelpOutline,
  Bluetooth,
  Battery90,
  Battery50,
  Battery20,
  BatteryAlert,
  Sync,
  SyncProblem,
  CheckCircle,
  Error as ErrorIcon,
  Add,
  Settings,
  Delete,
  Refresh,
  WifiOff,
  LocationOn,
  Security,
  BugReport,
  Smartphone,
  Watch,
  FitnessCenter
} from '@mui/icons-material'
import { useNavigate, useLocation } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { getApiBase } from '../../utils/apiConfig'

// Mock data removed - using real API data

const MOCK_TROUBLESHOOTING = [
  {
    id: 1,
    title: 'Thiết bị không kết nối',
    solution: 'Kiểm tra Bluetooth và đảm bảo thiết bị ở gần',
    icon: <Bluetooth />
  },
  {
    id: 2,
    title: 'Dữ liệu không đồng bộ',
    solution: 'Thử đồng bộ thủ công hoặc khởi động lại ứng dụng',
    icon: <SyncProblem />
  },
  {
    id: 3,
    title: 'Pin thiết bị yếu',
    solution: 'Sạc thiết bị và thử kết nối lại',
    icon: <BatteryAlert />
  }
]

export function Smartwatch() {
  const navigate = useNavigate()
  const location = useLocation()
  
  // State management
  const [devices, setDevices] = useState<any[]>([])
  const [permissions, setPermissions] = useState({
    bluetooth: false,
    location: false,
    backgroundLocation: false,
    notifications: false,
    health: false
  })
  const [syncSettings, setSyncSettings] = useState({
    autoSync: false,
    hrLiveSync: false,
    stepsSync: false,
    sleepDataSync: false,
    gpsSync: false
  })
  // Loading state removed - not needed for this component
  const [showAddDevice, setShowAddDevice] = useState(false)
  const [showSyncSettings, setShowSyncSettings] = useState(false)
  const [showTroubleshooting, setShowTroubleshooting] = useState(false)
  const [showLogs, setShowLogs] = useState(false)
  const [pairingStep, setPairingStep] = useState(0)
  const [isPairing, setIsPairing] = useState(false)

  // Scroll to top when component mounts
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  // Load data from API
  useEffect(() => {
    const loadData = async () => {
      try {
        // Loading started
        const currentUser = localStorage.getItem('currentUser') || 'test_user_data'
        
        // Fetch smartwatch data
        const API_BASE = getApiBase()
        if (!API_BASE) {
          throw new Error('API_BASE not configured')
        }
        const smartwatchResponse = await fetch(`${API_BASE}/api/smartwatch/${currentUser}`)
        if (smartwatchResponse.ok) {
          const smartwatchData = await smartwatchResponse.json()
          setDevices(smartwatchData.devices || [])
          setPermissions(smartwatchData.permissions || permissions)
          setSyncSettings(smartwatchData.syncSettings || syncSettings)
        }
        
        // Steps data will be fetched from health API instead
      } catch (error) {
        console.error('Error loading smartwatch data:', error)
      } finally {
        // Loading completed
      }
    }
    
    loadData()
  }, [])

  // Handle device sync
  const handleSyncDevice = (deviceId: number) => {
    setDevices(prev => prev.map(device => 
      device.id === deviceId 
        ? { ...device, syncStatus: 'syncing', lastSync: new Date().toISOString() }
        : device
    ))
    
    // Mock sync process
    setTimeout(() => {
      setDevices(prev => prev.map(device => 
        device.id === deviceId 
          ? { ...device, syncStatus: 'success' }
          : device
      ))
    }, 2000)
  }

  // Handle device disconnect
  const handleDisconnectDevice = (deviceId: number) => {
    setDevices(prev => prev.map(device => 
      device.id === deviceId 
        ? { ...device, isConnected: false, syncStatus: 'error' }
        : device
    ))
  }

  // Handle device delete
  const handleDeleteDevice = (deviceId: number) => {
    setDevices(prev => prev.filter(device => device.id !== deviceId))
  }

  // Handle pairing process
  const handleStartPairing = () => {
    setIsPairing(true)
    setPairingStep(0)
  }

  const handleNextPairingStep = () => {
    if (pairingStep < 3) {
      setPairingStep(prev => prev + 1)
    } else {
      setIsPairing(false)
      setShowAddDevice(false)
    }
  }

  // Handle sync settings change
  const handleSyncSettingChange = (setting: string, value: boolean) => {
    setSyncSettings(prev => ({ ...prev, [setting]: value }))
  }

  // Get battery icon
  const getBatteryIcon = (battery: number) => {
    if (battery > 75) return <Battery90 color="success" />
    if (battery > 50) return <Battery50 color="warning" />
    if (battery > 25) return <Battery20 color="error" />
    return <BatteryAlert color="error" />
  }

  // Get sync status
  const getSyncStatus = (status: string) => {
    switch (status) {
      case 'success':
        return <CheckCircle color="success" fontSize="small" />
      case 'warning':
        return <SyncProblem color="warning" fontSize="small" />
      case 'error':
        return <ErrorIcon color="error" fontSize="small" />
      case 'syncing':
        return <Sync color="primary" fontSize="small" />
      default:
        return <SyncProblem color="disabled" fontSize="small" />
    }
  }

  // Format last sync time
  const formatLastSync = (lastSync: string) => {
    const date = new Date(lastSync)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    
    if (diffMins < 1) return 'Vừa xong'
    if (diffMins < 60) return `${diffMins} phút trước`
    if (diffMins < 1440) return `${Math.floor(diffMins / 60)} giờ trước`
    return `${Math.floor(diffMins / 1440)} ngày trước`
  }

  // Get device type icon
  const getDeviceIcon = (type: string) => {
    switch (type) {
      case 'smartwatch':
        return <Watch />
      case 'fitness_tracker':
        return <FitnessCenter />
      default:
        return <Smartphone />
    }
  }

  const connectedDevices = devices.filter(device => device.isConnected)
  const disconnectedDevices = devices.filter(device => !device.isConnected)

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      {/* Header */}
      <Stack direction="row" alignItems="center" spacing={1} sx={{ p: 0, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        <IconButton color="inherit" onClick={() => {
          const fromHome = (location.state as any)?.from === 'home'
          if (fromHome) {
            navigate('/')
          } else {
            navigate(-1)
          }
        }}>
          <ArrowBackIosNew fontSize="small" />
        </IconButton>
        <Typography variant="h6" fontWeight={800} sx={{ flex: 1 }}>Smartwatch</Typography>
        <IconButton color="inherit"><HelpOutline /></IconButton>
      </Stack>

      <Container maxWidth={false} sx={{ px: 0, py: 2 }}>
        {/* Permission Status */}
        <Paper variant="outlined" sx={{ p: 2, borderRadius: 3, mb: 3, bgcolor: 'rgba(22,163,74,0.05)' }}>
          <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1 }}>Trạng thái quyền truy cập</Typography>
          <Stack spacing={1}>
            <Stack direction="row" alignItems="center" justifyContent="space-between">
              <Stack direction="row" alignItems="center" spacing={1}>
                <Bluetooth color={permissions.bluetooth ? 'success' : 'error'} />
                <Typography variant="body2">Bluetooth</Typography>
              </Stack>
              <Chip label={permissions.bluetooth ? 'Đã cấp' : 'Chưa cấp'} color={permissions.bluetooth ? 'success' : 'error'} size="small" />
            </Stack>
            <Stack direction="row" alignItems="center" justifyContent="space-between">
              <Stack direction="row" alignItems="center" spacing={1}>
                <LocationOn color={permissions.location ? 'success' : 'error'} />
                <Typography variant="body2">Vị trí</Typography>
              </Stack>
              <Chip label={permissions.location ? 'Đã cấp' : 'Chưa cấp'} color={permissions.location ? 'success' : 'error'} size="small" />
            </Stack>
            <Stack direction="row" alignItems="center" justifyContent="space-between">
              <Stack direction="row" alignItems="center" spacing={1}>
                <Security color={permissions.health ? 'success' : 'error'} />
                <Typography variant="body2">Dữ liệu sức khỏe</Typography>
              </Stack>
              <Chip label={permissions.health ? 'Đã cấp' : 'Chưa cấp'} color={permissions.health ? 'success' : 'error'} size="small" />
            </Stack>
            {!permissions.backgroundLocation && (
              <Alert severity="warning" sx={{ mt: 1 }}>
                <Typography variant="caption">
                  Cần cấp quyền "Vị trí nền" để đồng bộ dữ liệu tự động
                </Typography>
              </Alert>
            )}
          </Stack>
        </Paper>

        {/* Connected Devices */}
        {connectedDevices.length > 0 && (
          <Stack spacing={2} sx={{ mb: 3 }}>
            <Typography variant="subtitle2" fontWeight={700}>Thiết bị đã kết nối</Typography>
            {connectedDevices.map((device) => (
              <Card key={device.id} variant="outlined" sx={{ borderRadius: 3, bgcolor: 'background.paper' }}>
                <CardContent>
                  <Stack direction="row" alignItems="center" spacing={2}>
                    <Avatar sx={{ bgcolor: 'primary.main' }}>
                      {getDeviceIcon(device.type)}
                    </Avatar>
                    <Stack sx={{ flexGrow: 1 }}>
                      <Typography variant="subtitle2" fontWeight={700}>{device.name}</Typography>
                      <Typography variant="caption" color="text.secondary">{device.model}</Typography>
                      <Stack direction="row" alignItems="center" spacing={1} sx={{ mt: 0.5 }}>
                        {getBatteryIcon(device.battery)}
                        <Typography variant="caption">{device.battery}%</Typography>
                        <Typography variant="caption" color="text.secondary">•</Typography>
                        {getSyncStatus(device.syncStatus)}
                        <Typography variant="caption" color="text.secondary">
                          {formatLastSync(device.lastSync)}
                        </Typography>
                      </Stack>
                    </Stack>
                    <Stack direction="row" spacing={1}>
                      <Tooltip title="Đồng bộ ngay">
                        <IconButton 
                          size="small" 
                          onClick={() => handleSyncDevice(device.id)}
                          disabled={device.syncStatus === 'syncing'}
                        >
                          <Sync />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Ngắt kết nối">
                        <IconButton size="small" onClick={() => handleDisconnectDevice(device.id)}>
                          <WifiOff />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Xóa thiết bị">
                        <IconButton size="small" onClick={() => handleDeleteDevice(device.id)}>
                          <Delete />
                        </IconButton>
                      </Tooltip>
                    </Stack>
                  </Stack>
                  {device.syncStatus === 'syncing' && (
                    <LinearProgress sx={{ mt: 1 }} />
                  )}
                </CardContent>
              </Card>
            ))}
          </Stack>
        )}

        {/* Disconnected Devices */}
        {disconnectedDevices.length > 0 && (
          <Stack spacing={2} sx={{ mb: 3 }}>
            <Typography variant="subtitle2" fontWeight={700}>Thiết bị đã ngắt kết nối</Typography>
            {disconnectedDevices.map((device) => (
              <Card key={device.id} variant="outlined" sx={{ borderRadius: 3, bgcolor: 'rgba(255,255,255,0.02)' }}>
                <CardContent>
                  <Stack direction="row" alignItems="center" spacing={2}>
                    <Avatar sx={{ bgcolor: 'text.disabled' }}>
                      {getDeviceIcon(device.type)}
                    </Avatar>
                    <Stack sx={{ flexGrow: 1 }}>
                      <Typography variant="subtitle2" fontWeight={700} color="text.secondary">{device.name}</Typography>
                      <Typography variant="caption" color="text.secondary">{device.model}</Typography>
                      <Stack direction="row" alignItems="center" spacing={1} sx={{ mt: 0.5 }}>
                        <ErrorIcon color="error" fontSize="small" />
                        <Typography variant="caption" color="error">Đã ngắt kết nối</Typography>
                      </Stack>
                    </Stack>
                    <Stack direction="row" spacing={1}>
                      <Button size="small" variant="outlined" startIcon={<Bluetooth />}>
                        Kết nối lại
                      </Button>
                      <IconButton size="small" onClick={() => handleDeleteDevice(device.id)}>
                        <Delete />
                      </IconButton>
                    </Stack>
                  </Stack>
                </CardContent>
              </Card>
            ))}
          </Stack>
        )}

        {/* Add Device CTA */}
        {devices.length === 0 ? (
          <Paper variant="outlined" sx={{ p: 4, borderRadius: 3, textAlign: 'center', bgcolor: 'rgba(255,255,255,0.04)' }}>
            <Smartphone sx={{ fontSize: 60, color: 'primary.main', opacity: 0.7, mb: 2 }} />
            <Typography variant="h6" fontWeight={700} sx={{ mb: 1 }}>Chưa có thiết bị nào</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Kết nối smartwatch hoặc fitness tracker để đồng bộ dữ liệu sức khỏe
            </Typography>
            <Button 
              variant="contained" 
              color="success" 
              size="large" 
              startIcon={<Add />}
              onClick={() => setShowAddDevice(true)}
            >
              Kết nối thiết bị mới
            </Button>
          </Paper>
        ) : (
          <Button 
            variant="contained" 
            color="success" 
            fullWidth 
            startIcon={<Add />}
            onClick={() => setShowAddDevice(true)}
            sx={{ mb: 3 }}
          >
            Kết nối thiết bị mới
          </Button>
        )}

        {/* Sync Settings */}
        <Paper variant="outlined" sx={{ p: 2, borderRadius: 3, mb: 3 }}>
          <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
            <Typography variant="subtitle2" fontWeight={700}>Cài đặt đồng bộ</Typography>
            <IconButton size="small" onClick={() => setShowSyncSettings(true)}>
              <Settings />
            </IconButton>
          </Stack>
          <Stack spacing={1}>
            <FormControlLabel
              control={
                <Switch 
                  checked={syncSettings.autoSync} 
                  onChange={(e) => handleSyncSettingChange('autoSync', e.target.checked)}
                />
              }
              label="Đồng bộ tự động"
            />
            <FormControlLabel
              control={
                <Switch 
                  checked={syncSettings.hrLiveSync} 
                  onChange={(e) => handleSyncSettingChange('hrLiveSync', e.target.checked)}
                />
              }
              label="Đồng bộ nhịp tim trực tiếp"
            />
            <FormControlLabel
              control={
                <Switch 
                  checked={syncSettings.stepsSync} 
                  onChange={(e) => handleSyncSettingChange('stepsSync', e.target.checked)}
                />
              }
              label="Đồng bộ số bước"
            />
            <FormControlLabel
              control={
                <Switch 
                  checked={syncSettings.sleepDataSync} 
                  onChange={(e) => handleSyncSettingChange('sleepDataSync', e.target.checked)}
                />
              }
              label="Đồng bộ dữ liệu giấc ngủ"
            />
          </Stack>
        </Paper>

        {/* Troubleshooting */}
        <Paper variant="outlined" sx={{ p: 2, borderRadius: 3, mb: 3 }}>
          <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
            <Typography variant="subtitle2" fontWeight={700}>Khắc phục sự cố</Typography>
            <Button size="small" onClick={() => setShowTroubleshooting(true)}>
              Xem tất cả
            </Button>
          </Stack>
          <Stack spacing={1}>
            {MOCK_TROUBLESHOOTING.slice(0, 2).map((item) => (
              <Stack key={item.id} direction="row" alignItems="center" spacing={2}>
                <Box sx={{ color: 'primary.main' }}>{item.icon}</Box>
                <Stack sx={{ flexGrow: 1 }}>
                  <Typography variant="body2" fontWeight={600}>{item.title}</Typography>
                  <Typography variant="caption" color="text.secondary">{item.solution}</Typography>
                </Stack>
              </Stack>
            ))}
          </Stack>
          <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
            <Button size="small" variant="outlined" startIcon={<BugReport />} onClick={() => setShowLogs(true)}>
              Xem logs
            </Button>
            <Button size="small" variant="outlined" startIcon={<Delete />}>
              Quên thiết bị
            </Button>
          </Stack>
        </Paper>
      </Container>

      {/* Add Device Modal */}
      <Dialog 
        open={showAddDevice} 
        onClose={() => setShowAddDevice(false)} 
        maxWidth="sm" 
        fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle>
          <Typography variant="h6" fontWeight={700} component="div">Kết nối thiết bị mới</Typography>
        </DialogTitle>
        
        <DialogContent>
          {!isPairing ? (
            <Stack spacing={3} sx={{ mt: 1 }}>
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, bgcolor: 'rgba(22,163,74,0.05)' }}>
                <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1 }}>Trước khi bắt đầu</Typography>
                <Typography variant="body2" color="text.secondary">
                  Đảm bảo thiết bị của bạn đã được bật Bluetooth và ở gần điện thoại
                </Typography>
              </Paper>
              
              <Stack spacing={2}>
                <Typography variant="subtitle2" fontWeight={700}>Các bước kết nối:</Typography>
                <List>
                  <ListItem>
                    <ListItemIcon><Typography variant="h6" color="primary">1</Typography></ListItemIcon>
                    <ListItemText 
                      primary="Bật Bluetooth trên thiết bị" 
                      secondary="Đảm bảo thiết bị ở chế độ có thể phát hiện"
                    />
                  </ListItem>
                  <ListItem>
                    <ListItemIcon><Typography variant="h6" color="primary">2</Typography></ListItemIcon>
                    <ListItemText 
                      primary="Cấp quyền truy cập" 
                      secondary="Cho phép ứng dụng truy cập Bluetooth và vị trí"
                    />
                  </ListItem>
                  <ListItem>
                    <ListItemIcon><Typography variant="h6" color="primary">3</Typography></ListItemIcon>
                    <ListItemText 
                      primary="Chọn thiết bị từ danh sách" 
                      secondary="Tìm và chọn thiết bị của bạn"
                    />
                  </ListItem>
                  <ListItem>
                    <ListItemIcon><Typography variant="h6" color="primary">4</Typography></ListItemIcon>
                    <ListItemText 
                      primary="Xác nhận kết nối" 
                      secondary="Nhập mã xác nhận nếu được yêu cầu"
                    />
                  </ListItem>
                </List>
              </Stack>
            </Stack>
          ) : (
            <Stack spacing={3} sx={{ mt: 1 }}>
              <LinearProgress variant="determinate" value={(pairingStep + 1) * 25} />
              <Typography variant="subtitle2" fontWeight={700}>
                Bước {pairingStep + 1}/4: {
                  pairingStep === 0 ? 'Đang tìm kiếm thiết bị...' :
                  pairingStep === 1 ? 'Đang kết nối...' :
                  pairingStep === 2 ? 'Đang xác thực...' :
                  'Hoàn thành kết nối'
                }
              </Typography>
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, textAlign: 'center' }}>
                <Bluetooth sx={{ fontSize: 48, color: 'primary.main', mb: 1 }} />
                <Typography variant="body2" color="text.secondary">
                  {pairingStep === 0 ? 'Đang quét các thiết bị gần đây...' :
                   pairingStep === 1 ? 'Đang thiết lập kết nối Bluetooth...' :
                   pairingStep === 2 ? 'Đang xác thực bảo mật...' :
                   'Kết nối thành công!'}
                </Typography>
              </Paper>
            </Stack>
          )}
        </DialogContent>
        
        <DialogActions>
          {!isPairing ? (
            <>
              <Button onClick={() => setShowAddDevice(false)}>Hủy</Button>
              <Button variant="contained" color="success" onClick={handleStartPairing}>
                Bắt đầu kết nối
              </Button>
            </>
          ) : (
            <Button variant="contained" color="success" onClick={handleNextPairingStep}>
              {pairingStep < 3 ? 'Tiếp tục' : 'Hoàn thành'}
            </Button>
          )}
        </DialogActions>
      </Dialog>

      {/* Sync Settings Modal */}
      <Dialog 
        open={showSyncSettings} 
        onClose={() => setShowSyncSettings(false)} 
        maxWidth="sm" 
        fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle>
          <Typography variant="h6" fontWeight={700} component="div">Cài đặt đồng bộ</Typography>
        </DialogTitle>
        
        <DialogContent>
          <Stack spacing={3} sx={{ mt: 1 }}>
            <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
              <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 2 }}>Đồng bộ tự động</Typography>
              <Stack spacing={2}>
                <FormControlLabel
                  control={
                    <Switch 
                      checked={syncSettings.autoSync} 
                      onChange={(e) => handleSyncSettingChange('autoSync', e.target.checked)}
                    />
                  }
                  label="Bật đồng bộ tự động"
                />
                <Typography variant="caption" color="text.secondary">
                  Đồng bộ dữ liệu mỗi 15 phút khi thiết bị kết nối
                </Typography>
              </Stack>
            </Paper>

            <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
              <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 2 }}>Dữ liệu đồng bộ</Typography>
              <Stack spacing={2}>
                <FormControlLabel
                  control={
                    <Switch 
                      checked={syncSettings.hrLiveSync} 
                      onChange={(e) => handleSyncSettingChange('hrLiveSync', e.target.checked)}
                    />
                  }
                  label="Nhịp tim trực tiếp"
                />
                <FormControlLabel
                  control={
                    <Switch 
                      checked={syncSettings.stepsSync} 
                      onChange={(e) => handleSyncSettingChange('stepsSync', e.target.checked)}
                    />
                  }
                  label="Số bước"
                />
                <FormControlLabel
                  control={
                    <Switch 
                      checked={syncSettings.sleepDataSync} 
                      onChange={(e) => handleSyncSettingChange('sleepDataSync', e.target.checked)}
                    />
                  }
                  label="Dữ liệu giấc ngủ"
                />
                <FormControlLabel
                  control={
                    <Switch 
                      checked={syncSettings.gpsSync} 
                      onChange={(e) => handleSyncSettingChange('gpsSync', e.target.checked)}
                    />
                  }
                  label="Dữ liệu GPS"
                />
              </Stack>
            </Paper>

            <Alert severity="info">
              <Typography variant="caption">
                Đồng bộ tự động sẽ tiêu tốn pin thiết bị nhiều hơn
              </Typography>
            </Alert>
          </Stack>
        </DialogContent>
        
        <DialogActions>
          <Button onClick={() => setShowSyncSettings(false)}>Hủy</Button>
          <Button variant="contained" color="success">Lưu cài đặt</Button>
        </DialogActions>
      </Dialog>

      {/* Troubleshooting Modal */}
      <Dialog 
        open={showTroubleshooting} 
        onClose={() => setShowTroubleshooting(false)} 
        maxWidth="md" 
        fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle>
          <Typography variant="h6" fontWeight={700} component="div">Khắc phục sự cố</Typography>
        </DialogTitle>
        
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {MOCK_TROUBLESHOOTING.map((item) => (
              <Paper key={item.id} variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                <Stack direction="row" alignItems="center" spacing={2}>
                  <Box sx={{ color: 'primary.main' }}>{item.icon}</Box>
                  <Stack sx={{ flexGrow: 1 }}>
                    <Typography variant="subtitle2" fontWeight={700}>{item.title}</Typography>
                    <Typography variant="body2" color="text.secondary">{item.solution}</Typography>
                  </Stack>
                </Stack>
              </Paper>
            ))}
          </Stack>
        </DialogContent>
        
        <DialogActions>
          <Button onClick={() => setShowTroubleshooting(false)}>Đóng</Button>
        </DialogActions>
      </Dialog>

      {/* Logs Modal */}
      <Dialog 
        open={showLogs} 
        onClose={() => setShowLogs(false)} 
        maxWidth="md" 
        fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle>
          <Typography variant="h6" fontWeight={700} component="div">Logs đồng bộ</Typography>
        </DialogTitle>
        
        <DialogContent>
          <Stack spacing={1} sx={{ mt: 1 }}>
            {[
              { time: '10:30:15', device: 'Apple Watch', action: 'Đồng bộ thành công', status: 'success' },
              { time: '10:15:42', device: 'Samsung Watch', action: 'Kết nối bị mất', status: 'error' },
              { time: '09:45:18', device: 'Apple Watch', action: 'Đồng bộ dữ liệu giấc ngủ', status: 'success' },
              { time: '09:30:05', device: 'Fitbit', action: 'Thử kết nối lại', status: 'warning' },
            ].map((log, index) => (
              <Paper key={index} variant="outlined" sx={{ p: 1.5, borderRadius: 2 }}>
                <Stack direction="row" alignItems="center" justifyContent="space-between">
                  <Stack>
                    <Typography variant="body2" fontWeight={600}>{log.device}</Typography>
                    <Typography variant="caption" color="text.secondary">{log.action}</Typography>
                  </Stack>
                  <Stack alignItems="flex-end">
                    <Typography variant="caption" color="text.secondary">{log.time}</Typography>
                    {log.status === 'success' && <CheckCircle color="success" fontSize="small" />}
                    {log.status === 'error' && <ErrorIcon color="error" fontSize="small" />}
                    {log.status === 'warning' && <SyncProblem color="warning" fontSize="small" />}
                  </Stack>
                </Stack>
              </Paper>
            ))}
          </Stack>
        </DialogContent>
        
        <DialogActions>
          <Button onClick={() => setShowLogs(false)}>Đóng</Button>
          <Button variant="outlined" startIcon={<Refresh />}>Làm mới</Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}