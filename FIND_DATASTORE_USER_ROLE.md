# 🔍 Hướng dẫn tìm role "Cloud Datastore User"

## Vấn đề

Khi tìm role trong dropdown, bạn chỉ thấy các role **Administrator** của Cloud Datastore:
- ❌ Administrateur d'opérations groupées Cloud Datastore
- ❌ Administrateur de clonage Cloud Datastore
- ❌ Administrateur de l'index Cloud Datastore
- ❌ Administrateur de restauration Cloud Datastore

Nhưng **KHÔNG thấy** role **"Cloud Datastore User"** hoặc **"Utilisateur Cloud Datastore"**.

## ✅ Giải pháp

### Cách 1: Scroll xuống để tìm role "User"

1. **Scroll xuống** trong dropdown - role "User" thường ở phía dưới
2. Tìm các role có chứa:
   - **"Utilisateur Cloud Datastore"** (tiếng Pháp)
   - **"Cloud Datastore User"** (tiếng Anh)
   - **"Datastore User"**
   - **"Firestore User"**

### Cách 2: Tìm với từ khóa "Utilisateur" hoặc "User"

1. **Xóa filter hiện tại** (click "X" ở góc phải của thanh filter)
2. **Gõ "Utilisateur"** vào ô tìm kiếm trong dropdown
3. Hoặc gõ **"User"** (tiếng Anh)
4. Scroll để tìm role có tên:
   - **"Utilisateur Cloud Datastore"**
   - **"Cloud Datastore User"**

### Cách 3: Tìm với từ khóa "Firestore"

1. **Gõ "Firestore"** vào ô tìm kiếm
2. Tìm role:
   - **"Cloud Firestore User"**
   - **"Firestore User"**
   - **"Utilisateur Cloud Firestore"**

### Cách 4: Dùng role "Editor" (Éditeur) - Giải pháp thay thế

Nếu vẫn không tìm thấy "Cloud Datastore User", bạn có thể dùng role **"Editor"** (Éditeur):

1. **Xóa filter** (click "X")
2. **Gõ "Éditeur"** hoặc **"Editor"** vào ô tìm kiếm
3. Chọn role: **"Éditeur"** (Editor)
4. Role này cấp quyền rộng hơn, **bao gồm cả Firestore/Datastore**

**Lưu ý:** Role "Editor" cấp quyền rộng hơn cần thiết, nhưng sẽ hoạt động để fix lỗi 16 UNAUTHENTICATED.

## 🔍 Tại sao không thấy role "User"?

Có thể do:

1. **Firestore API chưa được enable**
   - Vào [Firestore API Library](https://console.cloud.google.com/apis/library/firestore.googleapis.com?project=tzone-0273)
   - Click "ACTIVER" (Enable)
   - Đợi 1-2 phút rồi quay lại IAM

2. **Firestore Database chưa được tạo**
   - Vào [Firebase Console - Firestore](https://console.firebase.google.com/project/tzone-0273/firestore)
   - Nếu chưa có database, tạo Firestore database (Native mode)
   - Sau đó quay lại IAM, role sẽ xuất hiện

3. **Role có tên khác trong tiếng Pháp**
   - Tìm "Utilisateur" thay vì "User"
   - Hoặc scroll xuống để tìm

## 📋 Checklist

- [ ] Đã scroll xuống trong dropdown để tìm role "User"
- [ ] Đã thử tìm với từ khóa "Utilisateur" hoặc "User"
- [ ] Đã thử tìm với từ khóa "Firestore"
- [ ] Firestore API đã được enable
- [ ] Firestore Database đã được tạo
- [ ] Nếu không tìm thấy, đã thử dùng role "Editor" (Éditeur)

## ⚡ Quick Fix: Dùng role "Editor"

Nếu bạn cần fix ngay lập tức:

1. **Xóa filter** (click "X")
2. **Gõ "Éditeur"** vào ô tìm kiếm
3. Chọn **"Éditeur"** (Editor)
4. Click **"Enregistrer"** (Save)

Role "Editor" sẽ cho phép service account truy cập Firestore và fix lỗi 16 UNAUTHENTICATED.





