# 🐳 Hướng dẫn Docker Setup

## ❌ Lỗi MySQL Connection trong Docker

Nếu bạn gặp lỗi:
```
MySQL connection FAILED: Error: connect ECONNREFUSED 127.0.0.1:3306
```

Điều này xảy ra vì:
- Node.js đang chạy trong Docker container
- MySQL đang chạy trên máy host (hoặc container khác)
- Trong Docker, `127.0.0.1` luôn chỉ container hiện tại, không phải máy host

## ✅ Giải pháp

### Cách 1: Sử dụng Docker Compose (Khuyến nghị) 🎯

Sử dụng `docker-compose.yml` để chạy cả MySQL và Node.js trong cùng Docker network.

#### Bước 1: Tạo file `.env` trong thư mục `backend/`

```bash
# Database Configuration
DB_HOST=db
DB_PORT=3306
DB_USER=root
DB_PASSWORD=root123456
DB_NAME=tzone_app

# Server Configuration
PORT=5175
NODE_ENV=production

# CORS
ALLOWED_ORIGINS=http://localhost:5173

# Admin (optional)
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=admin123
ADMIN_FULL_NAME=Administrator
ADMIN_USERNAME=admin
```

#### Bước 2: Chạy với Docker Compose

```bash
cd backend
docker-compose up -d
```

Hoặc build lại:

```bash
docker-compose up -d --build
```

#### Bước 3: Kiểm tra logs

```bash
# Xem logs của tất cả services
docker-compose logs -f

# Xem logs của app
docker-compose logs -f app

# Xem logs của database
docker-compose logs -f db
```

#### Bước 4: Dừng services

```bash
docker-compose down

# Xóa cả volumes (dữ liệu database)
docker-compose down -v
```

### Cách 2: MySQL trên Host, Node.js trong Docker

Nếu MySQL đang chạy trên máy host và bạn muốn Node.js chạy trong Docker:

#### Bước 1: Tạo file `.env`

```bash
# Database Configuration - dùng host.docker.internal
DB_HOST=host.docker.internal
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=tzone_app

# Server Configuration
PORT=5175
NODE_ENV=production
```

#### Bước 2: Build và chạy container

```bash
cd backend

# Build image
docker build -t tzone-backend .

# Chạy container với .env
docker run -d \
  --name tzone-backend \
  --env-file .env \
  -p 5175:5175 \
  tzone-backend
```

#### Lưu ý:

- **Windows/macOS**: `host.docker.internal` hoạt động tự động
- **Linux**: Cần thêm flag `--add-host=host.docker.internal:host-gateway`:

```bash
docker run -d \
  --name tzone-backend \
  --add-host=host.docker.internal:host-gateway \
  --env-file .env \
  -p 5175:5175 \
  tzone-backend
```

### Cách 3: Chạy MySQL trong Docker riêng

Nếu bạn muốn chạy MySQL trong Docker nhưng không dùng docker-compose:

#### Bước 1: Chạy MySQL container

```bash
docker run -d \
  --name tzone-mysql \
  -e MYSQL_ROOT_PASSWORD=root123456 \
  -e MYSQL_DATABASE=tzone_app \
  -p 3306:3306 \
  mysql:8.0
```

#### Bước 2: Tạo network và kết nối containers

```bash
# Tạo network
docker network create tzone-network

# Kết nối MySQL vào network
docker network connect tzone-network tzone-mysql

# Chạy app container với network
docker run -d \
  --name tzone-backend \
  --network tzone-network \
  --env-file .env \
  -e DB_HOST=tzone-mysql \
  -p 5175:5175 \
  tzone-backend
```

## 🔍 Troubleshooting

### Lỗi: ECONNREFUSED 127.0.0.1:3306

**Nguyên nhân**: Container đang cố kết nối đến `127.0.0.1` (chính nó) thay vì MySQL

**Giải pháp**:
- Nếu dùng docker-compose: Đảm bảo `DB_HOST=db` (tên service)
- Nếu MySQL trên host: Dùng `DB_HOST=host.docker.internal`
- Nếu MySQL container riêng: Dùng tên container hoặc IP của network

### Lỗi: ER_ACCESS_DENIED_ERROR

**Nguyên nhân**: Username/password sai

**Giải pháp**:
1. Kiểm tra lại `DB_USER` và `DB_PASSWORD` trong `.env`
2. Đảm bảo MySQL user có quyền truy cập database

### Lỗi: ER_BAD_DB_ERROR

**Nguyên nhân**: Database chưa được tạo

**Giải pháp**:
1. Tạo database trong MySQL:
```sql
CREATE DATABASE tzone_app;
```
2. Hoặc dùng docker-compose (tự động tạo database)

### Container không start

**Kiểm tra**:
```bash
# Xem logs
docker logs tzone-backend

# Kiểm tra container status
docker ps -a

# Kiểm tra network
docker network ls
docker network inspect tzone-network
```

### Database chưa có tables

**Giải pháp**:
1. Copy schema SQL vào container MySQL:
```bash
docker cp backend/database/schema.sql tzone-mysql:/tmp/schema.sql
docker exec -it tzone-mysql mysql -u root -p tzone_app < /tmp/schema.sql
```

2. Hoặc mount volume trong docker-compose:
```yaml
volumes:
  - ./database/schema.sql:/docker-entrypoint-initdb.d/init.sql
```

## 📝 Checklist

- [ ] Đã tạo file `.env` với đúng cấu hình
- [ ] `DB_HOST` đúng:
  - `db` nếu dùng docker-compose
  - `host.docker.internal` nếu MySQL trên host
  - Tên container nếu MySQL container riêng
- [ ] MySQL đang chạy và accessible
- [ ] Database đã được tạo
- [ ] Tables đã được tạo (nếu cần)
- [ ] Port không bị conflict

## 🚀 Quick Start

```bash
# 1. Clone và vào thư mục backend
cd backend

# 2. Tạo .env file (hoặc copy từ .env.example)
cp .env.example .env
# Chỉnh sửa .env với thông tin của bạn

# 3. Chạy với docker-compose
docker-compose up -d

# 4. Kiểm tra logs
docker-compose logs -f app

# 5. Test API
curl http://localhost:5175/health
```

## 📚 Tài liệu tham khảo

- [Docker Compose Documentation](https://docs.docker.com/compose/)
- [Docker Networking](https://docs.docker.com/network/)
- [MySQL Docker Image](https://hub.docker.com/_/mysql)

