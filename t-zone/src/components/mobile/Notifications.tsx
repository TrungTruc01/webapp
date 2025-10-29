import { useMemo, useRef, useState } from 'react'
import { Box, Typography, IconButton, Paper, Stack, Badge, ClickAwayListener } from '@mui/material'
import { motion, AnimatePresence } from 'framer-motion'
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone'
import CheckIcon from '@mui/icons-material/Check'
import VisibilityIcon from '@mui/icons-material/Visibility'
import { useNotifications } from '../../hooks/useFirebase'

type UiNotification = {
  id: string
  type: string
  icon: string
  title: string
  description: string
  time: string
  isRead: boolean
}

export function Notifications() {
  const [isOpen, setIsOpen] = useState(false)
  const { notifications: fbNotifications, loading, markAsRead } = useNotifications(20)
  const dropdownRef = useRef<HTMLDivElement>(null)

  const uiNotifications: UiNotification[] = useMemo(() => {
    const iconForType = (type?: string) => {
      switch ((type || '').toLowerCase()) {
        case 'challenge': return '🏆'
        case 'workout': return '💪'
        case 'running': return '🏃'
        case 'meditation': return '🧘'
        case 'nutrition': return '🥗'
        case 'progress': return '🎯'
        case 'health': return '🔔'
        default: return '🔔'
      }
    }
    const timeAgo = (d?: Date) => {
      if (!d) return ''
      const diff = Math.floor((Date.now() - d.getTime()) / 1000)
      if (diff < 60) return `${diff}s trước`
      const m = Math.floor(diff / 60)
      if (m < 60) return `${m} phút trước`
      const h = Math.floor(m / 60)
      if (h < 24) return `${h} giờ trước`
      const day = Math.floor(h / 24)
      return `${day} ngày trước`
    }
    return (fbNotifications || []).map((n: any) => ({
      id: n.id,
      type: n.type || 'general',
      icon: iconForType(n.type),
      title: n.title || 'Thông báo',
      description: n.message || n.description || '',
      time: timeAgo(n.createdAt),
      isRead: !!n.read || !!n.isRead
    }))
  }, [fbNotifications])

  const unreadCount = uiNotifications.filter(n => !n.isRead).length

  const markAllAsRead = async () => {
    const unread = (fbNotifications || []).filter((n: any) => !n.read && !n.isRead)
    await Promise.all(unread.map((n: any) => markAsRead(n.id)))
  }

  const handleNotificationClick = async (notification: UiNotification) => {
    if (!notification.isRead) {
      await markAsRead(notification.id)
    }
    // Có thể thêm logic mở chi tiết thông báo ở đây
    setIsOpen(false)
  }

  return (
    <ClickAwayListener onClickAway={() => setIsOpen(false)}>
      <Box
        ref={dropdownRef}
        sx={{
          position: 'relative',
          display: 'inline-block'
        }}
      >
        <IconButton 
          color="inherit" 
          onClick={(e) => {
            e.stopPropagation()
            setIsOpen(!isOpen)
          }}
          sx={{
            position: 'relative',
            '&:hover': {
              backgroundColor: 'rgba(255, 255, 255, 0.1)'
            }
          }}
        >
          <Badge 
            badgeContent={unreadCount} 
            color="error"
            sx={{
              '& .MuiBadge-badge': {
                backgroundColor: '#22c55e',
                color: 'white',
                fontSize: '0.75rem',
                fontWeight: 600,
                minWidth: '18px',
                height: '18px'
              }
            }}
          >
            <NotificationsNoneIcon />
          </Badge>
        </IconButton>

        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.95 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              style={{
                position: 'absolute',
                top: '100%',
                right: 0,
                marginTop: '8px',
                zIndex: 1300
              }}
            >
              <Paper
                elevation={8}
                sx={{
                  width: 320,
                  maxHeight: 400,
                  backgroundColor: '#1a1a1a',
                  borderRadius: '16px',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  overflow: 'hidden',
                  position: 'relative',
                  '&::before': {
                    content: '""',
                    position: 'absolute',
                    top: '-8px',
                    right: '20px',
                    width: '16px',
                    height: '16px',
                    backgroundColor: '#1a1a1a',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    borderBottom: 'none',
                    borderRight: 'none',
                    transform: 'rotate(45deg)',
                    zIndex: 1
                  }
                }}
              >
                {/* Header */}
                <Box
                  sx={{
                    p: 2,
                    borderBottom: '1px solid #2d2d2d',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between'
                  }}
                >
                  <Typography 
                    variant="h6" 
                    sx={{ 
                      color: 'white', 
                      fontWeight: 600,
                      fontSize: '1.1rem'
                    }}
                  >
                    Thông báo
                  </Typography>
                  {unreadCount > 0 && (
                    <IconButton
                      size="small"
                      onClick={markAllAsRead}
                      sx={{
                        color: '#888',
                        fontSize: '0.75rem',
                        '&:hover': {
                          color: 'white',
                          backgroundColor: 'rgba(255, 255, 255, 0.1)'
                        }
                      }}
                    >
                      <CheckIcon fontSize="small" />
                    </IconButton>
                  )}
                </Box>

                {/* Notifications List */}
                <Box sx={{ maxHeight: 300, overflowY: 'auto' }}>
                  {loading ? (
                    <Box sx={{ p: 4, textAlign: 'center', color: '#888' }}>
                      <Typography variant="body2">Đang tải...</Typography>
                    </Box>
                  ) : uiNotifications.length === 0 ? (
                    <Box
                      sx={{
                        p: 4,
                        textAlign: 'center',
                        color: '#888'
                      }}
                    >
                      <Typography sx={{ fontSize: '2rem', mb: 1 }}>💤</Typography>
                      <Typography variant="body2">
                        Bạn chưa có thông báo nào
                      </Typography>
                    </Box>
                  ) : (
                    <Stack spacing={0}>
                      {uiNotifications.map((notification, index) => (
                        <Box
                          key={notification.id}
                          onClick={() => handleNotificationClick(notification)}
                          sx={{
                            p: 2,
                            cursor: 'pointer',
                            borderBottom: index < uiNotifications.length - 1 ? '1px solid #2d2d2d' : 'none',
                            backgroundColor: notification.isRead ? 'transparent' : 'rgba(34, 197, 94, 0.1)',
                            transition: 'all 0.2s ease',
                            position: 'relative',
                            '&:hover': {
                              backgroundColor: 'rgba(255, 255, 255, 0.05)'
                            }
                          }}
                        >
                          <Stack direction="row" spacing={2} alignItems="flex-start">
                            {/* Icon */}
                            <Box
                              sx={{
                                width: 40,
                                height: 40,
                                borderRadius: '50%',
                                backgroundColor: 'rgba(255, 255, 255, 0.1)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '1.2rem',
                                flexShrink: 0
                              }}
                            >
                              {notification.icon}
                            </Box>

                            {/* Content */}
                            <Box sx={{ flex: 1, minWidth: 0 }}>
                              <Stack direction="row" alignItems="flex-start" justifyContent="space-between">
                                <Box sx={{ flex: 1, minWidth: 0 }}>
                                  <Typography
                                    variant="subtitle2"
                                    sx={{
                                      color: 'white',
                                      fontWeight: 600,
                                      fontSize: '0.9rem',
                                      mb: 0.5,
                                      lineHeight: 1.3
                                    }}
                                  >
                                    {notification.title}
                                  </Typography>
                                  <Typography
                                    variant="body2"
                                    sx={{
                                      color: '#aaa',
                                      fontSize: '0.8rem',
                                      lineHeight: 1.4,
                                      display: '-webkit-box',
                                      WebkitLineClamp: 2,
                                      WebkitBoxOrient: 'vertical',
                                      overflow: 'hidden'
                                    }}
                                  >
                                    {notification.description}
                                  </Typography>
                                </Box>
                                
                                {/* Time */}
                                <Typography
                                  variant="caption"
                                  sx={{
                                    color: '#666',
                                    fontSize: '0.7rem',
                                    whiteSpace: 'nowrap',
                                    ml: 1
                                  }}
                                >
                                  {notification.time}
                                </Typography>
                              </Stack>
                            </Box>

                            {/* Unread indicator */}
                            {!notification.isRead && (
                              <Box
                                sx={{
                                  width: 8,
                                  height: 8,
                                  borderRadius: '50%',
                                  backgroundColor: '#22c55e',
                                  flexShrink: 0,
                                  mt: 1
                                }}
                              />
                            )}
                          </Stack>
                        </Box>
                      ))}
                    </Stack>
                  )}
                </Box>

                {/* Footer */}
                {uiNotifications.length > 0 && (
                  <Box
                    sx={{
                      p: 2,
                      borderTop: '1px solid #2d2d2d',
                      backgroundColor: 'rgba(0, 0, 0, 0.2)'
                    }}
                  >
                    <Box
                      sx={{
                        width: '100%',
                        py: 1.5,
                        px: 2,
                        backgroundColor: '#22c55e',
                        color: 'white',
                        borderRadius: '12px',
                        textAlign: 'center',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease',
                        '&:hover': {
                          backgroundColor: '#16a34a',
                          transform: 'translateY(-1px)'
                        }
                      }}
                    >
                      <Stack direction="row" alignItems="center" justifyContent="center" spacing={1}>
                        <VisibilityIcon fontSize="small" />
                        <Typography variant="body2" fontWeight={600}>
                          Xem tất cả
                        </Typography>
                      </Stack>
                    </Box>
                  </Box>
                )}
              </Paper>
            </motion.div>
          )}
        </AnimatePresence>
      </Box>
    </ClickAwayListener>
  )
}
