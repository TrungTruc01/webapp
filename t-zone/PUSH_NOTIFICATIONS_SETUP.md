# Hướng dẫn Setup Push Notifications (FCM) cho Android & iOS

## 📱 **Tổng quan**

App sử dụng **Firebase Cloud Messaging (FCM)** để gửi push notifications cho Android và iOS. Nhắc nhở được lưu vào collection `notifications` trong Firestore thay vì document `users`.

## 🏗️ **Kiến trúc**

```
User Device
    ↓
FCM Token Registration
    ↓
Firestore (notifications collection)
    ↓
Cloud Functions / Backend
    ↓
FCM Server
    ↓
Push Notification → Device
```

## 🔧 **Cấu hình Firebase**

### 1. Tạo VAPID Key (cho Web Push)

```bash
cd t-zone
firebase login
firebase use tzone-0273
npx firebase-tools apps:sdkconfig web
```

Copy VAPID Key vào `.env`:

```env
VITE_FIREBASE_VAPID_KEY=your-vapid-key-here
```

### 2. Đăng ký Service Worker

File `public/firebase-messaging-sw.js` đã được tạo sẵn. Service worker sẽ tự động đăng ký khi app load.

## 📊 **Firestore Collections**

### **`user_reminders/{userId}`**
Lưu cài đặt nhắc nhở của user.

```typescript
{
  workout: {
    enabled: boolean,
    time: string, // "18:30"
    frequency: 'daily' | 'weekdays' | 'custom'
  },
  water: {
    enabled: boolean,
    interval: number // hours
  },
  meditation: {
    enabled: boolean,
    time: string
  },
  updatedAt: number
}
```

### **`notifications/{notificationId}`**
Lưu tất cả thông báo được lên lịch.

```typescript
{
  userId: string,
  type: 'workout' | 'water' | 'meditation' | 'achievement' | 'challenge' | 'system',
  title: string,
  body: string,
  priority: 'low' | 'normal' | 'high',
  read: boolean,
  scheduledFor: Timestamp, // Thời gian gửi
  sentAt?: Timestamp, // Đã gửi
  data?: Record<string, any>,
  createdAt: Timestamp,
  updatedAt: Timestamp
}
```

### **`fcm_tokens/{tokenId}`**
Lưu FCM tokens của các devices.

```typescript
{
  userId: string,
  token: string,
  platform: 'web' | 'ios' | 'android',
  deviceInfo: {
    userAgent: string,
    language: string
  },
  createdAt: Timestamp,
  lastUsed: Timestamp,
  active: boolean
}
```

## 🚀 **Sử dụng trong Code**

### **Đăng ký FCM Token**

```typescript
import { getFCMToken, saveFCMToken } from './services/notificationService'

// Trong useEffect hoặc khi user login
const token = await getFCMToken()
if (token) {
  await saveFCMToken(userId, token)
}
```

### **Tạo Notification**

```typescript
import { createNotification, scheduleNotification } from './services/notificationService'

// Tạo ngay
await createNotification({
  userId: 'user123',
  type: 'achievement',
  title: '🏆 Chúc mừng!',
  body: 'Bạn đã hoàn thành thử thách!',
  priority: 'high',
  read: false
})

// Lên lịch
const scheduledDate = new Date()
scheduledDate.setHours(18, 30, 0, 0) // 6:30 PM
await scheduleNotification(
  'user123',
  'workout',
  '⏰ Nhắc nhở tập luyện',
  'Đã đến giờ tập luyện rồi!',
  scheduledDate
)
```

### **Lấy Notifications**

```typescript
import { getUserNotifications, markNotificationAsRead } from './services/notificationService'

// Lấy all notifications
const notifications = await getUserNotifications(userId, 50)

// Lấy chỉ unread
const unread = await getUserNotifications(userId, 50, true)

// Đánh dấu đã đọc
await markNotificationAsRead(notificationId)
```

## ☁️ **Cloud Functions (Backend)**

Cần tạo Cloud Function để gửi notifications theo lịch:

```typescript
// functions/src/index.ts
import * as functions from 'firebase-functions'
import * as admin from 'firebase-admin'

admin.initializeApp()

// Chạy mỗi phút để kiểm tra notifications cần gửi
export const sendScheduledNotifications = functions.pubsub
  .schedule('every 1 minutes')
  .onRun(async (context) => {
    const db = admin.firestore()
    const messaging = admin.messaging()
    const now = admin.firestore.Timestamp.now()

    // Lấy notifications chưa gửi và đã đến giờ
    const snapshot = await db.collection('notifications')
      .where('sentAt', '==', null)
      .where('scheduledFor', '<=', now)
      .limit(100)
      .get()

    const promises = snapshot.docs.map(async (doc) => {
      const notification = doc.data()
      
      // Lấy FCM tokens của user
      const tokensSnapshot = await db.collection('fcm_tokens')
        .where('userId', '==', notification.userId)
        .where('active', '==', true)
        .get()

      const tokens = tokensSnapshot.docs.map(d => d.data().token)

      if (tokens.length > 0) {
        // Gửi notification
        await messaging.sendMulticast({
          tokens,
          notification: {
            title: notification.title,
            body: notification.body,
          },
          data: notification.data || {},
          android: {
            priority: 'high',
          },
          apns: {
            payload: {
              aps: {
                sound: 'default',
              },
            },
          },
        })

        // Đánh dấu đã gửi
        await doc.ref.update({
          sentAt: admin.firestore.FieldValue.serverTimestamp()
        })
      }
    })

    await Promise.all(promises)
  })
```

## 📱 **Android Setup**

### 1. Download `google-services.json`

```bash
firebase console → Project Settings → Add Android App
```

Đặt file vào `android/app/google-services.json`

### 2. Cập nhật `AndroidManifest.xml`

```xml
<manifest>
  <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
  
  <application>
    <service
      android:name=".MyFirebaseMessagingService"
      android:exported="false">
      <intent-filter>
        <action android:name="com.google.firebase.MESSAGING_EVENT" />
      </intent-filter>
    </service>
  </application>
</manifest>
```

## 🍎 **iOS Setup**

### 1. Enable Push Notifications trong Xcode

- Open project in Xcode
- Select target → Signing & Capabilities
- Click `+ Capability` → Push Notifications
- Add APNs Auth Key trong Firebase Console

### 2. Update `Info.plist`

```xml
<key>UIBackgroundModes</key>
<array>
  <string>remote-notification</string>
</array>
```

## 🧪 **Testing**

### Test trên Web:

```bash
cd t-zone
npm run dev
```

1. Mở browser (Chrome/Edge)
2. Login vào app
3. Cho phép notifications khi được hỏi
4. Vào Settings → Nhắc nhở
5. Bật nhắc nhở tập luyện
6. Check Firestore để thấy notification được tạo

### Test trên Mobile:

1. Build app cho Android/iOS
2. Install trên device thật (không phải emulator)
3. Login và enable notifications
4. Lên lịch notification
5. Lock device và đợi

## 🔍 **Debug**

### Check FCM Token:

```javascript
const token = await getFCMToken()
console.log('FCM Token:', token)
```

### Check trong Firestore:

- Collection `fcm_tokens` - Xem tokens đã lưu
- Collection `notifications` - Xem notifications đã lên lịch
- Collection `user_reminders` - Xem reminder settings

### Firebase Console:

```
Firebase Console → Cloud Messaging → Send test message
```

## 📚 **References**

- [Firebase Cloud Messaging Docs](https://firebase.google.com/docs/cloud-messaging)
- [Web Push Notifications](https://firebase.google.com/docs/cloud-messaging/js/client)
- [Service Workers](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API)

