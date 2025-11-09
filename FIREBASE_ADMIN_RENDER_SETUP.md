# 🔥 Hướng dẫn cấu hình Firebase Admin SDK trên Render

## Vấn đề: Lỗi 401 Unauthorized

Khi bạn gặp lỗi `401 (Unauthorized)` khi gọi API từ frontend đến backend trên Render, nguyên nhân thường là **Backend chưa được cấu hình Firebase Admin SDK** để verify Firebase tokens.

## ✅ Giải pháp: Cấu hình Firebase Admin SDK trên Render

### Bước 1: Lấy Firebase Service Account

**Nếu bạn đã có file `backend/firebase-admin.json`:**
- File đã có sẵn trong project với thông tin:
  - Project ID: `tzone-0273`
  - Client Email: `firebase-adminsdk-fbsvc@tzone-0273.iam.gserviceaccount.com`
  - Private Key ID: `57e617514d3492af65205ec571b471d79cc7eaa5`

**Nếu chưa có file hoặc cần tạo mới:**
1. Vào [Firebase Console](https://console.firebase.google.com/)
2. Chọn project của bạn (`tzone-0273`)
3. Vào **Project Settings** (⚙️) → **Service Accounts**
4. Click **"Generate new private key"**
5. Download file JSON và lưu vào `backend/firebase-admin.json`

### Bước 2: Cấu hình trên Render

Có 2 cách để cấu hình:

#### Cách 1: Sử dụng Environment Variables (Khuyến nghị)

Trên Render Dashboard, vào Web Service backend của bạn → Tab **"Environment"** → Thêm các biến sau:

**Option A: Sử dụng FB_SERVICE_ACCOUNT (JSON string) - Khuyến nghị**

1. Mở file `backend/firebase-admin.json` 
2. Copy toàn bộ nội dung JSON
3. Convert thành một dòng (xóa tất cả line breaks và spaces không cần thiết)
4. Escape các quotes nếu cần
5. Thêm vào Render:

```bash
FB_SERVICE_ACCOUNT={"type":"service_account","project_id":"tzone-0273","private_key_id":"57e617514d3492af65205ec571b471d79cc7eaa5","private_key":"-----BEGIN PRIVATE KEY-----\nMIIEvgIBADANBgkqhkiG9w0BAQEFAASCBKgwggSkAgEAAoIBAQCXIYjccmKAZ/9y\nq7eyaVb6GCrPbZ3zaCCwdRjwszRtQzYkAC+A2snhpR1Gh6puSIqomc3NE/0xlbvi\n5iaGl2pFoxoxbpwKZGQHRZQzTn6yq13Xeg6fWEbOVGmA3QIOlBJGbsC4GdBJcpEg\nLQpaNiszjYT6S4kedg5xPMmDejl6xcTZZgjDgLTwQHiCNAhhP9ftmxt+ahwkFPHi\nMlhT9TqwUoT5Qj+feaXz2OWDOj13EMkN15ZE1VMyFkrZAM5CcjNBaaZmpmuPDCZ3\nIOfDYnQ6/RQx53xJUEXSkOJFItvAfr0Xr7iBIXwWlZxl++tse0MTHKevXnWk4ZMq\nUE61nR7PAgMBAAECggEAFNKhrmtILRRR0DUz+INRC4um4luNEWC9wvJEqcKsgjK/\nfpL+ozdXQh1jfONA/97uKTAVI0tnbZyJfZ1jnim157sC5zVWjzapHY4K+aK4DDAA\n8akMjgyLUkRedksnzGW/EDCUTF6qIbnaSwpJodz9c3tCi3s60j/xL3hGSjTd6eSo\nR77ouE1qScbYQJmV3nGb24WadYjquHAwUp+SRbEwzJ5bU/RmFLZOzJDlQT2pDxoV\nbFlSB09Q5afQuoSxi+ujZJC9tAcvKn5pGK28l9QF+wTIhhYhEY/6/nFLMaCx6m3E\nMgyQhpK6VDsupKzicgHDdzDq4kUHgrVoxXx7rYPNqQKBgQDKmm6eHE39aWlBTPn0\nICol/4uv+FCCAmPoUrYI2d3PABSEm80E/1FPoOaTx0uRz2J1hihM4c0Gfx/zEf7k\n3xtpHklFTXgpKyPe4oNfHdxzvbJ+yZguRpfPwtZa+krH5nWPNU45G15W1Hs6MB0E\nTLiSlR/OisnOEC3I1OcHjLwsDQKBgQC+9km+f/m0iPQrr0+TJJtXr1z15EMLQsoH\n4jd/AS4nVvEMhNEdEj/1Po1M4dl0mqeEQMusmPI8lknmuRp/5T9adPZphnBsz/5K\npjxKp8FRTrU5hCHHMQaZgdB2q+SEhkSHTJJSFrZoxcT8DATmMQoLgAcNbR+2h342\nWCxH6ARTSwKBgQC2PW9e3UrxtQ2uZVU4WG5RO6okoRGZwBip8yw2jfJMrl/GYHZs\nFlTHcY22Q8Af6hFAcWpyrXFEdLkCZZ+Hs3/ucAWsRuDc9ycO52UP+8Y+fdW+4gr3\nJRyND07NCvKVGSGJrYMtLwcOx5YIYxrWsUQc5fJ0ULbxme/1BDzDt73TSQKBgFvH\nb0X5p//W2tOsHGix7V9FTz53CKn+3a7QUK/f11jc9ll39DEutkKeX7cVzTe3pM9x\nfPJlR/dKnBYh3NSfT8Wf9VZeYOZLSQKDxvJykf0MARm1oa5kp7FbrN98WgY/qewF\nJ0YA2IaelsA03p3r79H7JGiVi+pkUIq58f5VSs7lAoGBAKdlZ0voqhr8yeYptYLg\n+eyRelX6gHFTSno0TDnNkclrpVZ/9Ii4FET/IPQJtElbsZ9t2zNb9qo87r12i/gG\nELVI1eeW8LYRFsaMDWviUFzYKqlYXeh07GY9X0Z18SjVGrBkB2mCvQP+LyldYHAK\n8cWmPhfoC5zqmyh3uUVsiyrW\n-----END PRIVATE KEY-----\n","client_email":"firebase-adminsdk-fbsvc@tzone-0273.iam.gserviceaccount.com","client_id":"111277807114485464362","auth_uri":"https://accounts.google.com/o/oauth2/auth","token_uri":"https://oauth2.googleapis.com/token","auth_provider_x509_cert_url":"https://www.googleapis.com/oauth2/v1/certs","client_x509_cert_url":"https://www.googleapis.com/robot/v1/metadata/x509/firebase-adminsdk-fbsvc%40tzone-0273.iam.gserviceaccount.com","universe_domain":"googleapis.com"}
```

**Hoặc Option B: Sử dụng các biến riêng lẻ (Dễ quản lý hơn)**

```bash
FB_PROJECT_ID=tzone-0273
FB_CLIENT_EMAIL=firebase-adminsdk-fbsvc@tzone-0273.iam.gserviceaccount.com
FB_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nMIIEvgIBADANBgkqhkiG9w0BAQEFAASCBKgwggSkAgEAAoIBAQCXIYjccmKAZ/9y\nq7eyaVb6GCrPbZ3zaCCwdRjwszRtQzYkAC+A2snhpR1Gh6puSIqomc3NE/0xlbvi\n5iaGl2pFoxoxbpwKZGQHRZQzTn6yq13Xeg6fWEbOVGmA3QIOlBJGbsC4GdBJcpEg\nLQpaNiszjYT6S4kedg5xPMmDejl6xcTZZgjDgLTwQHiCNAhhP9ftmxt+ahwkFPHi\nMlhT9TqwUoT5Qj+feaXz2OWDOj13EMkN15ZE1VMyFkrZAM5CcjNBaaZmpmuPDCZ3\nIOfDYnQ6/RQx53xJUEXSkOJFItvAfr0Xr7iBIXwWlZxl++tse0MTHKevXnWk4ZMq\nUE61nR7PAgMBAAECggEAFNKhrmtILRRR0DUz+INRC4um4luNEWC9wvJEqcKsgjK/\nfpL+ozdXQh1jfONA/97uKTAVI0tnbZyJfZ1jnim157sC5zVWjzapHY4K+aK4DDAA\n8akMjgyLUkRedksnzGW/EDCUTF6qIbnaSwpJodz9c3tCi3s60j/xL3hGSjTd6eSo\nR77ouE1qScbYQJmV3nGb24WadYjquHAwUp+SRbEwzJ5bU/RmFLZOzJDlQT2pDxoV\nbFlSB09Q5afQuoSxi+ujZJC9tAcvKn5pGK28l9QF+wTIhhYhEY/6/nFLMaCx6m3E\nMgyQhpK6VDsupKzicgHDdzDq4kUHgrVoxXx7rYPNqQKBgQDKmm6eHE39aWlBTPn0\nICol/4uv+FCCAmPoUrYI2d3PABSEm80E/1FPoOaTx0uRz2J1hihM4c0Gfx/zEf7k\n3xtpHklFTXgpKyPe4oNfHdxzvbJ+yZguRpfPwtZa+krH5nWPNU45G15W1Hs6MB0E\nTLiSlR/OisnOEC3I1OcHjLwsDQKBgQC+9km+f/m0iPQrr0+TJJtXr1z15EMLQsoH\n4jd/AS4nVvEMhNEdEj/1Po1M4dl0mqeEQMusmPI8lknmuRp/5T9adPZphnBsz/5K\npjxKp8FRTrU5hCHHMQaZgdB2q+SEhkSHTJJSFrZoxcT8DATmMQoLgAcNbR+2h342\nWCxH6ARTSwKBgQC2PW9e3UrxtQ2uZVU4WG5RO6okoRGZwBip8yw2jfJMrl/GYHZs\nFlTHcY22Q8Af6hFAcWpyrXFEdLkCZZ+Hs3/ucAWsRuDc9ycO52UP+8Y+fdW+4gr3\nJRyND07NCvKVGSGJrYMtLwcOx5YIYxrWsUQc5fJ0ULbxme/1BDzDt73TSQKBgFvH\nb0X5p//W2tOsHGix7V9FTz53CKn+3a7QUK/f11jc9ll39DEutkKeX7cVzTe3pM9x\nfPJlR/dKnBYh3NSfT8Wf9VZeYOZLSQKDxvJykf0MARm1oa5kp7FbrN98WgY/qewF\nJ0YA2IaelsA03p3r79H7JGiVi+pkUIq58f5VSs7lAoGBAKdlZ0voqhr8yeYptYLg\n+eyRelX6gHFTSno0TDnNkclrpVZ/9Ii4FET/IPQJtElbsZ9t2zNb9qo87r12i/gG\nELVI1eeW8LYRFsaMDWviUFzYKqlYXeh07GY9X0Z18SjVGrBkB2mCvQP+LyldYHAK\n8cWmPhfoC5zqmyh3uUVsiyrW\n-----END PRIVATE KEY-----\n"
```

**Lưu ý quan trọng:**
- **Option A (FB_SERVICE_ACCOUNT)**: Copy toàn bộ nội dung file JSON từ `backend/firebase-admin.json`, xóa tất cả line breaks (xuống dòng) và spaces không cần thiết, giữ nguyên format của private key với `\n`
- **Option B (Biến riêng lẻ)**: Dễ quản lý hơn, copy từng giá trị từ file JSON:
  - `FB_PROJECT_ID`: Lấy từ `project_id` 
  - `FB_CLIENT_EMAIL`: Lấy từ `client_email`
  - `FB_PRIVATE_KEY`: Lấy từ `private_key`, giữ nguyên format với `\n` và đặt trong dấu ngoặc kép

#### Cách 2: Upload file (Không khuyến nghị cho Render)

Render không hỗ trợ upload file trực tiếp, nên cách này không khả thi.

### Bước 3: Kiểm tra cấu hình

Sau khi thêm environment variables:

1. **Deploy lại backend** trên Render
2. **Kiểm tra logs** để xem Firebase Admin SDK đã được khởi tạo chưa:
   ```
   [Firebase Admin] Initialized with service account for project: tzone-0273
   ```

3. **Test từ frontend**: Mở Developer Console và kiểm tra:
   - Token có được gửi không? (xem log `🔐 Sending API request with token`)
   - Response từ backend là gì? (xem log `❌ Unauthorized (401)`)

### Bước 4: Troubleshooting

#### Lỗi: "Firebase admin credentials are not set"

**Nguyên nhân**: Environment variables chưa được set hoặc format sai

**Giải pháp**:
1. Kiểm tra lại tất cả environment variables trên Render
2. Đảm bảo `FB_SERVICE_ACCOUNT` là JSON string hợp lệ
3. Hoặc đảm bảo `FB_PROJECT_ID`, `FB_CLIENT_EMAIL`, `FB_PRIVATE_KEY` đều được set

#### Lỗi: "Failed to parse FB_SERVICE_ACCOUNT JSON"

**Nguyên nhân**: JSON string không hợp lệ

**Giải pháp**:
1. Copy lại toàn bộ nội dung file JSON
2. Xóa các dòng xuống dòng (newlines)
3. Escape các quotes nếu cần
4. Hoặc sử dụng các biến riêng lẻ thay vì `FB_SERVICE_ACCOUNT`

#### Lỗi: 401 Unauthorized sau khi đã config

**Nguyên nhân có thể**:
1. Token hết hạn - **Giải pháp**: Đăng xuất và đăng nhập lại
2. User không có quyền admin - **Giải pháp**: Kiểm tra user có trong admin collection không
3. Backend chưa deploy lại sau khi thêm env vars - **Giải pháp**: Deploy lại backend

### Bước 5: Kiểm tra User có quyền Admin

Backend có thể yêu cầu user phải có trong admin collection. Kiểm tra:

1. Vào Firebase Console → Firestore Database
2. Kiểm tra collection `admin` có document với `uid` hoặc `email` của user không
3. Nếu chưa có, thêm document:
   ```json
   {
     "uid": "user-uid-here",
     "email": "user@example.com",
     "role": "admin"
   }
   ```

## 📝 Checklist

- [ ] Đã tải Firebase Service Account JSON
- [ ] Đã thêm `FB_SERVICE_ACCOUNT` hoặc các biến riêng lẻ vào Render
- [ ] Đã deploy lại backend
- [ ] Logs hiển thị "Firebase Admin Initialized"
- [ ] Đã test từ frontend và không còn lỗi 401
- [ ] User đã đăng nhập và có token hợp lệ
- [ ] User có trong admin collection (nếu backend yêu cầu)

## 🔍 Debug từ Frontend

Mở Developer Console và kiểm tra:

1. **Token có được gửi không?**
   ```
   🔐 Sending API request with token: { hasToken: true, tokenLength: 1234, userId: "...", email: "..." }
   ```

2. **Response từ backend:**
   ```
   ❌ Unauthorized (401): { status: 401, error: "Thiếu token xác thực" }
   ```

3. **Nếu không có token:**
   ```
   ⚠️ No authenticated user found. Please login first.
   ```

## 🔗 Tài liệu tham khảo

- [Firebase Admin SDK Documentation](https://firebase.google.com/docs/admin/setup)
- [Render Environment Variables](https://render.com/docs/environment-variables)
- File `backend/src/utils/index.ts` - Xem cách backend load credentials

