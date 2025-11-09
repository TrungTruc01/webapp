# 🔧 Hướng dẫn cấu hình Environment Variables

## Kết nối Frontend với Backend trên Render

Để frontend có thể kết nối với backend API trên Render, bạn cần tạo file `.env` trong thư mục `t-zone/`.

### Bước 1: Tạo file .env

Tạo file `.env` trong thư mục `t-zone/` với nội dung sau:

```bash
# Backend API Base URL
# Sử dụng backend trên Render cho production
VITE_API_BASE=https://tzone-backend.onrender.com
```

**Lưu ý**: Thay `https://tzone-backend.onrender.com` bằng URL backend thực tế của bạn trên Render.

### Bước 2: Kiểm tra URL Backend trên Render

1. Đăng nhập vào [Render Dashboard](https://dashboard.render.com)
2. Vào Web Service backend của bạn
3. Copy URL từ phần "Service URL" (ví dụ: `https://tzone-backend.onrender.com`)
4. Dán URL này vào file `.env` như trên

### Bước 3: Development vs Production

#### Cho Development (localhost):
```bash
VITE_API_BASE=http://localhost:5175
```

#### Cho Production (Render):
```bash
VITE_API_BASE=https://tzone-backend.onrender.com
```

### Bước 4: Restart Development Server

Sau khi tạo/cập nhật file `.env`, bạn cần restart development server:

```bash
npm run dev
```

### Các biến môi trường được sử dụng

- `VITE_API_BASE`: URL base của backend API (bắt buộc cho production)
- `VITE_API_URL`: URL API (fallback, không khuyến nghị)
- `VITE_CLOUDINARY_CLOUD_NAME`: Cloudinary cloud name (nếu cần)

### Kiểm tra cấu hình

Sau khi cấu hình, mở Developer Console trong browser và kiểm tra:
- Các API calls sẽ gửi đến URL backend trên Render
- Không còn lỗi CORS nếu backend đã cấu hình CORS đúng

### Troubleshooting

#### Lỗi: API calls vẫn gửi đến localhost
- Kiểm tra file `.env` có đúng tên và vị trí không (phải ở `t-zone/.env`)
- Restart development server
- Xóa cache: `rm -rf node_modules/.vite`

#### Lỗi: CORS
- Đảm bảo backend trên Render đã cấu hình ALLOWED_ORIGINS đúng với domain frontend
- Xem file `RENDER_DEPLOYMENT.md` để biết cách cấu hình CORS

#### Lỗi: API_BASE not configured
- Kiểm tra file `.env` có biến `VITE_API_BASE` không
- Đảm bảo giá trị không có khoảng trắng thừa

