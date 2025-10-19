# 🔄 T-Zone Data Sync Scripts

Các script để kiểm tra và sửa dữ liệu đồng bộ giữa Firebase và MySQL.

## 📋 Danh sách Scripts

### 1. `check-sync-status.js`
Kiểm tra trạng thái đồng bộ dữ liệu giữa Firebase và MySQL.

```bash
node scripts/check-sync-status.js
```

**Chức năng:**
- Đếm số lượng users trong Firebase Auth, MySQL, Firestore
- Kiểm tra dữ liệu thiếu hoặc thừa
- Báo cáo chi tiết trạng thái đồng bộ
- Đưa ra khuyến nghị sửa lỗi

### 2. `sync-missing-data.js`
Tự động sửa dữ liệu người dùng bị thiếu.

```bash
node scripts/sync-missing-data.js
```

**Chức năng:**
- Tìm users thiếu trong MySQL hoặc Firestore
- Tự động tạo dữ liệu thiếu
- Tạo user profile mặc định
- Báo cáo kết quả sửa lỗi

## 🚀 Cài đặt

1. Cài đặt dependencies:
```bash
cd backend/scripts
npm install
```

2. Cấu hình environment variables:
```bash
# Tạo file .env trong thư mục backend
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=tzone_db
```

3. Đảm bảo file `firebase-admin.json` có trong thư mục `backend/`

## 📊 Kết quả mẫu

### Check Sync Status
```
🔍 Kiểm tra trạng thái đồng bộ dữ liệu...

📊 Firebase Auth: 25 users
📊 MySQL: 23 users
📊 Firestore: 24 users

❌ user1@example.com - Thiếu trong MySQL
❌ user2@example.com - Thiếu trong Firestore

📊 BÁO CÁO CHI TIẾT:
══════════════════════════════════════════════════

📈 TỔNG QUAN:
Firebase Auth: 25 users
MySQL: 23 users
Firestore: 24 users

✅ ĐỒNG BỘ:
Hoàn tất: 21 users
Tỷ lệ đồng bộ: 84.0%

❌ THIẾU DỮ LIỆU:
Thiếu trong MySQL: 2 users
Thiếu trong Firestore: 2 users

🎯 KHUYẾN NGHỊ:
• Chạy script sync-missing-data.js để sửa dữ liệu thiếu
```

### Sync Missing Data
```
🔍 Bắt đầu kiểm tra dữ liệu người dùng...

📊 Tìm thấy 25 người dùng trong Firebase Auth

✅ user1@example.com - Đồng bộ hoàn tất
❌ user2@example.com - Thiếu trong MySQL
🔧 Đang sửa dữ liệu MySQL cho user2@example.com...
✅ Đã tạo user user2@example.com trong MySQL
✅ Đã tạo user user2@example.com trong Firestore

📊 TỔNG KẾT:
📈 Tổng số users: 25
✅ Đồng bộ hoàn tất: 25
❌ Thiếu trong MySQL: 0
❌ Thiếu trong Firestore: 0
⚠️ Lỗi: 0
📊 Tỷ lệ đồng bộ: 100.0%
```

## 🔧 Troubleshooting

### Lỗi kết nối MySQL
```
Error: connect ECONNREFUSED 127.0.0.1:3306
```
**Giải pháp:** Kiểm tra MySQL service và cấu hình database.

### Lỗi Firebase Admin
```
Error: Failed to determine project ID
```
**Giải pháp:** Kiểm tra file `firebase-admin.json` và cấu hình Firebase.

### Lỗi quyền truy cập
```
Error: Access denied for user 'root'@'localhost'
```
**Giải pháp:** Kiểm tra username/password MySQL trong file `.env`.

## 📝 Lưu ý

- Chạy script trong môi trường production cần cẩn thận
- Backup dữ liệu trước khi chạy sync-missing-data.js
- Kiểm tra logs để đảm bảo không có lỗi
- Script sẽ tự động tạo user profile mặc định cho users mới

## 🔄 Tự động hóa

Có thể setup cron job để chạy định kỳ:

```bash
# Chạy mỗi ngày lúc 2:00 AM
0 2 * * * cd /path/to/backend/scripts && node sync-missing-data.js
```
