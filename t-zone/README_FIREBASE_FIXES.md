# Khắc phục lỗi Firebase "Missing or insufficient permissions"

## Lỗi thường gặp

```
FirebaseError: Missing or insufficient permissions
```

## Nguyên nhân phổ biến

1. **Firestore rules chưa được deploy** - Rules mới trong file `firestore.rules` chưa được áp dụng
2. **User chưa đăng nhập** - Ứng dụng chưa authenticate user với Firebase
3. **Authentication state không đồng bộ** - User state trong React chưa được cập nhật
4. **Network/Firewall issues** - Kết nối bị chặn hoặc timeout

## Các bước khắc phục

### 1. Deploy Firestore Rules (QUAN TRỌNG)

**Cách 1: Sử dụng Firebase CLI**
```bash
# Đảm bảo đã đăng nhập Firebase CLI
firebase login

# Deploy chỉ Firestore rules
firebase deploy --only firestore:rules

# Hoặc deploy tất cả
firebase deploy
```

**Cách 2: Firebase Console (Web)**
1. Truy cập [Firebase Console](https://console.firebase.google.com)
2. Chọn project `tzone-0273`
3. Vào **Firestore Database** → **Rules**
4. Copy nội dung từ file `firestore.rules` vào editor
5. Nhấn **Publish**

### 2. Kiểm tra Authentication Status

**Kiểm tra trong trình duyệt:**
1. Mở Developer Tools (F12)
2. Vào tab **Console**
3. Kiểm tra biến `firebase.auth().currentUser`

**Trong code (đã được thêm):**
```typescript
// Debug logging đã được thêm vào runningService.ts
console.log('User authenticated:', {
  uid: user.uid,
  email: user.email,
  emailVerified: user.emailVerified
})
```

### 3. Đảm bảo User đã đăng nhập

**Kiểm tra trong ứng dụng:**
1. Vào trang đăng nhập nếu chưa đăng nhập
2. Kiểm tra console để xem user info
3. Nếu không có user, đăng nhập lại

**Debug trong code:**
```typescript
import { auth } from '../lib/firebase'

// Kiểm tra auth state
useEffect(() => {
  const unsubscribe = auth.onAuthStateChanged((user) => {
    console.log('Auth state changed:', user)
  })
  return unsubscribe
}, [])
```

### 4. Kiểm tra Firestore Rules đã được áp dụng

**Cách 1: Firebase Console**
1. Vào Firestore Database → Rules
2. Kiểm tra thời gian "Last modified"
3. Đảm bảo rules mới đã được publish

**Cách 2: Test trực tiếp**
```bash
# Test rules với Firebase CLI
firebase emulators:start --only firestore
```

### 5. Nếu vẫn lỗi, thử các cách sau

**Clear browser cache:**
```bash
# Hard refresh
Ctrl+Shift+R (Windows/Linux) hoặc Cmd+Shift+R (Mac)
```

**Kiểm tra network:**
1. Mở Developer Tools → Network tab
2. Tìm các request đến `firestore.googleapis.com`
3. Kiểm tra status code và response

**Restart development server:**
```bash
npm run dev:clean
```

### 6. Debug chi tiết

**Thêm logging vào ứng dụng:**
```typescript
// Trong runningService.ts - đã được thêm
console.log('Attempting to create running session for user:', user.uid)

// Trong RunActivity.tsx - đã được thêm
console.log('Starting run for user:', user.uid)
```

**Kiểm tra Firebase config:**
```typescript
// Trong lib/firebase.ts
console.log('Firebase config:', {
  projectId: config.projectId,
  apiKey: config.apiKey ? '***' : 'missing'
})
```

## Kiểm tra nhanh

Chạy đoạn code này trong console trình duyệt để kiểm tra:

```javascript
// Kiểm tra authentication
firebase.auth().currentUser

// Kiểm tra Firestore permissions
firebase.firestore().collection('running_sessions').add({
  userId: firebase.auth().currentUser.uid,
  test: true
}).then(() => console.log('Success')).catch(console.error)
```

## Nếu vẫn không khắc phục được

1. **Kiểm tra Firebase project settings**
   - Đảm bảo Authentication enabled
   - Đảm bảo Firestore enabled
   - Kiểm tra billing (có thể ảnh hưởng đến quotas)

2. **Test với Firebase Emulator**
   ```bash
   firebase emulators:start --only firestore
   ```

3. **Kiểm tra với tài khoản khác**
   - Đăng xuất và đăng nhập lại
   - Thử với tài khoản admin

4. **Liên hệ hỗ trợ**
   - Kiểm tra Firebase Console để xem error logs
   - Tạo issue với đầy đủ thông tin debug

## Cấu trúc Rules hiện tại

```javascript
// Running sessions - users can read/write their own running data
match /running_sessions/{sessionId} {
  allow read: if isAuthenticated();
  allow create: if isAuthenticated();
  allow update, delete: if isAuthenticated() &&
                       (request.auth.uid == resource.data.userId || isAdmin());
}
```

**Giải thích:**
- `allow read`: Bất kỳ user nào đã đăng nhập đều có thể đọc
- `allow create`: Bất kỳ user nào đã đăng nhập đều có thể tạo
- `allow update, delete`: Chỉ user sở hữu document hoặc admin mới có thể sửa/xóa
