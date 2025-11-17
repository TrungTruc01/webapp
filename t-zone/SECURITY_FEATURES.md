# Tính Năng Bảo Mật - Kết Nối Thiết Bị Thật

## 📱 Tổng Quan

Ứng dụng đã được tích hợp các tính năng bảo mật hiện đại kết nối với thiết bị thật:

### 1. ✅ Xác Thực Sinh Trắc Học (Biometric Authentication)
- **Face ID** (iOS/macOS)
- **Touch ID** (iOS/macOS)
- **Windows Hello** (Windows)
- **Fingerprint** (Android)

### 2. ✅ Xác Thực 2 Bước (Two-Factor Authentication)
- **SMS OTP** - Gửi mã xác thực qua tin nhắn
- **Email OTP** - Gửi mã xác thực qua email

---

## 🎯 Cách Sử Dụng

### Xác Thực Sinh Trắc Học (Face ID/Touch ID)

#### Kích hoạt:
1. Vào **Cài đặt** > **Bảo mật đăng nhập**
2. Bật công tắc **Face ID**
3. Hệ thống sẽ yêu cầu xác thực sinh trắc học của bạn
4. Hoàn tất! Giờ bạn có thể sử dụng Face ID/Touch ID

#### Yêu cầu:
- ✅ Trình duyệt hỗ trợ WebAuthn (Chrome, Edge, Safari, Firefox)
- ✅ Thiết bị có cảm biến sinh trắc học (Face ID, Touch ID, Fingerprint)
- ✅ HTTPS (bắt buộc cho WebAuthn)

#### Trình duyệt hỗ trợ:
- ✅ Safari (iOS/macOS) - Face ID, Touch ID
- ✅ Chrome/Edge (Windows) - Windows Hello, Fingerprint
- ✅ Chrome (Android) - Fingerprint
- ✅ Firefox (Desktop/Mobile)

---

### Xác Thực 2 Bước (2FA)

#### Kích hoạt SMS OTP:
1. Vào **Cài đặt** > **Bảo mật đăng nhập**
2. Bật công tắc **Xác thực 2 bước**
3. Chọn **SMS**
4. Đảm bảo bạn đã có số điện thoại trong tài khoản
5. Click **Lưu thay đổi**
6. Hệ thống sẽ gửi mã xác thực đến số điện thoại của bạn

#### Kích hoạt Email OTP:
1. Vào **Cài đặt** > **Bảo mật đăng nhập**
2. Bật công tắc **Xác thực 2 bước**
3. Chọn **Email**
4. Click **Lưu thay đổi**
5. Hệ thống sẽ gửi mã xác thực đến email của bạn

#### Yêu cầu:
- ✅ Firebase Authentication đã được cấu hình
- ✅ Số điện thoại hợp lệ (cho SMS)
- ✅ Email hợp lệ (cho Email)

---

## 🔧 Cấu Hình Backend (Cho SMS)

### Bước 1: Cấu hình Firebase Phone Authentication

1. Truy cập [Firebase Console](https://console.firebase.com)
2. Chọn project của bạn
3. Vào **Authentication** > **Sign-in method**
4. Bật **Phone** authentication
5. Thêm domain của bạn vào **Authorized domains**

### Bước 2: Cấu hình reCAPTCHA (Tùy chọn)

reCAPTCHA được sử dụng để bảo vệ khỏi spam khi gửi SMS:

- **Development**: reCAPTCHA sẽ tự động ẩn (invisible mode)
- **Production**: reCAPTCHA sẽ hiển thị nếu cần thiết

---

## 📊 Cấu Trúc Dữ Liệu

### Firestore Schema

```typescript
users/{userId}
  security: {
    // Xác thực sinh trắc học
    biometric: {
      enabled: boolean
      credential: {
        id: string
        publicKey: string
        createdAt: number
        lastUsed?: number
        deviceName?: string
      }
      updatedAt: number
    }
    
    // Xác thực 2 bước
    twoFactor: {
      enabled: boolean
      methods: {
        sms: boolean
        email: boolean
      }
      phoneNumber?: string
      email?: string
      updatedAt: number
      
      // Email OTP (tùy chọn)
      emailOTP?: {
        code: string
        email: string
        expiresAt: number
        createdAt: number
      }
    }
  }
```

---

## 🔐 Bảo Mật

### Xác Thực Sinh Trắc Học
- ✅ Sử dụng **Web Authentication API (WebAuthn)** - tiêu chuẩn W3C
- ✅ Private key được lưu trữ an toàn trong **Secure Enclave** (iOS) hoặc **TPM** (Windows)
- ✅ Public key được lưu trữ trên Firestore
- ✅ Không lưu trữ dữ liệu sinh trắc học trên server

### Xác Thực 2 Bước
- ✅ Sử dụng **Firebase Phone Authentication** cho SMS
- ✅ Mã OTP có thời gian hết hạn (5 phút)
- ✅ reCAPTCHA bảo vệ khỏi spam
- ✅ Mã OTP được xóa sau khi xác thực thành công

---

## 🧪 Test Trên Thiết Bị Thật

### Test Face ID/Touch ID:

#### iOS/macOS (Safari):
1. Mở ứng dụng trên Safari
2. Vào Settings > Security
3. Bật Face ID
4. Safari sẽ hiển thị prompt Face ID/Touch ID
5. Xác thực bằng khuôn mặt/vân tay

#### Android (Chrome):
1. Mở ứng dụng trên Chrome
2. Vào Settings > Security
3. Bật Face ID (sẽ hiển thị "Biometric")
4. Chrome sẽ hiển thị prompt vân tay
5. Xác thực bằng vân tay

#### Windows (Chrome/Edge):
1. Mở ứng dụng trên Chrome/Edge
2. Vào Settings > Security
3. Bật Face ID (sẽ hiển thị "Windows Hello")
4. Windows Hello sẽ hiển thị prompt
5. Xác thực bằng Windows Hello

### Test SMS OTP:

1. Đảm bảo số điện thoại đã được thêm vào tài khoản
2. Vào Settings > Security
3. Bật 2FA và chọn SMS
4. Click "Lưu thay đổi"
5. Kiểm tra điện thoại để nhận mã OTP
6. Nhập mã OTP để xác thực

### Test Email OTP:

1. Đảm bảo email đã được thêm vào tài khoản
2. Vào Settings > Security
3. Bật 2FA và chọn Email
4. Click "Lưu thay đổi"
5. Kiểm tra email để nhận mã OTP
6. Nhập mã OTP để xác thực

---

## ⚠️ Lưu Ý

### Xác Thực Sinh Trắc Học:
- ⚠️ Chỉ hoạt động trên **HTTPS** hoặc **localhost**
- ⚠️ Mỗi thiết bị cần đăng ký riêng
- ⚠️ Nếu reset thiết bị, cần đăng ký lại

### Xác Thực 2 Bước (SMS):
- ⚠️ Firebase có giới hạn SMS miễn phí (10 SMS/day)
- ⚠️ Cần nâng cấp plan cho production
- ⚠️ Chỉ hỗ trợ số điện thoại Việt Nam (+84)

### Email OTP:
- ⚠️ Hiện tại mã OTP được log ra console
- ⚠️ Cần tích hợp email service (SendGrid, AWS SES, etc.) cho production
- ⚠️ Xem TODO trong `twoFactorService.ts`

---

## 🚀 Roadmap

### Sắp tới:
- [ ] Tích hợp email service cho Email OTP
- [ ] Hỗ trợ nhiều credentials sinh trắc học
- [ ] Backup codes cho 2FA
- [ ] Authenticator app (Google Authenticator, Authy)
- [ ] SMS với Twilio (thay thế Firebase)

---

## 📚 Tài Liệu Tham Khảo

- [Web Authentication API (WebAuthn)](https://developer.mozilla.org/en-US/docs/Web/API/Web_Authentication_API)
- [Firebase Phone Authentication](https://firebase.google.com/docs/auth/web/phone-auth)
- [Firebase Email Verification](https://firebase.google.com/docs/auth/web/manage-users#send_a_user_a_verification_email)

---

## 💡 Tips

1. **Test trên thiết bị thật**: Các tính năng này không hoạt động trên emulator/simulator
2. **HTTPS bắt buộc**: Đảm bảo ứng dụng chạy trên HTTPS khi deploy
3. **Browser support**: Kiểm tra browser compatibility trước khi triển khai
4. **User education**: Giải thích rõ ràng cho người dùng về cách sử dụng

---

## 🐛 Troubleshooting

### Face ID/Touch ID không hoạt động:
1. ✅ Kiểm tra trình duyệt có hỗ trợ WebAuthn không
2. ✅ Kiểm tra thiết bị có cảm biến sinh trắc học không
3. ✅ Kiểm tra ứng dụng có chạy trên HTTPS không
4. ✅ Kiểm tra console để xem lỗi chi tiết

### SMS không nhận được:
1. ✅ Kiểm tra số điện thoại đúng định dạng (+84...)
2. ✅ Kiểm tra Firebase Phone Authentication đã bật
3. ✅ Kiểm tra quota SMS của Firebase
4. ✅ Kiểm tra domain đã được thêm vào Authorized domains

### Email không nhận được:
1. ✅ Kiểm tra email đúng định dạng
2. ✅ Kiểm tra spam folder
3. ✅ Kiểm tra Firebase Email Authentication đã bật
4. ✅ Kiểm tra console để xem mã OTP (development)

---

Made with ❤️ by T-Zone Team

