# 🔥 Hướng dẫn cấu hình Firebase Admin trên Render

## Vấn đề: Lỗi 16 UNAUTHENTICATED

Khi bạn thấy lỗi:
```
⚠️ Firebase không khả dụng cho người dùng, đang thử MySQL
   Lỗi: 16 CHƯA XÁC THỰC: Yêu cầu có thông tin xác thực không hợp lệ
```

Nguyên nhân thường là **Private Key format không đúng** khi set trên Render.

## ✅ Giải pháp: Cấu hình FB_SERVICE_ACCOUNT trên Render

### Bước 1: Copy Service Account JSON

Bạn đã có service account JSON:
```json
{"type":"service_account","project_id":"tzone-0273","private_key_id":"57e617514d3492af65205ec571b471d79cc7eaa5","private_key":"-----BEGIN PRIVATE KEY-----\nMIIEvgIBADANBgkqhkiG9w0BAQEFAASCBKgwggSkAgEAAoIBAQCXIYjccmKAZ/9y\nq7eyaVb6GCrPbZ3zaCCwdRjwszRtQzYkAC+A2snhpR1Gh6puSIqomc3NE/0xlbvi\n5iaGl2pFoxoxbpwKZGQHRZQzTn6yq13Xeg6fWEbOVGmA3QIOlBJGbsC4GdBJcpEg\nLQpaNiszjYT6S4kedg5xPMmDejl6xcTZZgjDgLTwQHiCNAhhP9ftmxt+ahwkFPHi\nMlhT9TqwUoT5Qj+feaXz2OWDOj13EMkN15ZE1VMyFkrZAM5CcjNBaaZmpmuPDCZ3\nIOfDYnQ6/RQx53xJUEXSkOJFItvAfr0Xr7iBIXwWlZxl++tse0MTHKevXnWk4ZMq\nUE61nR7PAgMBAAECggEAFNKhrmtILRRR0DUz+INRC4um4luNEWC9wvJEqcKsgjK/\nfpL+ozdXQh1jfONA/97uKTAVI0tnbZyJfZ1jnim157sC5zVWjzapHY4K+aK4DDAA\n8akMjgyLUkRedksnzGW/EDCUTF6qIbnaSwpJodz9c3tCi3s60j/xL3hGSjTd6eSo\nR77ouE1qScbYQJmV3nGb24WadYjquHAwUp+SRbEwzJ5bU/RmFLZOzJDlQT2pDxoV\nbFlSB09Q5afQuoSxi+ujZJC9tAcvKn5pGK28l9QF+wTIhhYhEY/6/nFLMaCx6m3E\nMgyQhpK6VDsupKzicgHDdzDq4kUHgrVoxXx7rYPNqQKBgQDKmm6eHE39aWlBTPn0\nICol/4uv+FCCAmPoUrYI2d3PABSEm80E/1FPoOaTx0uRz2J1hihM4c0Gfx/zEf7k\n3xtpHklFTXgpKyPe4oNfHdxzvbJ+yZguRpfPwtZa+krH5nWPNU45G15W1Hs6MB0E\nTLiSlR/OisnOEC3I1OcHjLwsDQKBgQC+9km+f/m0iPQrr0+TJJtXr1z15EMLQsoH\n4jd/AS4nVvEMhNEdEj/1Po1M4dl0mqeEQMusmPI8lknmuRp/5T9adPZphnBsz/5K\npjxKp8FRTrU5hCHHMQaZgdB2q+SEhkSHTJJSFrZoxcT8DATmMQoLgAcNbR+2h342\nWCxH6ARTSwKBgQC2PW9e3UrxtQ2uZVU4WG5RO6okoRGZwBip8yw2jfJMrl/GYHZs\nFlTHcY22Q8Af6hFAcWpyrXFEdLkCZZ+Hs3/ucAWsRuDc9ycO52UP+8Y+fdW+4gr3\nJRyND07NCvKVGSGJrYMtLwcOx5YIYxrWsUQc5fJ0ULbxme/1BDzDt73TSQKBgFvH\nb0X5p//W2tOsHGix7V9FTz53CKn+3a7QUK/f11jc9ll39DEutkKeX7cVzTe3pM9x\nfPJlR/dKnBYh3NSfT8Wf9VZeYOZLSQKDxvJykf0MARm1oa5kp7FbrN98WgY/qewF\nJ0YA2IaelsA03p3r79H7JGiVi+pkUIq58f5VSs7lAoGBAKdlZ0voqhr8yeYptYLg\n+eyRelX6gHFTSno0TDnNkclrpVZ/9Ii4FET/IPQJtElbsZ9t2zNb9qo87r12i/gG\nELVI1eeW8LYRFsaMDWviUFzYKqlYXeh07GY9X0Z18SjVGrBkB2mCvQP+LyldYHAK\n8cWmPhfoC5zqmyh3uUVsiyrW\n-----END PRIVATE KEY-----\n","client_email":"firebase-adminsdk-fbsvc@tzone-0273.iam.gserviceaccount.com","client_id":"111277807114485464362","auth_uri":"https://accounts.google.com/o/oauth2/auth","token_uri":"https://oauth2.googleapis.com/token","auth_provider_x509_cert_url":"https://www.googleapis.com/oauth2/v1/certs","client_x509_cert_url":"https://www.googleapis.com/robot/v1/metadata/x509/firebase-adminsdk-fbsvc%40tzone-0273.iam.gserviceaccount.com","universe_domain":"googleapis.com"}
```

### Bước 2: Cấu hình trên Render Dashboard

1. Vào [Render Dashboard](https://dashboard.render.com)
2. Chọn Web Service backend của bạn
3. Vào tab **"Environment"**
4. Thêm biến môi trường mới:

**Key:** `FB_SERVICE_ACCOUNT`

**Value:** (Copy toàn bộ JSON trên, giữ nguyên format - KHÔNG xóa `\n` trong private_key)

```json
{"type":"service_account","project_id":"tzone-0273","private_key_id":"57e617514d3492af65205ec571b471d79cc7eaa5","private_key":"-----BEGIN PRIVATE KEY-----\nMIIEvgIBADANBgkqhkiG9w0BAQEFAASCBKgwggSkAgEAAoIBAQCXIYjccmKAZ/9y\nq7eyaVb6GCrPbZ3zaCCwdRjwszRtQzYkAC+A2snhpR1Gh6puSIqomc3NE/0xlbvi\n5iaGl2pFoxoxbpwKZGQHRZQzTn6yq13Xeg6fWEbOVGmA3QIOlBJGbsC4GdBJcpEg\nLQpaNiszjYT6S4kedg5xPMmDejl6xcTZZgjDgLTwQHiCNAhhP9ftmxt+ahwkFPHi\nMlhT9TqwUoT5Qj+feaXz2OWDOj13EMkN15ZE1VMyFkrZAM5CcjNBaaZmpmuPDCZ3\nIOfDYnQ6/RQx53xJUEXSkOJFItvAfr0Xr7iBIXwWlZxl++tse0MTHKevXnWk4ZMq\nUE61nR7PAgMBAAECggEAFNKhrmtILRRR0DUz+INRC4um4luNEWC9wvJEqcKsgjK/\nfpL+ozdXQh1jfONA/97uKTAVI0tnbZyJfZ1jnim157sC5zVWjzapHY4K+aK4DDAA\n8akMjgyLUkRedksnzGW/EDCUTF6qIbnaSwpJodz9c3tCi3s60j/xL3hGSjTd6eSo\nR77ouE1qScbYQJmV3nGb24WadYjquHAwUp+SRbEwzJ5bU/RmFLZOzJDlQT2pDxoV\nbFlSB09Q5afQuoSxi+ujZJC9tAcvKn5pGK28l9QF+wTIhhYhEY/6/nFLMaCx6m3E\nMgyQhpK6VDsupKzicgHDdzDq4kUHgrVoxXx7rYPNqQKBgQDKmm6eHE39aWlBTPn0\nICol/4uv+FCCAmPoUrYI2d3PABSEm80E/1FPoOaTx0uRz2J1hihM4c0Gfx/zEf7k\n3xtpHklFTXgpKyPe4oNfHdxzvbJ+yZguRpfPwtZa+krH5nWPNU45G15W1Hs6MB0E\nTLiSlR/OisnOEC3I1OcHjLwsDQKBgQC+9km+f/m0iPQrr0+TJJtXr1z15EMLQsoH\n4jd/AS4nVvEMhNEdEj/1Po1M4dl0mqeEQMusmPI8lknmuRp/5T9adPZphnBsz/5K\npjxKp8FRTrU5hCHHMQaZgdB2q+SEhkSHTJJSFrZoxcT8DATmMQoLgAcNbR+2h342\nWCxH6ARTSwKBgQC2PW9e3UrxtQ2uZVU4WG5RO6okoRGZwBip8yw2jfJMrl/GYHZs\nFlTHcY22Q8Af6hFAcWpyrXFEdLkCZZ+Hs3/ucAWsRuDc9ycO52UP+8Y+fdW+4gr3\nJRyND07NCvKVGSGJrYMtLwcOx5YIYxrWsUQc5fJ0ULbxme/1BDzDt73TSQKBgFvH\nb0X5p//W2tOsHGix7V9FTz53CKn+3a7QUK/f11jc9ll39DEutkKeX7cVzTe3pM9x\nfPJlR/dKnBYh3NSfT8Wf9VZeYOZLSQKDxvJykf0MARm1oa5kp7FbrN98WgY/qewF\nJ0YA2IaelsA03p3r79H7JGiVi+pkUIq58f5VSs7lAoGBAKdlZ0voqhr8yeYptYLg\n+eyRelX6gHFTSno0TDnNkclrpVZ/9Ii4FET/IPQJtElbsZ9t2zNb9qo87r12i/gG\nELVI1eeW8LYRFsaMDWviUFzYKqlYXeh07GY9X0Z18SjVGrBkB2mCvQP+LyldYHAK\n8cWmPhfoC5zqmyh3uUVsiyrW\n-----END PRIVATE KEY-----\n","client_email":"firebase-adminsdk-fbsvc@tzone-0273.iam.gserviceaccount.com","client_id":"111277807114485464362","auth_uri":"https://accounts.google.com/o/oauth2/auth","token_uri":"https://oauth2.googleapis.com/token","auth_provider_x509_cert_url":"https://www.googleapis.com/oauth2/v1/certs","client_x509_cert_url":"https://www.googleapis.com/robot/v1/metadata/x509/firebase-adminsdk-fbsvc%40tzone-0273.iam.gserviceaccount.com","universe_domain":"googleapis.com"}
```

### ⚠️ Lưu ý quan trọng:

1. **KHÔNG xóa `\n`** trong private_key - đây là escape sequence cho newline
2. **KHÔNG thêm dấu ngoặc kép** bên ngoài JSON (Render sẽ tự động xử lý)
3. **Copy toàn bộ JSON** từ BEGIN đến END, không bỏ sót ký tự nào

### Bước 3: Deploy lại Backend

Sau khi thêm environment variable:
1. Click **"Save Changes"** trên Render
2. Render sẽ tự động deploy lại
3. Kiểm tra logs để xem:
   ```
   ✅ [Firebase Admin] Loaded credentials from FB_SERVICE_ACCOUNT environment variable
   ✅ [Firebase Admin] Initialized with service account for project: tzone-0273
   ```

### Bước 4: Kiểm tra Service Account Permissions

Nếu vẫn gặp lỗi 16 UNAUTHENTICATED sau khi cấu hình đúng, kiểm tra quyền:

1. Vào [Google Cloud Console](https://console.cloud.google.com/)
2. Chọn project `tzone-0273`
3. Vào **IAM & Admin** → **IAM**
4. Tìm service account: `firebase-adminsdk-fbsvc@tzone-0273.iam.gserviceaccount.com`
5. Đảm bảo có các roles:
   - **Cloud Datastore User** (cho Firestore)
   - **Firebase Admin SDK Administrator Service Agent**

### Bước 5: Test

Sau khi deploy, test API:
```bash
curl https://backend-q82j.onrender.com/api/admin-dashboard/reports-stats \
  -H "Authorization: Bearer YOUR_FIREBASE_TOKEN"
```

Nếu thành công, bạn sẽ thấy:
- ✅ Loaded users from Firebase: X
- Không còn lỗi "Firebase không khả dụng"

## Troubleshooting

### Lỗi: "Failed to parse FB_SERVICE_ACCOUNT JSON"
- Kiểm tra JSON có đúng format không
- Đảm bảo không có dấu ngoặc kép thừa
- Kiểm tra private_key có `\n` không

### Lỗi: "Private key format validation warning"
- Đảm bảo private_key có `-----BEGIN PRIVATE KEY-----` và `-----END PRIVATE KEY-----`
- Kiểm tra `\n` có được giữ nguyên không

### Lỗi: "16 UNAUTHENTICATED"
- Kiểm tra service account có quyền Firestore không
- Kiểm tra private key format (code đã tự động normalize)
- Thử regenerate service account key từ Firebase Console

