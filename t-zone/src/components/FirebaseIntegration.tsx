/**
 * Firebase Integration Component - Component để tích hợp Firebase vào các trang mobile
 * Cung cấp các chức năng chung cho tất cả component mobile
 */

import React, { createContext, useContext, useEffect, useState } from 'react'
import { Box, Alert, Snackbar, CircularProgress } from '@mui/material'
import { useAuth, useUserProfile, useActivityLogs, useNotifications } from '../hooks/useFirebase'
import { Typography } from '@mui/material'

// Context để chia sẻ trạng thái Firebase
interface FirebaseContextType {
  isAuthenticated: boolean
  user: any
  profile: any
  loading: boolean
  error: string | null
  notifications: any[]
  addActivityLog: (log: any) => Promise<void>
  markNotificationAsRead: (id: string) => Promise<void>
}

const FirebaseContext = createContext<FirebaseContextType | null>(null)

export function FirebaseProvider({ children }: { children: React.ReactNode }) {
  const { user, isAuthenticated, loading: authLoading } = useAuth()
  const { profile, loading: profileLoading, error: profileError } = useUserProfile()
  const { addActivityLog } = useActivityLogs()
  const { notifications, markAsRead } = useNotifications()
  
  const [error, setError] = useState<string | null>(null)
  const [showError, setShowError] = useState(false)

  const loading = authLoading || profileLoading

  // Handle errors
  useEffect(() => {
    if (profileError) {
      setError(profileError)
      setShowError(true)
    }
  }, [profileError])

  const handleAddActivityLog = async (log: any) => {
    try {
      await addActivityLog(log)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add activity log')
      setShowError(true)
    }
  }

  const handleMarkNotificationAsRead = async (id: string) => {
    try {
      await markAsRead(id)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to mark notification as read')
      setShowError(true)
    }
  }

  const contextValue: FirebaseContextType = {
    isAuthenticated,
    user,
    profile,
    loading,
    error,
    notifications,
    addActivityLog: handleAddActivityLog,
    markNotificationAsRead: handleMarkNotificationAsRead
  }

  return (
    <FirebaseContext.Provider value={contextValue}>
      {children}
      
      {/* Error Snackbar */}
      <Snackbar
        open={showError}
        autoHideDuration={6000}
        onClose={() => setShowError(false)}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        <Alert 
          onClose={() => setShowError(false)} 
          severity="error" 
          sx={{ width: '100%' }}
        >
          {error}
        </Alert>
      </Snackbar>
    </FirebaseContext.Provider>
  )
}

export function useFirebaseContext() {
  const context = useContext(FirebaseContext)
  if (!context) {
    throw new Error('useFirebaseContext must be used within a FirebaseProvider')
  }
  return context
}

// Loading component
export function FirebaseLoading({ message = 'Đang tải...' }: { message?: string }) {
  return (
    <Box 
      sx={{ 
        display: 'flex', 
        flexDirection: 'column',
        alignItems: 'center', 
        justifyContent: 'center', 
        minHeight: '50vh',
        gap: 2
      }}
    >
      <CircularProgress 
        size={40} 
        sx={{ 
          color: '#10b981',
          '& .MuiCircularProgress-circle': {
            strokeLinecap: 'round',
          }
        }} 
      />
      <Typography 
        variant="body2" 
        sx={{ 
          color: 'rgba(255,255,255,0.7)',
          fontWeight: 500
        }}
      >
        {message}
      </Typography>
    </Box>
  )
}

// Authentication guard component
export function AuthGuard({ 
  children, 
  fallback 
}: { 
  children: React.ReactNode
  fallback?: React.ReactNode 
}) {
  const { isAuthenticated, loading } = useFirebaseContext()

  if (loading) {
    return <FirebaseLoading message="Đang kiểm tra đăng nhập..." />
  }

  if (!isAuthenticated) {
    return fallback || (
      <Box 
        sx={{ 
          display: 'flex', 
          flexDirection: 'column',
          alignItems: 'center', 
          justifyContent: 'center', 
          minHeight: '50vh',
          gap: 2,
          p: 3
        }}
      >
        <Typography 
          variant="h6" 
          sx={{ 
            color: 'rgba(255,255,255,0.9)',
            fontWeight: 600,
            textAlign: 'center'
          }}
        >
          🔒 Cần đăng nhập
        </Typography>
        <Typography 
          variant="body2" 
          sx={{ 
            color: 'rgba(255,255,255,0.7)',
            textAlign: 'center',
            maxWidth: 300
          }}
        >
          Vui lòng đăng nhập để sử dụng tính năng này
        </Typography>
      </Box>
    )
  }

  return <>{children}</>
}

// User info component
export function UserInfo({ 
  showAvatar = true, 
  showName = true,
  size = 'medium' 
}: { 
  showAvatar?: boolean
  showName?: boolean
  size?: 'small' | 'medium' | 'large'
}) {
  const { user, profile, loading } = useFirebaseContext()

  if (loading) {
    return <CircularProgress size={20} />
  }

  const displayName = profile?.fullName || user?.displayName || 'Người dùng'
  const avatarSize = size === 'small' ? 24 : size === 'large' ? 48 : 32

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
      {showAvatar && (
        <Box
          sx={{
            width: avatarSize,
            height: avatarSize,
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #10b981, #14b8a6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'white',
            fontWeight: 700,
            fontSize: avatarSize * 0.4,
            border: '2px solid rgba(16, 185, 129, 0.3)',
            boxShadow: '0 0 10px rgba(16, 185, 129, 0.2)'
          }}
        >
          {displayName.charAt(0).toUpperCase()}
        </Box>
      )}
      {showName && (
        <Typography 
          variant={size === 'small' ? 'caption' : 'body2'}
          sx={{ 
            fontWeight: 600,
            color: 'rgba(255,255,255,0.9)'
          }}
        >
          {displayName}
        </Typography>
      )}
    </Box>
  )
}

// Activity stats component
export function ActivityStats() {
  const { } = useFirebaseContext()
  
  // Mock stats - trong thực tế sẽ lấy từ Firebase
  const stats = {
    totalActivities: 156,
    totalDuration: 1240, // minutes
    totalCalories: 8450,
    streak: 7
  }

  return (
    <Box sx={{ 
      display: 'grid', 
      gridTemplateColumns: 'repeat(2, 1fr)', 
      gap: 2,
      p: 2,
      borderRadius: '16px',
      background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.1), rgba(20, 184, 166, 0.05))',
      border: '1px solid rgba(16, 185, 129, 0.2)'
    }}>
      <Box sx={{ textAlign: 'center' }}>
        <Typography variant="h6" sx={{ color: '#10b981', fontWeight: 700 }}>
          {stats.totalActivities}
        </Typography>
        <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)' }}>
          Hoạt động
        </Typography>
      </Box>
      <Box sx={{ textAlign: 'center' }}>
        <Typography variant="h6" sx={{ color: '#10b981', fontWeight: 700 }}>
          {Math.floor(stats.totalDuration / 60)}h
        </Typography>
        <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)' }}>
          Thời gian
        </Typography>
      </Box>
      <Box sx={{ textAlign: 'center' }}>
        <Typography variant="h6" sx={{ color: '#10b981', fontWeight: 700 }}>
          {stats.totalCalories.toLocaleString()}
        </Typography>
        <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)' }}>
          Calories
        </Typography>
      </Box>
      <Box sx={{ textAlign: 'center' }}>
        <Typography variant="h6" sx={{ color: '#10b981', fontWeight: 700 }}>
          {stats.streak}
        </Typography>
        <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)' }}>
          Ngày liên tiếp
        </Typography>
      </Box>
    </Box>
  )
}

// Quick actions component
export function QuickActions() {
  const { addActivityLog, isAuthenticated } = useFirebaseContext()

  const handleQuickAction = async (type: string, title: string) => {
    if (!isAuthenticated) {
      alert('Vui lòng đăng nhập để sử dụng tính năng này!')
      return
    }

    try {
      await addActivityLog({
        type,
        title,
        description: `Hoạt động ${title} được thêm nhanh`,
        duration: 30,
        date: new Date()
      })
      alert(`Đã thêm hoạt động: ${title}`)
    } catch (error) {
      console.error('Error adding quick action:', error)
    }
  }

  const actions = [
    { type: 'running', title: 'Chạy bộ', icon: '🏃', color: '#10b981' },
    { type: 'meditation', title: 'Thiền', icon: '🧘', color: '#8b5cf6' },
    { type: 'workout', title: 'Tập luyện', icon: '💪', color: '#f59e0b' },
    { type: 'nutrition', title: 'Dinh dưỡng', icon: '🥗', color: '#ef4444' }
  ]

  return (
    <Box sx={{ 
      display: 'grid', 
      gridTemplateColumns: 'repeat(2, 1fr)', 
      gap: 2,
      p: 2
    }}>
      {actions.map((action) => (
        <Box
          key={action.type}
          onClick={() => handleQuickAction(action.type, action.title)}
          sx={{
            p: 2,
            borderRadius: '16px',
            background: `linear-gradient(135deg, ${action.color}20, ${action.color}10)`,
            border: `1px solid ${action.color}40`,
            cursor: 'pointer',
            transition: 'all 0.3s ease',
            textAlign: 'center',
            '&:hover': {
              transform: 'translateY(-2px)',
              boxShadow: `0 8px 25px ${action.color}30`
            }
          }}
        >
          <Typography sx={{ fontSize: '24px', mb: 1 }}>
            {action.icon}
          </Typography>
          <Typography 
            variant="body2" 
            sx={{ 
              fontWeight: 600,
              color: 'rgba(255,255,255,0.9)'
            }}
          >
            {action.title}
          </Typography>
        </Box>
      ))}
    </Box>
  )
}
