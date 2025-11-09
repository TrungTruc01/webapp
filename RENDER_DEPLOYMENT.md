# 🚀 Hướng dẫn Deploy lên Render

> 💡 **Lưu ý**: Nếu bạn đang gặp lỗi MySQL trong Docker, xem file [DOCKER_SETUP.md](./DOCKER_SETUP.md)

## ❌ Lỗi MySQL Connection trên Render

Nếu bạn gặp lỗi:
```
MySQL connection FAILED: Error: connect ECONNREFUSED 127.0.0.1:3306
```

Điều này có nghĩa là ứng dụng đang cố kết nối đến `localhost` thay vì database của Render.

## ✅ Giải pháp: Cấu hình Environment Variables trên Render

### Bước 1: Tạo MySQL Database trên Render

1. Đăng nhập vào [Render Dashboard](https://dashboard.render.com)
2. Click **"New +"** → **"PostgreSQL"** hoặc **"MySQL"** (tùy theo service bạn chọn)
3. Đặt tên database (ví dụ: `tzone-db`)
4. Chọn plan (Free tier có sẵn)
5. Chọn region gần bạn nhất
6. Click **"Create Database"**

### Bước 2: Lấy thông tin kết nối Database

Sau khi database được tạo:

1. Vào trang database service của bạn
2. Tìm phần **"Connections"** hoặc **"Internal Database URL"**
3. Render sẽ hiển thị connection string dạng:
   ```
   mysql://user:password@hostname:port/database
   ```
   hoặc các thông tin riêng lẻ:
   - **Internal Host**: `dpg-xxxxx-a.oregon-postgres.render.com` (ví dụ)
   - **Port**: `3306` (hoặc port khác)
   - **Database Name**: `tzone_app` (hoặc tên bạn đặt)
   - **User**: `tzone_user` (hoặc user Render tạo)
   - **Password**: (password được Render tạo)

### Bước 3: Cấu hình Environment Variables cho Web Service

1. Vào **Web Service** của bạn trên Render
2. Click vào tab **"Environment"**
3. Thêm các biến môi trường sau:

#### Cách 1: Sử dụng Railway MySQL (Đã cấu hình sẵn)

Thêm các biến môi trường sau vào Render Dashboard:

```bash
# Database Configuration - Railway MySQL
DB_HOST=mainline.proxy.rlwy.net
DB_PORT=40027
DB_USER=root
DB_PASSWORD=QscNpKoJMzeGTurWgiXoTlavGNuAbabL
DB_NAME=tzone_app

# Server Configuration
PORT=10000
NODE_ENV=production

# CORS (thay bằng domain của bạn trên Render)
ALLOWED_ORIGINS=https://your-app-name.onrender.com
```

**Hoặc sử dụng DATABASE_URL:**
```bash
DATABASE_URL=mysql://root:QscNpKoJMzeGTurWgiXoTlavGNuAbabL@mainline.proxy.rlwy.net:40027/railway
PORT=10000
NODE_ENV=production
ALLOWED_ORIGINS=https://your-app-name.onrender.com
```

> 💡 **Lưu ý**: Database schema `tzone_app` đã được tạo sẵn trên Railway. Nếu dùng DATABASE_URL với database `railway`, cần chuyển sang `tzone_app` sau khi kết nối.

#### Cách 2: Sử dụng Render MySQL Database

Nếu muốn dùng MySQL database trên Render:

```bash
# Database Configuration
DB_HOST=<Internal Host từ database service>
DB_PORT=3306
DB_USER=<User từ database service>
DB_PASSWORD=<Password từ database service>
DB_NAME=<Database name từ database service>

# Server Configuration
PORT=10000
NODE_ENV=production

# CORS (thay bằng domain của bạn trên Render)
ALLOWED_ORIGINS=https://your-app-name.onrender.com
```

#### Ví dụ cụ thể với Railway MySQL:

**Với các biến riêng lẻ (Khuyến nghị):**
```bash
DB_HOST=mainline.proxy.rlwy.net
DB_PORT=40027
DB_USER=root
DB_PASSWORD=QscNpKoJMzeGTurWgiXoTlavGNuAbabL
DB_NAME=tzone_app
PORT=10000
NODE_ENV=production
ALLOWED_ORIGINS=https://tzone-backend.onrender.com
```

**Với DATABASE_URL:**
```bash
DATABASE_URL=mysql://root:QscNpKoJMzeGTurWgiXoTlavGNuAbabL@mainline.proxy.rlwy.net:40027/railway
PORT=10000
NODE_ENV=production
ALLOWED_ORIGINS=https://tzone-backend.onrender.com
```

> ⚠️ **Lưu ý**: Nếu dùng DATABASE_URL với database `railway`, ứng dụng sẽ cần tạo database `tzone_app` hoặc chuyển sang dùng database `tzone_app` đã có sẵn.

> 💡 **Lưu ý**: Code đã hỗ trợ cả hai cách. Nếu có `DATABASE_URL`, nó sẽ được ưu tiên sử dụng.

### Bước 4: Lưu ý quan trọng

#### ⚠️ Internal vs External Database URL

- **Internal Database URL**: Dùng khi web service và database cùng trong Render
  - Format: `mysql://user:password@internal-host:port/database`
  - Host thường là: `dpg-xxxxx-a.oregon-postgres.render.com`
  
- **External Database URL**: Chỉ dùng khi kết nối từ bên ngoài Render
  - Format: `mysql://user:password@external-host:port/database`
  - Host thường là: `dpg-xxxxx-a.oregon-postgres.render.com` (có thể khác)

#### 🔒 SSL Connection

Code đã được cấu hình để tự động bật SSL cho production. Không cần thêm cấu hình gì.

### Bước 5: Deploy lại

1. Sau khi thêm environment variables, Render sẽ tự động deploy lại
2. Hoặc bạn có thể click **"Manual Deploy"** → **"Deploy latest commit"**
3. Kiểm tra logs để xem kết nối database có thành công không

### Bước 6: Kiểm tra Logs

Sau khi deploy, kiểm tra logs để xác nhận:

```
✅ MySQL connection OK
Database config: host=dpg-xxxxx-a.oregon-postgres.render.com, port=3306, database=tzone_app, user=tzone_user
```

Nếu vẫn thấy lỗi, logs sẽ hiển thị:
```
❌ MySQL connection FAILED: ...
Connection details: host=..., port=..., database=..., user=...
💡 Tip: Make sure DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, and DB_NAME are set correctly
```

## 🔍 Troubleshooting

### Lỗi: ECONNREFUSED 127.0.0.1:3306

**Nguyên nhân**: Environment variables chưa được set hoặc đang dùng giá trị mặc định

**Giải pháp**:
1. Kiểm tra lại tất cả environment variables trong Render dashboard
2. Đảm bảo `DB_HOST` không phải là `127.0.0.1` hoặc `localhost`
3. Sử dụng **Internal Database URL** từ database service

### Lỗi: ER_ACCESS_DENIED_ERROR

**Nguyên nhân**: Username hoặc password sai

**Giải pháp**:
1. Kiểm tra lại `DB_USER` và `DB_PASSWORD`
2. Đảm bảo không có khoảng trắng thừa
3. Reset password trong database service nếu cần

### Lỗi: ER_BAD_DB_ERROR

**Nguyên nhân**: Database name sai hoặc database chưa được tạo

**Giải pháp**:
1. Kiểm tra `DB_NAME` có đúng với tên database trên Render không
2. Tạo database nếu chưa có

### Database chưa có tables

**Giải pháp**:
1. Chạy migration script để tạo tables
2. Hoặc import schema SQL vào database trên Render

## 📝 Checklist trước khi deploy

- [ ] Đã tạo MySQL/PostgreSQL database trên Render
- [ ] Đã lấy được Internal Database URL hoặc connection details
- [ ] Đã thêm tất cả environment variables vào Web Service
- [ ] `DB_HOST` không phải là `localhost` hoặc `127.0.0.1`
- [ ] `NODE_ENV=production`
- [ ] `PORT=10000` (hoặc port Render cung cấp)
- [ ] `ALLOWED_ORIGINS` đã được set đúng domain
- [ ] Database đã có schema/tables cần thiết

## 🔗 Tài liệu tham khảo

- [Render Database Documentation](https://render.com/docs/databases)
- [Render Environment Variables](https://render.com/docs/environment-variables)

