// Simple toast utility as a replacement for react-hot-toast
export const toast = {
  success: (message: string) => {
    console.log('✅', message)
    // In a real app, you'd use a toast library or implement a custom toast component
    // For now, we'll just log to console
  },
  error: (message: string) => {
    console.error('❌', message)
  },
  loading: (message: string) => {
    console.log('⏳', message)
  },
  info: (message: string) => {
    console.log('ℹ️', message)
  },
  warning: (message: string) => {
    console.warn('⚠️', message)
  }
}

