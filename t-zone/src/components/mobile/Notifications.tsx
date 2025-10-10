import { useState, useRef } from 'react'
import { Box, Typography, IconButton, Paper, Stack, Badge, ClickAwayListener } from '@mui/material'
import { motion, AnimatePresence } from 'framer-motion'
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone'
import CheckIcon from '@mui/icons-material/Check'
import VisibilityIcon from '@mui/icons-material/Visibility'

// Mock data cho thông báo
const MOCK_NOTIFICATIONS = [
  {
    id: '1',
    type: 'challenge',
    icon: '🏃‍♂️',
    title: 'Hoàn thành thử thách',
    description: 'Chúc mừng! Bạn đã hoàn thành thử thách "Chạy 5km mỗi ngày"',
    time: '2 giờ trước',
    isRead: false
  },
  {
    id: '2',
    type: 'workout',
    icon: '💪',
    title: 'Bài tập mới',
    description: 'Có 3 bài tập mới được thêm vào chương trình của bạn',
    time: '4 giờ trước',
    isRead: false
  },
  {
    id: '3',
    type: 'progress',
    icon: '🎯',
    title: 'Mục tiêu calo',
    description: 'Bạn đã đạt 80% mục tiêu calo hôm nay. Tiếp tục phấn đấu!',
    time: '6 giờ trước',
    isRead: true
  },
  {
    id: '4',
    type: 'health',
    icon: '🔔',
    title: 'Mẹo sức khỏe',
    description: 'Uống đủ nước giúp tăng cường hiệu suất tập luyện',
    time: '1 ngày trước',
    isRead: true
  }
]

interface NotificationItem {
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
  const [notifications, setNotifications] = useState<NotificationItem[]>(MOCK_NOTIFICATIONS)
  const dropdownRef = useRef<HTMLDivElement>(null)

  const unreadCount = notifications.filter(n => !n.isRead).length

  const markAsRead = (id: string) => {
    setNotifications(prev => 
      prev.map(notification => 
        notification.id === id 
          ? { ...notification, isRead: true }
          : notification
      )
    )
  }

  const markAllAsRead = () => {
    setNotifications(prev => 
      prev.map(notification => ({ ...notification, isRead: true }))
    )
  }

  const handleNotificationClick = (notification: NotificationItem) => {
    if (!notification.isRead) {
      markAsRead(notification.id)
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
                  {notifications.length === 0 ? (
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
                      {notifications.map((notification, index) => (
                        <Box
                          key={notification.id}
                          onClick={() => handleNotificationClick(notification)}
                          sx={{
                            p: 2,
                            cursor: 'pointer',
                            borderBottom: index < notifications.length - 1 ? '1px solid #2d2d2d' : 'none',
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
                {notifications.length > 0 && (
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
