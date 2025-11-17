# 🚀 Hướng Dẫn Nhanh - Test Tính Năng Bảo Mật

## ✅ Đã Hoàn Thành

Các tính năng bảo mật đã được kết nối với thiết bị thật:

### 1. 🔐 Xác Thực Sinh Trắc Học (Face ID/Touch ID)
- ✅ Service: `biometricService.ts`
- ✅ Hook: `useBiometric.ts`
- ✅ UI: Đã tích hợp vào Settings
- ✅ Hoạt động: Kết nối với Face ID, Touch ID, Windows Hello, Fingerprint

### 2. 📱 Xác Thực 2 Bước (SMS OTP)
- ✅ Service: `twoFactorService.ts`
- ✅ Hook: `useTwoFactor.ts`
- ✅ UI: Đã tích hợp vào Settings
- ✅ Hoạt động: Gửi mã OTP qua Firebase Phone Authentication

### 3. ✉️ Xác Thực 2 Bước (Email OTP)
- ✅ Service: `twoFactorService.ts`
- ✅ Hook: `useTwoFactor.ts`
- ✅ UI: Đã tích hợp vào Settings
- ✅ Hoạt động: Tạo mã OTP 6 số lưu trên Firestore

---

## 🎯 Test Ngay Trên Thiết Bị Thật

### Cách 1: Test trên Settings (Chính thức)

1. **Chạy ứng dụng:**
   ```bash
   cd t-zone
   npm run dev
   ```

2. **Mở trên thiết bị thật:**
   - iOS/macOS: Mở Safari
   - Android: Mở Chrome
   - Windows: Mở Chrome/Edge
   - URL: `https://your-domain.com` hoặc `https://localhost:5173` (cần HTTPS)

3. **Đăng nhập vào ứng dụng**

4. **Vào Settings:**
   - Tap vào **Cài đặt** (Settings)
   - Chọn **Bảo mật đăng nhập**

5. **Test Face ID/Touch ID:**
   - Bật công tắc **Face ID**
   - Thiết bị sẽ hiển thị prompt xác thực sinh trắc học
   - Xác thực bằng khuôn mặt/vân tay
   - ✅ Hoàn tất!

6. **Test SMS OTP:**
   - Bật công tắc **Xác thực 2 bước**
   - Chọn **SMS**
   - Click **Lưu thay đổi**
   - Kiểm tra điện thoại để nhận mã OTP
   - ✅ Hoàn tất!

7. **Test Email OTP:**
   - Bật công tắc **Xác thực 2 bước**
   - Chọn **Email**
   - Click **Lưu thay đổi**
   - Kiểm tra console/thông báo để nhận mã OTP (trong development)
   - ✅ Hoàn tất!

---

### Cách 2: Test trên Demo Page

1. **Import component Demo vào App:**
   
   Mở file `t-zone/src/App.tsx` và thêm route:
   
   ```tsx
   import { SecurityDemo } from './components/demo/SecurityDemo'
   
   // Thêm route vào router:
   <Route path="/security-demo" element={<SecurityDemo />} />
   ```

2. **Truy cập Demo Page:**
   
   URL: `http://localhost:5173/security-demo`

3. **Test từng tính năng:**
   - Face ID/Touch ID: Click "Đăng Ký" → Xác thực
   - SMS OTP: Nhập số điện thoại → Gửi → Nhập mã → Xác thực
   - Email OTP: Nhập email → Tạo mã → Nhập mã → Xác thực

---

## 📱 Test Trên Các Thiết Bị

### iPhone/iPad (Safari):
```bash
# 1. Chạy dev server
npm run dev -- --host

# 2. Lấy địa chỉ IP máy tính
# Windows: ipconfig
# Mac/Linux: ifconfig

# 3. Mở Safari trên iPhone
# Truy cập: https://192.168.x.x:5173
# (Cần accept SSL warning nếu có)

# 4. Test Face ID/Touch ID
```

### Android (Chrome):
```bash
# 1. Chạy dev server
npm run dev -- --host

# 2. Lấy địa chỉ IP máy tính

# 3. Mở Chrome trên Android
# Truy cập: https://192.168.x.x:5173

# 4. Test Fingerprint
```

### Windows (Chrome/Edge):
```bash
# 1. Chạy dev server
npm run dev

# 2. Mở Chrome/Edge
# Truy cập: https://localhost:5173

# 3. Test Windows Hello
```

---

## 🔍 Kiểm Tra Log

### Face ID/Touch ID:

Mở Console và kiểm tra:
```javascript
// Thành công:
[Biometric] Registration successful
[Biometric] Authentication successful

// Lỗi:
[Biometric] Error: ...
```

### SMS OTP:

Mở Console và kiểm tra:
```javascript
// Thành công:
[2FA] SMS sent successfully

// Lỗi:
[2FA] Send SMS OTP error: ...
```

### Email OTP:

Mở Console và kiểm tra:
```javascript
// Thành công:
[2FA] Email OTP generated: 123456 for email@example.com

// Lỗi:
[2FA] Generate Email OTP error: ...
```

---

## ⚠️ Yêu Cầu

### HTTPS (Bắt buộc cho WebAuthn):
- ✅ localhost: Tự động dùng HTTPS
- ✅ Production: Cần SSL certificate
- ✅ Development (remote): Dùng ngrok hoặc localtunnel

### Firebase Configuration:
- ✅ Phone Authentication đã bật
- ✅ Domain đã thêm vào Authorized domains
- ✅ reCAPTCHA đã cấu hình

---

## 🐛 Troubleshooting

### Face ID không hoạt động:

**Lỗi: "Trình duyệt không hỗ trợ"**
- ✅ Kiểm tra browser: Safari (iOS), Chrome (Android/Windows)
- ✅ Kiểm tra HTTPS: Chỉ hoạt động trên HTTPS hoặc localhost

**Lỗi: "Thiết bị không có Face ID"**
- ✅ Kiểm tra thiết bị có cảm biến sinh trắc học không
- ✅ Kiểm tra Face ID/Touch ID đã bật trong Settings thiết bị

**Lỗi: "NotAllowedError"**
- ✅ User từ chối xác thực → Thử lại
- ✅ Kiểm tra quyền truy cập trong browser settings

---

### SMS không nhận được:

**Lỗi: "Invalid phone number"**
- ✅ Định dạng: +84 9xx xxx xxx
- ✅ Kiểm tra số điện thoại hợp lệ

**Lỗi: "Too many requests"**
- ✅ Firebase giới hạn SMS: 10 SMS/day (free plan)
- ✅ Đợi 24h hoặc nâng cấp plan

**Lỗi: "Quota exceeded"**
- ✅ Đã vượt quá giới hạn SMS
- ✅ Nâng cấp Firebase plan

---

### Email OTP không hoạt động:

**Lỗi: "Không tìm thấy người dùng"**
- ✅ Kiểm tra đã đăng nhập chưa
- ✅ Kiểm tra uid có hợp lệ không

**Lỗi: "Mã xác thực đã hết hạn"**
- ✅ Mã OTP có thời gian hết hạn 5 phút
- ✅ Tạo mã mới

---

## 📚 Files Quan Trọng

```
t-zone/
├── src/
│   ├── services/
│   │   ├── biometricService.ts      # Service xác thực sinh trắc học
│   │   └── twoFactorService.ts      # Service xác thực 2 bước
│   ├── hooks/
│   │   ├── useBiometric.ts          # Hook cho Face ID/Touch ID
│   │   └── useTwoFactor.ts          # Hook cho 2FA
│   └── components/
│       ├── mobile/
│       │   └── Settings.tsx         # UI Settings (đã cập nhật)
│       └── demo/
│           └── SecurityDemo.tsx     # Demo page
├── SECURITY_FEATURES.md             # Documentation đầy đủ
└── QUICK_START_SECURITY.md          # Hướng dẫn này
```

---

## 🎉 Kết Quả Mong Đợi

### Face ID/Touch ID:
- ✅ Khi bật: Thiết bị hiển thị prompt xác thực
- ✅ Sau khi xác thực: Hiển thị "Đã kích hoạt xác thực sinh trắc học!"
- ✅ Thông tin credential được lưu trên Firestore

### SMS OTP:
- ✅ Khi gửi: Nhận SMS với mã 6 số
- ✅ Sau khi xác thực: Hiển thị "Đã lưu cài đặt xác thực 2 bước!"
- ✅ Cấu hình 2FA được lưu trên Firestore

### Email OTP:
- ✅ Khi tạo: Mã OTP hiển thị trong console (development)
- ✅ Sau khi xác thực: Hiển thị "Đã lưu cài đặt xác thực 2 bước!"
- ✅ Cấu hình 2FA được lưu trên Firestore

---

## 💡 Tips

1. **Test trên thiết bị thật**: Emulator/Simulator không hỗ trợ các tính năng này
2. **Dùng HTTPS**: Bắt buộc cho WebAuthn
3. **Kiểm tra console**: Xem log để debug
4. **Đọc documentation**: Xem `SECURITY_FEATURES.md` để biết thêm chi tiết

---

## 🚀 Next Steps

Sau khi test thành công, bạn có thể:

1. **Tích hợp vào Login flow**: Yêu cầu 2FA khi đăng nhập
2. **Tích hợp vào sensitive actions**: Yêu cầu xác thực cho các thao tác nhạy cảm
3. **Cấu hình email service**: Gửi email OTP thật sự (SendGrid, AWS SES, etc.)
4. **Deploy lên production**: Đảm bảo HTTPS và cấu hình Firebase đúng

---

## 📞 Support

Nếu gặp vấn đề, hãy kiểm tra:
1. Console logs
2. Firebase Console
3. Browser DevTools
4. `SECURITY_FEATURES.md` documentation

---

Made with ❤️ by T-Zone Team

Chúc bạn test thành công! 🎉

