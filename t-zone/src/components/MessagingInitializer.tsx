import { useMessaging } from '../hooks/useMessaging'

/**
 * Component to initialize Firebase Cloud Messaging
 * This should be included in the app to enable push notifications
 */
export function MessagingInitializer() {
  useMessaging()
  return null // This component doesn't render anything
}

