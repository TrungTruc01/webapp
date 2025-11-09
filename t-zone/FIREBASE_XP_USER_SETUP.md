# Hướng dẫn tạo Collection XP_user trên Firebase Firestore

## Giải thích về xpService

**`xpService`** là một **service TypeScript** (file code) trong dự án của bạn, có nhiệm vụ:

1. **Tính toán XP** dựa trên hoạt động:
   - Bài tập: 100 XP (dễ), 150 XP (trung bình), 200 XP (khó)
   - Chạy bộ: Theo mốc 5km (100 XP, 150 XP, 200 XP...)
   - Thiền: 100 XP mỗi bài

2. **Lưu/đọc XP** từ Firebase Firestore collection `XP_user`

3. **Cập nhật XP** khi người dùng hoàn thành hoạt động

**Lưu ý:** `xpService` chỉ là code, không phải collection trên Firebase. Collection `XP_user` được tạo tự động khi code ghi dữ liệu lần đầu.

---

## Cách tạo Collection XP_user trên Firebase Console

### Cách 1: Tự động (Khuyến nghị)
Collection sẽ **tự động được tạo** khi:
- Người dùng hoàn thành bài tập/chạy bộ/thiền lần đầu
- Code gọi `xpService.addXP()` và tạo document đầu tiên

**Không cần tạo thủ công!** Firestore tự động tạo collection khi có document đầu tiên.

### Cách 2: Tạo thủ công (Nếu muốn xem cấu trúc trước)

1. **Truy cập Firebase Console:**
   - Vào https://console.firebase.google.com
   - Chọn project của bạn

2. **Vào Firestore Database:**
   - Click vào "Firestore Database" ở menu bên trái

3. **Tạo Collection:**
   - Click nút "Start collection" (nếu chưa có collection nào)
   - Hoặc click "Add collection" nếu đã có collection

4. **Nhập thông tin:**
   - **Collection ID:** `XP_user`
   - Click "Next"

5. **Tạo Document mẫu:**
   - **Document ID:** `XP_truc5911` (hoặc `XP_{username}` của bạn)
   - **Fields:**
     ```
     xp (number): 0
     userId (string): "pg0iTC9yr2hGkE4QcnO5a32Ynx62" (uid của bạn)
     username (string): "truc5911"
     createdAt (timestamp): [chọn "timestamp" và để Firebase tự điền]
     updatedAt (timestamp): [chọn "timestamp" và để Firebase tự điền]
     ```
   - Click "Save"

---

## Cấu trúc Collection XP_user

### Collection: `XP_user`

### Document ID Format: `XP_{username}`
- Ví dụ: `XP_truc5911`, `XP_nguyenvana`

### Document Structure:
```json
{
  "xp": 150,                    // Số điểm XP hiện tại (number)
  "userId": "pg0iTC9yr2hGkE4QcnO5a32Ynx62",  // Firebase Auth UID (string)
  "username": "truc5911",      // Username của người dùng (string)
  "createdAt": "Timestamp",    // Thời gian tạo (timestamp)
  "updatedAt": "Timestamp"     // Thời gian cập nhật cuối (timestamp)
}
```

---

## Firestore Security Rules

Đã được thêm vào `firestore.rules`:

```javascript
// XP_user collection - users can read/write their own XP data
match /XP_user/{xpDocId} {
  // Users can read/write their own XP
  // Admins can read/write all
  allow read: if isAuthenticated() && (isOwner() || isAdmin());
  allow create: if isAuthenticated() && (isSelf(getUsernameFromDocId()) || isAdmin());
  allow update: if isAuthenticated() && (isOwner() || isAdmin());
  allow delete: if isAdmin();
}
```

**Quyền truy cập:**
- ✅ Người dùng có thể đọc/ghi XP của chính họ
- ✅ Admin có thể đọc/ghi tất cả XP
- ❌ Người dùng không thể xóa XP của mình (chỉ admin)

---

## Kiểm tra Collection đã được tạo

1. Vào Firebase Console → Firestore Database
2. Tìm collection `XP_user` trong danh sách
3. Kiểm tra document `XP_{username}` của bạn
4. Xem field `xp` có giá trị đúng không

---

## Lưu ý quan trọng

- **Không cần tạo thủ công:** Collection sẽ tự động được tạo khi code chạy
- **Document ID phải đúng format:** `XP_{username}` (ví dụ: `XP_truc5911`)
- **Mỗi user có 1 document:** Mỗi người dùng chỉ có 1 document trong collection này
- **XP được cập nhật real-time:** Khi XP thay đổi, PersonalInfo sẽ tự động cập nhật

---

## Troubleshooting

### Collection không xuất hiện?
- Đảm bảo đã hoàn thành ít nhất 1 bài tập/chạy bộ/thiền
- Kiểm tra console log xem có lỗi không
- Kiểm tra Firestore rules đã được deploy chưa

### XP không tăng?
- Kiểm tra document `XP_{username}` có tồn tại không
- Kiểm tra field `xp` có được cập nhật không
- Kiểm tra console log để xem có lỗi gì không

