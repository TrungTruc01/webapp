import { useState, useEffect } from 'react'
import { Box, Button, IconButton, Typography, Stack, Paper } from '@mui/material'
import CloseIcon from '@mui/icons-material/Close'
import ArrowBackIosNewIcon from '@mui/icons-material/ArrowBackIosNew'
import ArrowForwardIosIcon from '@mui/icons-material/ArrowForwardIos'

type InstallGuideProps = {
  onClose: () => void
}

// Detect device type
function detectDevice(): 'ios' | 'android' | 'other' {
  if (typeof window === 'undefined') return 'other'
  
  const userAgent = navigator.userAgent || navigator.vendor || (window as any).opera
  
  // iOS detection
  if (/iPad|iPhone|iPod/.test(userAgent) && !(window as any).MSStream) {
    return 'ios'
  }
  
  // Android detection
  if (/android/i.test(userAgent)) {
    return 'android'
  }
  
  return 'other'
}

// Helper function to get image path
function getImagePath(device: 'ios' | 'android' | 'other', stepNumber: number): string {
  const deviceFolder = device === 'ios' ? 'ios' : 'android'
  return `/anhHD/${deviceFolder}/${stepNumber}.jpg`
}

// iOS steps
const iosSteps = [
  {
    title: 'Bước 1: Nhấn nút Chia sẻ',
    description: 'Khi đang mở T-Zone trên Safari, chạm nút Chia sẻ ở thanh công cụ dưới cùng',
    stepNumber: 1,
    instruction: 'Biểu tượng là hình vuông với mũi tên hướng lên'
  },
  {
    title: 'Bước 2: Tìm "Thêm vào Màn hình chính"',
    description: 'Cuộn danh sách hành động để thấy mục "Thêm vào Màn hình chính"',
    stepNumber: 2,
    instruction: 'Nếu chưa thấy, kéo menu xuống dưới để hiện đầy đủ các tùy chọn'
  },
  {
    title: 'Bước 3: Đặt tên và nhấn "Thêm"',
    description: 'Nhập tên mong muốn (hoặc giữ mặc định) rồi nhấn nút "Thêm" bên phải',
    stepNumber: 3,
    instruction: 'Nhấn “Thêm” ở góc trên bên phải để tạo biểu tượng'
  },
  {
    title: 'Bước 4: Tìm ứng dụng vừa được thêm',
    description: 'Quay ra màn hình chính, tìm biểu tượng T-Zone mới xuất hiện và mở để dùng',
    stepNumber: 4,
    instruction: 'Biểu tượng sẽ nằm ở trang cuối hoặc vị trí trống gần nhất'
  }
]

// Android steps
const androidSteps = [
  {
    title: 'Bước 1: Mở menu trình duyệt',
    description: 'Nhấn vào biểu tượng menu (3 chấm) ở góc trên bên phải',
    stepNumber: 1,
    instruction: 'Tìm và nhấn vào biểu tượng 3 chấm dọc ở thanh công cụ trình duyệt'
  },
  {
    title: 'Bước 2: Chọn "Cài đặt" hoặc "Thêm vào màn hình chính"',
    description: 'Tìm và chọn tùy chọn "Cài đặt" hoặc "Thêm vào màn hình chính"',
    stepNumber: 2,
    instruction: 'Trong menu, tìm tùy chọn "Cài đặt" hoặc "Thêm vào màn hình chính"'
  },
  {
    title: 'Bước 3: Xác nhận cài đặt',
    description: 'Nhấn "Cài đặt" hoặc "Thêm" để xác nhận',
    stepNumber: 3,
    instruction: 'Nhấn nút "Cài đặt" hoặc "Thêm" để hoàn tất quá trình'
  },
  {
    title: 'Bước 4: Tìm ứng dụng trên màn hình chính',
    description: 'Ứng dụng sẽ xuất hiện trên màn hình chính của bạn',
    stepNumber: 4,
    instruction: 'Kiểm tra màn hình chính để tìm biểu tượng ứng dụng T-Zone'
  }
]

export function InstallGuide({ onClose }: InstallGuideProps) {
  const [currentStep, setCurrentStep] = useState(0)
  const [device, setDevice] = useState<'ios' | 'android' | 'other'>('other')
  
  useEffect(() => {
    const detectedDevice = detectDevice()
    console.log('📱 Detected device:', detectedDevice)
    setDevice(detectedDevice)
  }, [])
  
  useEffect(() => {
    console.log('🎯 InstallGuide mounted, showing guide')
  }, [])
  
  const steps = device === 'ios' ? iosSteps : device === 'android' ? androidSteps : androidSteps // Default to Android for other devices
  
  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1)
    } else {
      handleFinish()
    }
  }
  
  const handlePrev = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1)
    }
  }
  
  const handleFinish = () => {
    try {
      localStorage.setItem('tz-install-guide-seen', '1')
    } catch {}
    onClose()
  }
  
  const handleSkip = () => {
    handleFinish()
  }
  
  return (
    <Box
      sx={{
        position: 'fixed',
        inset: 0,
        zIndex: 10000,
        bgcolor: 'rgba(0, 0, 0, 0.9)',
        backdropFilter: 'blur(10px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        p: 2
      }}
    >
      <Paper
        sx={{
          maxWidth: 420,
          width: '100%',
          bgcolor: 'rgba(30, 30, 30, 0.95)',
          borderRadius: 3,
          overflow: 'hidden',
          position: 'relative',
          border: '1px solid rgba(255, 255, 255, 0.1)'
        }}
      >
        {/* Close button */}
        <IconButton
          onClick={handleSkip}
          sx={{
            position: 'absolute',
            top: 12,
            right: 12,
            zIndex: 10,
            color: 'rgba(255, 255, 255, 0.7)',
            bgcolor: 'rgba(0, 0, 0, 0.3)',
            '&:hover': { color: 'white', bgcolor: 'rgba(0, 0, 0, 0.5)' },
            width: 32,
            height: 32
          }}
        >
          <CloseIcon sx={{ fontSize: 18 }} />
        </IconButton>
        
        {/* Image Section */}
        <Box
          sx={{
            width: '100%',
            bgcolor: 'rgba(0, 0, 0, 0.3)',
            position: 'relative',
            overflow: 'hidden',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            py: 2
          }}
        >
          <img
            src={getImagePath(device, steps[currentStep].stepNumber)}
            alt={`Bước ${currentStep + 1}`}
            style={{
              maxWidth: '100%',
              height: 'auto',
              width: 'auto',
              maxHeight: '400px',
              display: 'block',
              objectFit: 'contain'
            }}
            onError={(e) => {
              console.error('Failed to load image:', getImagePath(device, steps[currentStep].stepNumber))
              ;(e.target as HTMLImageElement).style.display = 'none'
            }}
          />
          {/* Step indicator overlay */}
          <Box
            sx={{
              position: 'absolute',
              top: 12,
              left: 12,
              bgcolor: 'rgba(0, 0, 0, 0.6)',
              borderRadius: 2,
              px: 1.5,
              py: 0.5
            }}
          >
            <Typography variant="caption" sx={{ color: 'white', fontWeight: 600 }}>
              {currentStep + 1}/{steps.length}
            </Typography>
          </Box>
        </Box>
        
        {/* Content Section */}
        <Box sx={{ p: 3 }}>
          <Stack spacing={2}>
            {/* Title */}
            <Typography variant="h6" fontWeight={700} sx={{ color: 'white', textAlign: 'center' }}>
              {steps[currentStep].title}
            </Typography>
            
            {/* Description */}
            <Typography variant="body2" sx={{ color: 'rgba(255, 255, 255, 0.7)', textAlign: 'center', lineHeight: 1.6 }}>
              {steps[currentStep].description}
            </Typography>
            
            {/* Progress dots */}
            <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1, pt: 1 }}>
              {steps.map((_, index) => (
                <Box
                  key={index}
                  sx={{
                    width: 6,
                    height: 6,
                    borderRadius: '50%',
                    bgcolor: index === currentStep ? '#10b981' : 'rgba(255, 255, 255, 0.3)',
                    transition: 'all 0.3s ease'
                  }}
                />
              ))}
            </Box>
          </Stack>
        </Box>
        
        {/* Navigation */}
        <Box sx={{ px: 3, pb: 3, display: 'flex', gap: 1.5 }}>
          <Button
            onClick={handlePrev}
            disabled={currentStep === 0}
            startIcon={<ArrowBackIosNewIcon sx={{ fontSize: 16 }} />}
            sx={{
              flex: 1,
              color: 'white',
              bgcolor: 'rgba(255, 255, 255, 0.1)',
              '&:hover': { bgcolor: 'rgba(255, 255, 255, 0.2)' },
              '&:disabled': { color: 'rgba(255, 255, 255, 0.3)', bgcolor: 'rgba(255, 255, 255, 0.05)' },
              py: 1.2,
              fontSize: '0.875rem',
              textTransform: 'none'
            }}
          >
            Trước
          </Button>
          <Button
            onClick={handleNext}
            endIcon={currentStep === steps.length - 1 ? null : <ArrowForwardIosIcon sx={{ fontSize: 16 }} />}
            sx={{
              flex: 1,
              color: 'white',
              bgcolor: '#10b981',
              '&:hover': { bgcolor: '#059669' },
              py: 1.2,
              fontSize: '0.875rem',
              textTransform: 'none',
              fontWeight: 600
            }}
          >
            {currentStep === steps.length - 1 ? 'Hoàn tất' : 'Tiếp theo'}
          </Button>
        </Box>
      </Paper>
    </Box>
  )
}

