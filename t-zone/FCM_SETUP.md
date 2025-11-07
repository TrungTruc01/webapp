# Firebase Cloud Messaging (FCM) Setup Guide

## Đã hoàn thành

✅ Firebase Messaging đã được tích hợp vào ứng dụng
✅ Service worker đã được tạo (`public/firebase-messaging-sw.js`)
✅ Messaging service đã được tạo (`src/services/messagingService.ts`)
✅ Hook `useMessaging` đã được tạo để tự động khởi tạo messaging
✅ Tích hợp vào Notifications admin để gửi push notifications
✅ Firestore rules đã được cập nhật và deploy

## Cần làm thêm

### 1. Lấy VAPID Key từ Firebase Console (QUAN TRỌNG)

**Bước 1:** Truy cập Firebase Console
- Link: https://console.firebase.google.com/project/tzone-0273/settings/cloudmessaging
- Hoặc: Firebase Console > Chọn project `tzone-0273` > Settings (⚙️) > Project settings > Cloud Messaging tab

**Bước 2:** Tạo Web Push Certificate
- Scroll xuống phần **"Web Push certificates"**
- Nếu chưa có key pair, click nút **"Generate key pair"**
- Firebase sẽ tạo một key pair mới
- **Copy toàn bộ key** (thường là một chuỗi dài khoảng 87 ký tự, bắt đầu bằng "B" hoặc "A")

**Bước 3:** Lưu key này để sử dụng ở bước tiếp theo

### 2. Cấu hình VAPID Key

Có 2 cách:

**Cách 1: Environment Variable (Khuyến nghị)**
- Tạo file `.env` trong thư mục `t-zone/`
- Thêm dòng:
```
VITE_FCM_VAPID_KEY=your-vapid-key-here
```

**Cách 2: Cập nhật trực tiếp trong code**
- Mở file `src/services/messagingService.ts`
- Tìm dòng `const VAPID_KEY = ...`
- Thay thế giá trị mặc định bằng VAPID key của bạn

### 3. Test Push Notifications

1. **Yêu cầu quyền notification:**
   - Khi user đăng nhập, app sẽ tự động yêu cầu quyền notification
   - User cần cho phép để nhận push notifications

2. **Gửi thông báo từ Admin:**
   - Vào Admin Panel > Notifications
   - Click "Gửi thông báo mới"
   - Điền thông tin và gửi
   - Push notification sẽ được gửi đến tất cả devices đã đăng ký FCM token

3. **Kiểm tra FCM Tokens:**
   - Vào Firebase Console > Firestore Database
   - Collection `fcm_tokens` sẽ chứa các tokens của users
   - Collection `fcm_notification_requests` sẽ chứa các yêu cầu gửi notification

## Lưu ý

⚠️ **Push notifications chỉ hoạt động trên HTTPS hoặc localhost**
- Production: Cần HTTPS
- Development: localhost được hỗ trợ

⚠️ **Service Worker phải được register đúng**
- File `firebase-messaging-sw.js` phải nằm trong `public/` folder
- Service worker sẽ tự động được register khi user cho phép notifications

⚠️ **Cần Cloud Functions hoặc Backend để gửi notifications thực sự**
- Hiện tại, code lưu notification requests vào Firestore
- Cần tạo Cloud Function hoặc backend endpoint để:
  - Listen to `fcm_notification_requests` collection
  - Sử dụng Firebase Admin SDK để gửi notifications thực sự qua FCM

## Cloud Function Example (Tùy chọn)

Nếu muốn gửi notifications tự động, có thể tạo Cloud Function:

```javascript
// functions/index.js
const functions = require('firebase-functions');
const admin = require('firebase-admin');
admin.initializeApp();

exports.sendFCMNotification = functions.firestore
  .document('fcm_notification_requests/{requestId}')
  .onCreate(async (snap, context) => {
    const data = snap.data();
    
    if (data.status === 'pending' && data.tokens && data.tokens.length > 0) {
      const message = {
        notification: data.notification,
        data: data.data,
        tokens: data.tokens,
      };
      
      try {
        const response = await admin.messaging().sendMulticast(message);
        console.log('Successfully sent message:', response);
        
        // Update status
        await snap.ref.update({ status: 'sent', sentAt: admin.firestore.FieldValue.serverTimestamp() });
      } catch (error) {
        console.error('Error sending message:', error);
        await snap.ref.update({ status: 'failed', error: error.message });
      }
    }
  });
```

## Troubleshooting

**Lỗi "Messaging not initialized":**
- Kiểm tra xem browser có hỗ trợ Service Worker không
- Kiểm tra console để xem có lỗi gì không

**Không nhận được notifications:**
- Kiểm tra xem user đã cho phép notifications chưa
- Kiểm tra FCM tokens trong Firestore
- Kiểm tra VAPID key có đúng không

**Service Worker không register:**
- Đảm bảo file `firebase-messaging-sw.js` nằm trong `public/` folder
- Kiểm tra console để xem có lỗi gì không

