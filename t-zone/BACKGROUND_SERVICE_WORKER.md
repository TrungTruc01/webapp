# Background Service Worker - Chạy App Ngầm

## 📱 **Tổng quan**

Service Worker cho phép app chạy **ngầm** ngay cả khi:
- ✅ Tab đóng
- ✅ Browser đóng (một số trường hợp)
- ✅ Device ngủ
- ✅ Offline

## 🎯 **Tính năng**

### **1. Background Reminders**
- ✅ Check reminders **mỗi phút** ngay cả khi tab đóng
- ✅ Gửi notifications khi đến giờ
- ✅ Hoạt động độc lập với main app

### **2. Background Sync**
- ✅ Đồng bộ dữ liệu khi có mạng
- ✅ Sync reminders settings
- ✅ Sync user activities

### **3. Push Notifications (FCM)**
- ✅ Nhận notifications từ Firebase
- ✅ Hiển thị khi app không mở
- ✅ Click notification → Mở app

### **4. Offline Support**
- ✅ Cache static assets
- ✅ Cache HTML pages
- ✅ Offline-first strategy

## 🚀 **Cách hoạt động**

### **Service Worker Lifecycle:**

```
1. App Load → Register Service Worker
2. Service Worker Install → Cache assets
3. Service Worker Activate → Take control
4. Background Tasks Start:
   - Reminder checker (mỗi phút)
   - Background sync
   - FCM listener
```

### **Reminder Flow:**

```
Main App (Tab mở)
  ↓
Lưu reminder settings vào Firestore
  ↓
Gửi userId đến Service Worker
  ↓
Service Worker (Background)
  ↓
Check reminders mỗi phút
  ↓
Khi đến giờ → Show notification
```

## 📋 **Files**

### **1. `public/service-worker.js`**
Service Worker chính:
- Background reminder checking
- FCM message handling
- Background sync
- Caching strategy

### **2. `src/utils/serviceWorker.ts`**
Helper functions:
- `registerServiceWorker()` - Đăng ký SW
- `sendUserIdToSW()` - Gửi userId
- `startReminderCheckerInSW()` - Bắt đầu checker
- `registerBackgroundSync()` - Đăng ký sync

### **3. `src/components/ServiceWorkerInit.tsx`**
Component khởi tạo:
- Tự động register khi app load
- Gửi userId khi user login
- Listen messages từ SW

## 🧪 **Testing**

### **1. Kiểm tra Service Worker đã đăng ký:**

```javascript
// Trong Browser Console (F12)
navigator.serviceWorker.getRegistrations().then(regs => {
  console.log('Service Workers:', regs)
})
```

### **2. Kiểm tra Background Reminders:**

1. Mở app và bật reminder
2. Đóng tab
3. Đợi đến giờ reminder
4. Sẽ thấy notification xuất hiện!

### **3. Test Background Sync:**

```javascript
// Trong Console
navigator.serviceWorker.ready.then(reg => {
  reg.sync.register('sync-reminders')
})
```

## ⚠️ **Giới hạn**

### **Browser Support:**

| Feature | Chrome | Firefox | Safari | Edge |
|---------|--------|---------|--------|------|
| Service Worker | ✅ | ✅ | ✅ | ✅ |
| Background Sync | ✅ | ✅ | ❌ | ✅ |
| Periodic Sync | ✅ | ❌ | ❌ | ✅ |
| FCM | ✅ | ✅ | ⚠️ | ✅ |

### **iOS Safari:**

- ✅ Service Worker hoạt động (từ iOS 11.3+)
- ✅ Notifications hoạt động (sau khi user cho phép)
- ⚠️ **Hạn chế quan trọng:**
  - Service Worker có thể bị **suspend** khi tab không active lâu
  - `setInterval` có thể bị dừng khi browser ở background
  - Background Sync **không hỗ trợ**
  - Periodic Background Sync **không hỗ trợ**
- ✅ **Giải pháp đã áp dụng:**
  - Lưu reminder data vào Service Worker memory
  - Check interval dài hơn (2 phút thay vì 1 phút)
  - Fallback: Main app vẫn check reminders khi tab mở
  - Gửi reminder data mỗi khi user login hoặc save settings
- ⚠️ FCM có thể cần cấu hình thêm

### **Android Chrome:**

- ✅ Tất cả tính năng hoạt động tốt
- ✅ Background tasks chạy ngay cả khi app đóng
- ✅ Notifications hiển thị trong notification tray
- ✅ Service Worker chạy ổn định trong background
- ✅ Background Sync hoạt động đầy đủ

## 🔧 **Troubleshooting**

### **Service Worker không đăng ký:**

1. Check console errors
2. Đảm bảo HTTPS hoặc localhost
3. Clear cache và reload

### **Reminders không chạy:**

1. Check Service Worker đã active:
```javascript
navigator.serviceWorker.controller
```

2. Check userId đã gửi:
```javascript
// Trong Service Worker console
self.userId
```

3. Check reminders trong Firestore:
```
user_reminders/{userId}
```

### **Notifications không hiện:**

1. Check permission:
```javascript
Notification.permission
```

2. Request permission:
```javascript
Notification.requestPermission()
```

3. Check FCM token:
```javascript
// Trong app
localStorage.getItem('fcm_token')
```

## 📚 **References**

- [Service Worker API](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API)
- [Background Sync API](https://developer.mozilla.org/en-US/docs/Web/API/Background_Sync_API)
- [Periodic Background Sync](https://web.dev/periodic-background-sync/)
- [Firebase Cloud Messaging](https://firebase.google.com/docs/cloud-messaging)

## 🎉 **Kết quả**

Sau khi setup, app sẽ:
- ✅ Chạy reminders ngay cả khi tab đóng
- ✅ Gửi notifications background
- ✅ Sync data tự động
- ✅ Hoạt động offline
- ✅ Trải nghiệm như native app!

## 📱 **iOS vs Android**

### **Android (Chrome):**
- ✅ **Hoàn hảo**: Service Worker chạy ổn định, reminders hoạt động đầy đủ
- ✅ Background tasks không bị gián đoạn
- ✅ Notifications đáng tin cậy

### **iOS (Safari):**
- ⚠️ **Có hạn chế**: Service Worker có thể bị suspend
- ✅ **Vẫn hoạt động**: Reminders vẫn chạy khi tab mở hoặc gần đây
- ⚠️ **Khuyến nghị**: 
  - Giữ tab mở hoặc thêm vào Home Screen (PWA)
  - Notifications vẫn hoạt động tốt
  - Main app vẫn check reminders khi tab active (fallback)

