/**
 * Cloud Function để gửi push notifications theo lịch
 * Chạy mỗi phút để kiểm tra notifications cần gửi
 */

import * as admin from 'firebase-admin'
import { onSchedule } from 'firebase-functions/v2/scheduler'
import { onDocumentCreated } from 'firebase-functions/v2/firestore'
import { logger } from 'firebase-functions/v2'

type DocumentSnapshot = admin.firestore.QueryDocumentSnapshot

// Chạy mỗi phút để gửi notifications đã lên lịch
export const sendScheduledNotifications = onSchedule(
  {
    schedule: 'every 1 minutes',
    timeZone: 'Asia/Ho_Chi_Minh',
    timeoutSeconds: 540,
    memory: '256MiB',
  },
  async (event) => {
    const db = admin.firestore()
    const messaging = admin.messaging()
    const now = admin.firestore.Timestamp.now()

    try {
      // Lấy notifications chưa gửi và đã đến giờ
      const snapshot = await db.collection('notifications')
        .where('sentAt', '==', null)
        .where('scheduledFor', '<=', now)
        .limit(100)
        .get()

      logger.info(`Found ${snapshot.size} notifications to send`)

      const promises = snapshot.docs.map(async (doc: DocumentSnapshot) => {
        const notification = doc.data()
        
        try {
          // Lấy FCM tokens của user
          const tokensSnapshot = await db.collection('fcm_tokens')
            .where('userId', '==', notification.userId)
            .where('active', '==', true)
            .get()

          const tokens = tokensSnapshot.docs.map((d: DocumentSnapshot) => d.data().token as string)

          if (tokens.length === 0) {
            logger.warn(`No active tokens for user ${notification.userId}`)
            // Đánh dấu đã gửi để không retry
            await doc.ref.update({
              sentAt: admin.firestore.FieldValue.serverTimestamp(),
              error: 'No active tokens'
            })
            return
          }

          // Gửi notification
          const response = await messaging.sendEachForMulticast({
            tokens,
            notification: {
              title: notification.title,
              body: notification.body,
            },
            data: notification.data || {},
            android: {
              priority: 'high',
              notification: {
                sound: 'default',
                channelId: 'default',
              },
            },
            apns: {
              payload: {
                aps: {
                  sound: 'default',
                  badge: 1,
                },
              },
            },
            webpush: {
              notification: {
                icon: '/logo192.png',
                badge: '/logo192.png',
                vibrate: [200, 100, 200],
              },
            },
          })

          logger.info(`Sent notification ${doc.id} to ${tokens.length} devices`)
          logger.info(`Success: ${response.successCount}, Failed: ${response.failureCount}`)

          // Đánh dấu đã gửi
          await doc.ref.update({
            sentAt: admin.firestore.FieldValue.serverTimestamp(),
            successCount: response.successCount,
            failureCount: response.failureCount,
          })

          // Xóa tokens không hợp lệ
          if (response.failureCount > 0) {
            const failedTokens = response.responses
              .map((resp, idx) => (!resp.success ? tokens[idx] : null))
              .filter((token): token is string => token !== null)

            logger.warn(`Deactivating ${failedTokens.length} failed tokens`)
            
            const deactivatePromises = failedTokens.map(async (token) => {
              const tokenDocs = await db.collection('fcm_tokens')
                .where('token', '==', token)
                .get()
              
              return Promise.all(tokenDocs.docs.map((d: DocumentSnapshot) => 
                d.ref.update({ active: false })
              ))
            })

            await Promise.all(deactivatePromises)
          }
        } catch (error) {
          logger.error(`Error sending notification ${doc.id}:`, error)
          await doc.ref.update({
            sentAt: admin.firestore.FieldValue.serverTimestamp(),
            error: String(error)
          })
        }
      })

      await Promise.all(promises)
      
      logger.info('Finished processing notifications')
    } catch (error) {
      logger.error('Error in sendScheduledNotifications:', error)
    }
  }
)

/**
 * Gửi notification ngay lập tức khi có document mới trong notifications
 * (Optional - for instant notifications)
 */
export const sendInstantNotification = onDocumentCreated(
  {
    document: 'notifications/{notificationId}',
    timeoutSeconds: 60,
    memory: '256MiB',
  },
  async (event) => {
    const snapshot = event.data
    if (!snapshot) {
      logger.warn('No data in snapshot')
      return
    }

    const notification = snapshot.data()
    
    // Chỉ gửi nếu không có scheduledFor hoặc scheduledFor <= now
    const now = Date.now()
    const scheduledFor = notification.scheduledFor?.toMillis?.() || 0
    
    if (scheduledFor > now) {
      logger.info('Notification scheduled for later, skipping instant send')
      return
    }

    const db = admin.firestore()
    const messaging = admin.messaging()

    try {
      // Lấy FCM tokens
      const tokensSnapshot = await db.collection('fcm_tokens')
        .where('userId', '==', notification.userId)
        .where('active', '==', true)
        .get()

      const tokens = tokensSnapshot.docs.map((d: DocumentSnapshot) => d.data().token as string)

      if (tokens.length === 0) {
        logger.warn('No active tokens for instant notification')
        return
      }

      // Gửi notification
      await messaging.sendEachForMulticast({
        tokens,
        notification: {
          title: notification.title,
          body: notification.body,
        },
        data: notification.data || {},
        android: {
          priority: 'high',
          notification: {
            sound: 'default',
            channelId: 'default',
          },
        },
        apns: {
          payload: {
            aps: {
              sound: 'default',
              badge: 1,
            },
          },
        },
        webpush: {
          notification: {
            icon: '/logo192.png',
            badge: '/logo192.png',
          },
        },
      })

      // Đánh dấu đã gửi
      await snapshot.ref.update({
        sentAt: admin.firestore.FieldValue.serverTimestamp()
      })

      logger.info('Instant notification sent successfully')
    } catch (error) {
      logger.error('Error sending instant notification:', error)
    }
  }
)
