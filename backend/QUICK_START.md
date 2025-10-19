# 🚀 Quick Start Guide - T-Zone Admin Dashboard

## 📋 Yêu cầu

- Node.js >= 16.x
- MySQL >= 8.0
- Firebase Account
- npm hoặc yarn

---

## ⚡ Setup nhanh (5 phút)

### 1. Clone và Install

```bash
# Clone repository
git clone <your-repo-url>
cd webapp

# Install dependencies
cd t-zone
npm install

cd ../backend
npm install
```

### 2. Cấu hình Firebase

**a) Lấy Service Account Key:**
1. Vào [Firebase Console](https://console.firebase.google.com/)
2. Chọn project: `tzone-0273`
3. ⚙️ Project Settings → Service Accounts
4. Generate new private key
5. Lưu file vào: `backend/serviceAccountKey.json`

**b) Cấu hình Frontend:**

File `t-zone/src/lib/firebase.ts` đã được config sẵn:
```typescript
const config = {
  apiKey: 'AIzaSyBy4Cq0dytQ9Q6KCk3PwHqDtp5Y7QlHy3k',
  authDomain: 'tzone-0273.firebaseapp.com',
  projectId: 'tzone-0273',
  // ...
}
```

### 3. Setup MySQL

**a) Tạo Database:**
```bash
mysql -u root -p < backend/database/schema.sql
```

Hoặc chạy từng bước:
```sql
CREATE DATABASE tzone_db;
USE tzone_db;
SOURCE backend/database/schema.sql;
```

**b) Cấu hình Connection:**

Tạo file `backend/.env`:
```env
# MySQL
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=tzone_db

# Firebase
FIREBASE_PROJECT_ID=tzone-0273

# Server
PORT=3001
NODE_ENV=development
```

### 4. Seed dữ liệu mẫu vào Firebase

```bash
cd backend
node scripts/seed-firebase-data.js seed
```

Output:
```
🚀 Starting Firebase seed process...

📝 Seeding exercises...
✅ Seeded 5 items to exercises

📝 Seeding challenges...
✅ Seeded 3 items to challenges

📝 Seeding achievements...
✅ Seeded 5 items to achievements

📝 Seeding guides...
✅ Seeded 3 items to guides

📝 Seeding media_library...
✅ Seeded 3 items to media_library

📝 Seeding run_activities...
✅ Seeded 2 items to run_activities

📝 Seeding admin_notifications...
✅ Seeded 2 items to admin_notifications

📝 Seeding support_tickets...
✅ Seeded 2 items to support_tickets

🎉 All data seeded successfully!
```

### 5. Tạo Admin User

**Option A: Dùng script có sẵn**
```bash
cd backend
node create-admin-separate.js
```

Nhập thông tin:
```
Username: admin
Password: admin123
Email: admin@tzone.com
Full Name: Admin T-Zone
```

**Option B: Manual qua Firebase Console**
1. Vào Firebase Console → Authentication
2. Add user với email: admin@tzone.com
3. Copy UID
4. Vào Firestore → Collection `admin` → Add document với ID = username:
```json
{
  "uid": "firebase-uid-here",
  "email": "admin@tzone.com",
  "fullName": "Admin T-Zone",
  "role": "admin",
  "createdAt": "2024-10-16T00:00:00Z"
}
```

### 6. Chạy ứng dụng

**Terminal 1 - Frontend:**
```bash
cd t-zone
npm run dev
```

**Terminal 2 - Backend (optional):**
```bash
cd backend
npm run dev
```

**Truy cập:**
- Frontend: http://localhost:5173
- Admin Login: http://localhost:5173/admin/login
- Backend API: http://localhost:3001

---

## 🎯 Đăng nhập Admin

1. Truy cập: http://localhost:5173/admin/login
2. Đăng nhập:
   - Username: `admin`
   - Password: `admin123`
3. Explore Admin Dashboard! 🎉

---

## 📊 Các trang Admin có sẵn

✅ **Dashboard** (`/admin`) - Tổng quan
✅ **Users** (`/admin/users`) - Quản lý người dùng
✅ **Exercises** (`/admin/exercises`) - Thư viện bài tập
✅ **Activities** (`/admin/activities`) - Hoạt động chạy bộ
✅ **Challenges** (`/admin/challenges`) - Thử thách
✅ **Achievements** (`/admin/achievements`) - Thành tích
✅ **Ranking** (`/admin/ranking`) - Bảng xếp hạng
✅ **Guide** (`/admin/guide`) - Hướng dẫn
✅ **Media** (`/admin/media`) - Thư viện Media
✅ **Notifications** (`/admin/notifications`) - Thông báo
✅ **Support** (`/admin/support`) - Hỗ trợ
✅ **Reports** (`/admin/reports`) - Báo cáo
✅ **Settings** (`/admin/settings`) - Cài đặt

---

## 🔧 Commands hữu ích

### Firebase Seed Data

```bash
# Seed dữ liệu mẫu
node backend/scripts/seed-firebase-data.js seed

# Xóa toàn bộ data
node backend/scripts/seed-firebase-data.js clear

# Reset (xóa + seed lại)
node backend/scripts/seed-firebase-data.js reset
```

### Build Production

```bash
# Build frontend
cd t-zone
npm run build

# Build backend
cd backend
npm run build
```

### Database

```bash
# Backup database
mysqldump -u root -p tzone_db > backup.sql

# Restore database
mysql -u root -p tzone_db < backup.sql

# Reset database
mysql -u root -p tzone_db < backend/database/schema.sql
```

---

## 🐛 Troubleshooting

### Lỗi: "Firebase not initialized"
```bash
# Kiểm tra file serviceAccountKey.json
ls backend/serviceAccountKey.json

# Nếu không có, download lại từ Firebase Console
```

### Lỗi: "Cannot connect to MySQL"
```sql
-- Kiểm tra MySQL running
sudo service mysql status

-- Test connection
mysql -u root -p
```

### Lỗi: "Admin user not found"
```bash
# Tạo lại admin user
cd backend
node create-admin-separate.js
```

### Port đã được sử dụng
```bash
# Frontend (default 5173)
# Edit t-zone/vite.config.ts
server: {
  port: 3000  // Change port
}

# Backend (default 3001)
# Edit backend/.env
PORT=4000
```

---

## 📚 Next Steps

1. ✅ Hoàn thành Quick Start
2. 📖 Đọc [FIREBASE_MYSQL_INTEGRATION.md](./FIREBASE_MYSQL_INTEGRATION.md)
3. 🔧 Custom giao diện theo nhu cầu
4. 🚀 Deploy lên production

---

## 🆘 Support

- **Documentation**: Xem các file `.md` trong thư mục `backend/`
- **Firebase Docs**: https://firebase.google.com/docs
- **Issues**: Tạo issue trên GitHub repository

---

## ✨ Features

### Đã hoàn thành ✅
- Full CRUD trên tất cả trang admin
- Firebase Firestore integration
- MySQL schema ready
- Seed data scripts
- Role-based access control (User/Admin)
- Responsive UI (Desktop + Mobile)
- Real-time data loading

### Có thể mở rộng 🚧
- MySQL sync với Firebase (via Cloud Functions)
- File upload to Firebase Storage
- Map integration cho Running activities
- Export reports (PDF/CSV)
- Email notifications
- Advanced analytics

---

**🎉 Chúc bạn thành công!**

Nếu gặp vấn đề, hãy kiểm tra:
1. Các file `.env` đã config đúng
2. Firebase serviceAccountKey.json tồn tại
3. MySQL database đã được tạo
4. Admin user đã được tạo trong collection `admin`

