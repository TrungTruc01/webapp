# ✅ Xác nhận: Đã thêm role "Utilisateur Cloud Datastore"

## 🎉 Bạn đã hoàn thành!

Bạn đã thêm role **"Utilisateur Cloud Datastore"** (Cloud Datastore User) cho service account `firebase-adminsdk-fbsvc@tzone-0273.iam.gserviceaccount.com`.

## ⏱️ Đợi vài giây

Permissions cần vài giây (10-30 giây) để có hiệu lực trong Google Cloud. Không cần restart backend.

## 🔍 Kiểm tra kết quả

### Cách 1: Kiểm tra Backend Logs

Sau 10-30 giây, kiểm tra logs của backend. Bạn sẽ thấy:

**✅ Thành công:**
```
✅ [Firebase Admin] Initialized with service account for project: tzone-0273
   Service account email: firebase-adminsdk-fbsvc@tzone-0273.iam.gserviceaccount.com
✅ [Firebase Admin] Firestore connection verified successfully
✅ Loaded users from Firebase: X
```

**❌ Nếu vẫn còn lỗi:**
```
⚠️ Firebase không khả dụng cho người dùng, đang thử MySQL
   Error: 16 UNAUTHENTICATED...
```

### Cách 2: Test API từ Frontend

1. Mở frontend application
2. Vào trang Admin Dashboard → Users hoặc Reports
3. Kiểm tra xem dữ liệu có load từ Firebase không
4. Kiểm tra browser console - không còn lỗi 16 UNAUTHENTICATED

### Cách 3: Test trực tiếp từ Backend

Nếu backend đang chạy local:
1. Gọi API: `GET http://localhost:10000/api/admin-dashboard/users`
2. Kiểm tra response - nên có dữ liệu từ Firebase
3. Kiểm tra logs - không còn lỗi authentication

## 🚨 Nếu vẫn còn lỗi

Nếu sau 30 giây vẫn thấy lỗi 16 UNAUTHENTICATED:

### 1. Kiểm tra role đã được thêm đúng chưa
- Vào [Google Cloud IAM](https://console.cloud.google.com/iam-admin/iam?project=tzone-0273)
- Tìm service account: `firebase-adminsdk-fbsvc@tzone-0273.iam.gserviceaccount.com`
- Kiểm tra trong cột "Rôle" có **"Utilisateur Cloud Datastore"** không

### 2. Kiểm tra Firestore API đã enable chưa
- Vào [Firestore API Library](https://console.cloud.google.com/apis/library/firestore.googleapis.com?project=tzone-0273)
- Đảm bảo đã được **"ACTIVÉ"** (Enabled)

### 3. Kiểm tra Firestore Database đã được tạo chưa
- Vào [Firebase Console - Firestore](https://console.firebase.google.com/project/tzone-0273/firestore)
- Đảm bảo đã có Firestore database (Native mode)

### 4. Clear cache và thử lại
- Đợi thêm 1-2 phút
- Refresh frontend
- Kiểm tra lại logs

## ✅ Checklist

- [x] Đã thêm role "Utilisateur Cloud Datastore" cho service account
- [ ] Đã đợi 10-30 giây để permissions có hiệu lực
- [ ] Đã kiểm tra backend logs - thấy "Firestore connection verified successfully"
- [ ] Đã test API - không còn lỗi 16 UNAUTHENTICATED
- [ ] Frontend có thể load dữ liệu từ Firebase

## 🎯 Kết quả mong đợi

Sau khi thêm role, bạn sẽ thấy:

1. **Backend logs:**
   - ✅ Firestore connection verified successfully
   - ✅ Loaded users from Firebase: X (số lượng users)

2. **Frontend:**
   - Dữ liệu users và reports load từ Firebase
   - Không còn fallback về MySQL
   - Không còn lỗi trong console

3. **API responses:**
   - `/api/admin-dashboard/users` trả về dữ liệu từ Firebase
   - `/api/admin-dashboard/reports-stats` trả về dữ liệu từ Firebase

## 📞 Nếu cần hỗ trợ thêm

Nếu vẫn gặp vấn đề sau khi đã:
- ✅ Thêm role "Utilisateur Cloud Datastore"
- ✅ Đợi 30 giây
- ✅ Kiểm tra Firestore API đã enable
- ✅ Kiểm tra Firestore Database đã tạo

Hãy kiểm tra:
1. Service account email có đúng không
2. Project ID có đúng `tzone-0273` không
3. Backend có đang sử dụng đúng credentials không





