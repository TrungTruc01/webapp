# ⚡ Quick Fix: Thêm Cloud Datastore User Role

## 🎯 Mục tiêu
Thêm role **"Cloud Datastore User"** cho service account `firebase-adminsdk-fbsvc@tzone-0273.iam.gserviceaccount.com` để fix lỗi 16 UNAUTHENTICATED.

## 📝 Các bước thực hiện

### Bước 1: Tìm đúng Service Account
1. Vào [Google Cloud IAM Console](https://console.cloud.google.com/iam-admin/iam?project=tzone-0273)
2. Tìm service account: **`firebase-adminsdk-fbsvc@tzone-0273.iam.gserviceaccount.com`**
   - ⚠️ KHÔNG phải `tzone-0273@appspot.gserviceaccount.com` (App Engine default)
   - ⚠️ KHÔNG phải `2124802010273@student.tdmu.edu.vn` (User account)

### Bước 2: Mở popup chỉnh sửa
1. Click vào checkbox ở dòng service account `firebase-adminsdk-fbsvc@tzone-0273.iam.gserviceaccount.com`
2. Click nút **"+ Accorder l'accès"** (Grant access) ở phía trên

### Bước 3: Thêm role trong popup
Trong popup "Modifier l'accès":

1. **Click nút "+ Ajouter un autre rôle"** (Add another role)
2. **Click vào dropdown "Rôle"** (Role)
3. **Tìm role "Cloud Datastore User"**:
   - Gõ "Datastore" hoặc "Cloud Datastore" vào ô tìm kiếm
   - Hoặc scroll xuống tìm trong danh sách
   - Chọn: **"Cloud Datastore User"** (có thể hiển thị là "Utilisateur Cloud Datastore" trong tiếng Pháp)
4. **Click "Enregistrer"** (Save)

### Bước 4: Xác nhận
Sau khi save, bạn sẽ thấy role mới xuất hiện trong cột "Rôle" của service account:
- ✅ Cloud Datastore User (hoặc Utilisateur Cloud Datastore)

## ✅ Kiểm tra kết quả

Sau khi thêm role, đợi 10-30 giây rồi kiểm tra backend logs. Bạn sẽ thấy:

```
✅ [Firebase Admin] Firestore connection verified successfully
✅ Loaded users from Firebase: X
```

Thay vì:
```
⚠️ Firebase không khả dụng cho người dùng, đang thử MySQL
   Error: 16 UNAUTHENTICATED...
```

## 🔍 Tìm role trong dropdown

Nếu không thấy "Cloud Datastore User" ngay:

### Bước 1: Enable Firestore API trước
1. Vào [Firestore API Library](https://console.cloud.google.com/apis/library/firestore.googleapis.com?project=tzone-0273)
2. Click **"ACTIVER"** (Enable) nếu chưa enable
3. Đợi 1-2 phút

### Bước 2: Tạo Firestore Database (nếu chưa có)
1. Vào [Firebase Console - Firestore](https://console.firebase.google.com/project/tzone-0273/firestore)
2. Nếu chưa có database, click **"Create database"**
3. Chọn **"Native mode"** (không phải Datastore mode)
4. Chọn location và tạo database
5. Sau đó quay lại IAM, role sẽ xuất hiện

### Bước 3: Tìm role trong dropdown
- Gõ **"datastore"** vào ô search trong dropdown
- Hoặc gõ **"firestore"**
- Hoặc tìm các role có chứa "Datastore" hoặc "Firestore"
- Role chính xác: **"Cloud Datastore User"** (ID: `roles/datastore.user`)
- Có thể hiển thị là: **"Utilisateur Cloud Datastore"** (tiếng Pháp)

### Nếu vẫn không thấy: Dùng role "Editor" (Éditeur)
- Role "Editor" cấp quyền rộng hơn, bao gồm cả Firestore
- Tìm "Éditeur" hoặc "Editor" trong dropdown
- Thêm role này - nó sẽ cho phép truy cập Firestore

## 📸 Visual Guide

Trong popup "Modifier l'accès":
1. Bạn sẽ thấy section "Attribuer des rôles"
2. Click "+ Ajouter un autre rôle"
3. Dropdown sẽ mở ra - tìm "Cloud Datastore User"
4. Click "Enregistrer" để lưu

## ⚠️ Lưu ý

- **KHÔNG cần restart backend** - permissions sẽ có hiệu lực ngay
- **Đảm bảo đúng service account**: `firebase-adminsdk-fbsvc@tzone-0273.iam.gserviceaccount.com`
- Role này chỉ cần thêm **một lần** - sẽ áp dụng cho tất cả Firestore operations

