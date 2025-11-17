# Deploy Firestore Security Rules

## Vấn đề
Lỗi "Missing or insufficient permissions" khi truy cập subcollection `devices` trong `users/{userId}/devices`.

## Giải pháp
Đã thêm rules cho subcollection `devices` trong file `firestore.rules`. Bây giờ cần deploy lên Firebase.

## Cách Deploy

### Cách 1: Sử dụng Firebase CLI (Khuyến nghị)

1. **Cài đặt Firebase CLI** (nếu chưa có):
   ```bash
   npm install -g firebase-tools
   ```

2. **Đăng nhập Firebase**:
   ```bash
   firebase login
   ```

3. **Deploy rules**:
   ```bash
   cd t-zone
   firebase deploy --only firestore:rules
   ```

### Cách 2: Deploy qua Firebase Console

1. Truy cập [Firebase Console](https://console.firebase.google.com)
2. Chọn project `tzone-0273`
3. Vào **Firestore Database** > **Rules**
4. Copy nội dung từ file `t-zone/firestore.rules`
5. Paste vào editor
6. Click **Publish**

## Rules đã thêm

```javascript
// Devices subcollection - users can read/write their own devices
match /devices/{deviceId} {
  allow read, write: if isAuthenticated() && isSelf(username);
}
```

Rules này cho phép:
- ✅ User đã đăng nhập có thể đọc/ghi thiết bị của chính họ
- ✅ Chỉ có thể truy cập thiết bị của chính mình (không thể truy cập thiết bị của user khác)

## Sau khi deploy

Sau khi deploy thành công, các tính năng sau sẽ hoạt động:
- ✅ Lưu thiết bị hiện tại khi vào Settings
- ✅ Hiển thị danh sách thiết bị đã đăng nhập
- ✅ Xóa thiết bị khác (không thể xóa thiết bị hiện tại)

## Kiểm tra

Sau khi deploy, refresh trang và kiểm tra:
1. Vào Settings > Security
2. Phần "Thiết bị đăng nhập" sẽ hiển thị thiết bị thật
3. Không còn lỗi "Missing or insufficient permissions"

---

**Lưu ý**: Nếu vẫn gặp lỗi sau khi deploy, đợi vài phút để rules được propagate trên toàn hệ thống Firebase.

