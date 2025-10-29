/**
 * Mobile Firebase Integration - Component tổng hợp để tích hợp Firebase vào tất cả mobile components
 * Cung cấp context và utilities cho tất cả component mobile
 */

import React, { createContext, useContext, useEffect, useState } from 'react'
import { Box, Alert, Snackbar, CircularProgress, Typography } from '@mui/material'
import { useAuth, useUserProfile, useActivityLogs, useNotifications, useUserStats } from '../hooks/useFirebase'

// Context để chia sẻ trạng thái Firebase cho tất cả mobile components
interface MobileFirebaseContextType {
  // Authentication
  isAuthenticated: boolean
  user: any
  loading: boolean
  
  // User data
  profile: any
  profileLoading: boolean
  
  // Activity data
  activityLogs: any[]
  logsLoading: boolean
  addActivityLog: (log: any) => Promise<void>
  
  // Notifications
  notifications: any[]
  unreadCount: number
  markNotificationAsRead: (id: string) => Promise<void>
  
  // Statistics
  userStats: any
  
  // Error handling
  error: string | null
  showError: (message: string) => void
  clearError: () => void
}

const MobileFirebaseContext = createContext<MobileFirebaseContextType | null>(null)

export function MobileFirebaseProvider({ children }: { children: React.ReactNode }) {
  // Firebase hooks
  const { user, isAuthenticated, loading: authLoading } = useAuth()
  const { profile, loading: profileLoading, error: profileError } = useUserProfile()
  const { logs: activityLogs, loading: logsLoading, addActivityLog } = useActivityLogs()
  const { notifications, markAsRead } = useNotifications()
  const userStats = useUserStats()
  
  // Error handling
  const [error, setError] = useState<string | null>(null)
  const [showErrorSnackbar, setShowErrorSnackbar] = useState(false)

  const loading = authLoading || profileLoading || logsLoading

  // Handle profile errors
  useEffect(() => {
    if (profileError) {
      showError(profileError)
    }
  }, [profileError])

  const showError = (message: string) => {
    setError(message)
    setShowErrorSnackbar(true)
  }

  const clearError = () => {
    setError(null)
    setShowErrorSnackbar(false)
  }

  const handleAddActivityLog = async (log: any) => {
    try {
      await addActivityLog(log)
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Failed to add activity log')
    }
  }

  const handleMarkNotificationAsRead = async (id: string) => {
    try {
      await markAsRead(id)
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Failed to mark notification as read')
    }
  }

  const contextValue: MobileFirebaseContextType = {
    // Authentication
    isAuthenticated,
    user,
    loading,
    
    // User data
    profile,
    profileLoading,
    
    // Activity data
    activityLogs,
    logsLoading,
    addActivityLog: handleAddActivityLog,
    
    // Notifications
    notifications,
    unreadCount: notifications.filter(n => !n.isRead).length,
    markNotificationAsRead: handleMarkNotificationAsRead,
    
    // Statistics
    userStats,
    
    // Error handling
    error,
    showError,
    clearError
  }

  return (
    <MobileFirebaseContext.Provider value={contextValue}>
      {children}
      
      {/* Error Snackbar */}
      <Snackbar
        open={showErrorSnackbar}
        autoHideDuration={6000}
        onClose={clearError}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        <Alert 
          onClose={clearError} 
          severity="error" 
          sx={{ width: '100%' }}
        >
          {error}
        </Alert>
      </Snackbar>
    </MobileFirebaseContext.Provider>
  )
}

export function useMobileFirebase() {
  const context = useContext(MobileFirebaseContext)
  if (!context) {
    throw new Error('useMobileFirebase must be used within a MobileFirebaseProvider')
  }
  return context
}

// Loading component cho mobile
export function MobileFirebaseLoading({ message = 'Đang tải...' }: { message?: string }) {
  return (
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
          fontWeight: 500,
          textAlign: 'center'
        }}
      >
        {message}
      </Typography>
    </Box>
  )
}

// Authentication guard cho mobile components
export function MobileAuthGuard({ 
  children, 
  fallback 
}: { 
  children: React.ReactNode
  fallback?: React.ReactNode 
}) {
  const { isAuthenticated, loading } = useMobileFirebase()

  if (loading) {
    return <MobileFirebaseLoading message="Đang kiểm tra đăng nhập..." />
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

// User info component cho mobile
export function MobileUserInfo({ 
  showAvatar = true, 
  showName = true,
  size = 'medium' 
}: { 
  showAvatar?: boolean
  showName?: boolean
  size?: 'small' | 'medium' | 'large'
}) {
  const { user, profile, loading } = useMobileFirebase()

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

// Activity stats component cho mobile
export function MobileActivityStats() {
  const { userStats, activityLogs } = useMobileFirebase()
  
  const stats = {
    totalActivities: userStats.totalActivities || activityLogs.length,
    totalDuration: userStats.totalDuration || 0,
    totalCalories: userStats.totalCalories || 0,
    streak: 7 // Mock streak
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

// Quick actions component cho mobile
export function MobileQuickActions() {
  const { addActivityLog, isAuthenticated } = useMobileFirebase()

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

// Helper function để lấy màu cho category
export function getCategoryColor(category: string): string {
  const colors: Record<string, string> = {
    running: '#10b981',
    meditation: '#8b5cf6',
    workout: '#f59e0b',
    nutrition: '#ef4444',
    yoga: '#06b6d4',
    other: '#6b7280'
  }
  return colors[category] || colors.other
}

// Helper function để format thời gian
export function formatDuration(minutes: number): string {
  if (minutes < 60) {
    return `${minutes} phút`
  }
  const hours = Math.floor(minutes / 60)
  const remainingMinutes = minutes % 60
  return `${hours}h ${remainingMinutes}m`
}

// Helper function để format calories
export function formatCalories(calories: number): string {
  if (calories >= 1000) {
    return `${(calories / 1000).toFixed(1)}k cal`
  }
  return `${calories} cal`
}

// Helper function để format distance
export function formatDistance(km: number): string {
  if (km < 1) {
    return `${Math.round(km * 1000)}m`
  }
  return `${km.toFixed(1)}km`
}
