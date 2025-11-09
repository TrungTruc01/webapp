# 🔧 Hướng dẫn sửa lỗi 16 UNAUTHENTICATED

## Vấn đề

Lỗi `16 UNAUTHENTICATED` xuất hiện khi Firebase Admin SDK không thể xác thực với Firestore. Điều này thường xảy ra vì:

1. **Service account không có quyền Firestore**
2. **Firestore API chưa được enable**
3. **Service account credentials không hợp lệ**

## ✅ Giải pháp từng bước

### Bước 1: Kiểm tra Service Account trong Google Cloud Console

1. Vào [Google Cloud Console - IAM](https://console.cloud.google.com/iam-admin/iam?project=tzone-0273)
2. Tìm service account: `firebase-adminsdk-fbsvc@tzone-0273.iam.gserviceaccount.com`
3. Kiểm tra xem có các roles sau không:
   - ❌ **Cloud Datastore User** (QUAN TRỌNG NHẤT - CẦN THÊM!)
   - ✅ **Firebase Admin SDK Administrator Service Agent** (đã có)
   - ✅ **Firebase Authentication Administrator** (đã có)
   - ✅ **Firebase Realtime Database Administrator** (đã có)
   - ✅ **Service Account Token Creator** (đã có)

**⚠️ VẤN ĐỀ:** Service account hiện tại THIẾU role **"Cloud Datastore User"** - đây là nguyên nhân gây lỗi 16 UNAUTHENTICATED!

### Bước 2: Enable Firestore API trước (QUAN TRỌNG!)

**⚠️ LƯU Ý:** Nếu không thấy role "Cloud Datastore User", có thể Firestore API chưa được enable. Hãy enable trước!

1. Vào [Firestore API Library](https://console.cloud.google.com/apis/library/firestore.googleapis.com?project=tzone-0273)
2. Click **"ACTIVER"** (Enable) hoặc **"ENABLE"** nếu chưa enable
3. Đợi 1-2 phút để API được kích hoạt
4. Sau đó quay lại IAM để thêm role

### Bước 3: Thêm quyền "Cloud Datastore User" (QUAN TRỌNG!)

**Đây là bước QUAN TRỌNG NHẤT để fix lỗi 16 UNAUTHENTICATED!**

1. Trong bảng IAM, tìm dòng có service account: `firebase-adminsdk-fbsvc@tzone-0273.iam.gserviceaccount.com`
2. Click vào checkbox ở cột đầu tiên để chọn service account này
3. Click nút **"+ Accorder l'accès"** (Grant access) ở phía trên bảng
4. Trong popup, click **"+ Ajouter un autre rôle"** (Add another role)
5. **Tìm role trong dropdown:**
   - Gõ **"datastore"** vào ô tìm kiếm trong dropdown
   - Hoặc gõ **"firestore"** 
   - Hoặc scroll xuống tìm các role có chứa "Datastore" hoặc "Firestore"
   - **Các tên có thể gặp:**
     - "Cloud Datastore User" (tiếng Anh)
     - "Utilisateur Cloud Datastore" (tiếng Pháp)
     - "Cloud Firestore User"
     - "Firestore User"
6. Chọn role và click **"Enregistrer"** (Save)

**Nếu vẫn không thấy role, thử các role thay thế:**
- **"Editor"** (Éditeur) - cấp quyền rộng hơn, bao gồm Firestore
- **"Firebase Admin"** - nếu có trong danh sách

**Hoặc cách khác:**
1. Click trực tiếp vào service account email: `firebase-adminsdk-fbsvc@tzone-0273.iam.gserviceaccount.com`
2. Trong trang chi tiết, click **"MODIFIER"** (Edit) hoặc **"GRANT ACCESS"**
3. Click **"+ Ajouter un autre rôle"** (Add another role)
4. Trong dropdown "Rôle", tìm và chọn: **"Cloud Datastore User"**
   - Nếu không thấy, gõ "Datastore" hoặc "Cloud Datastore" vào ô tìm kiếm
5. Click **"Enregistrer"** (Save)

**⚠️ LƯU Ý QUAN TRỌNG:**
- Bạn cần chỉnh sửa service account: `firebase-adminsdk-fbsvc@tzone-0273.iam.gserviceaccount.com`
- KHÔNG phải: `tzone-0273@appspot.gserviceaccount.com` (đây là App Engine default service account)
- Trong popup "Modifier l'accès", bạn sẽ thấy dropdown "Rôle" - click vào đó và tìm "Cloud Datastore User"

### Bước 4: Nếu không tìm thấy "Cloud Datastore User"

Nếu sau khi enable Firestore API mà vẫn không thấy role "Cloud Datastore User", bạn có thể:

**Option A: Sử dụng role "Editor" (Éditeur)**
- Role này cấp quyền rộng hơn, bao gồm cả Firestore
- Tìm "Éditeur" hoặc "Editor" trong dropdown
- Thêm role này cho service account

**Option B: Sử dụng role "Firebase Admin"**
- Nếu có trong danh sách, role này cũng cấp quyền Firestore
- Tìm "Firebase Admin" hoặc "Administrateur Firebase"

**Option C: Kiểm tra Firestore đã được tạo chưa**
1. Vào [Firebase Console](https://console.firebase.google.com/project/tzone-0273/firestore)
2. Nếu chưa có database, tạo Firestore database (Native mode)
3. Sau đó quay lại IAM, role "Cloud Datastore User" sẽ xuất hiện

### Bước 4: Kiểm tra Service Account Key

1. Vào [Firebase Console - Service Accounts](https://console.firebase.google.com/project/tzone-0273/settings/serviceaccounts/adminsdk)
2. Click **"Generate new private key"**
3. Download file JSON mới
4. Copy nội dung vào `FB_SERVICE_ACCOUNT` trên Render

### Bước 5: Cấu hình trên Render

Trên Render Dashboard:

1. Vào Web Service backend → **Environment**
2. Thêm hoặc cập nhật biến:
   - **Key:** `FB_SERVICE_ACCOUNT`
   - **Value:** Copy toàn bộ JSON từ file service account mới (giữ nguyên format với `\n`)

### Bước 6: Deploy lại và kiểm tra

Sau khi cấu hình:

1. **Save Changes** trên Render
2. Render sẽ tự động deploy lại
3. Kiểm tra logs để xem:
   ```
   ✅ [Firebase Admin] Initialized with service account for project: tzone-0273
   ✅ [Firebase Admin] Firestore connection verified successfully
   ```

## 🔍 Debug

Nếu vẫn gặp lỗi, kiểm tra logs:

### Logs mong đợi khi thành công:
```
✅ [Firebase Admin] Initialized with service account for project: tzone-0273
   Service account email: firebase-adminsdk-fbsvc@tzone-0273.iam.gserviceaccount.com
✅ [Firebase Admin] Firestore connection verified successfully
✅ Loaded users from Firebase: X
```

### Logs khi có lỗi:
```
❌ [Firebase Admin] Firestore authentication failed:
   Error code: 16
   Error message: Request had invalid authentication credentials...
   Service account: firebase-adminsdk-fbsvc@tzone-0273.iam.gserviceaccount.com
   Project ID: tzone-0273
```

## 📋 Checklist

- [ ] Service account có role "Cloud Datastore User"
- [ ] Firestore API đã được enable
- [ ] Service account key mới được generate (nếu cần)
- [ ] `FB_SERVICE_ACCOUNT` đã được set trên Render với JSON đầy đủ
- [ ] Backend đã được deploy lại sau khi cập nhật environment variables
- [ ] Logs hiển thị "Firestore connection verified successfully"

## 🚨 Nếu vẫn không hoạt động

1. **Regenerate service account key** từ Firebase Console
2. **Kiểm tra project ID** có đúng `tzone-0273` không
3. **Kiểm tra service account email** có đúng không
4. **Thử dùng Application Default Credentials** (nếu deploy trên GCP)

## 📞 Liên kết hữu ích

- [Google Cloud IAM Console](https://console.cloud.google.com/iam-admin/iam?project=tzone-0273)
- [Firestore API Library](https://console.cloud.google.com/apis/library/firestore.googleapis.com?project=tzone-0273)
- [Firebase Service Accounts](https://console.firebase.google.com/project/tzone-0273/settings/serviceaccounts/adminsdk)

