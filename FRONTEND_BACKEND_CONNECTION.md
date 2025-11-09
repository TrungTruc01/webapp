# 🔗 Hướng dẫn kết nối Frontend với Backend trên Render

Tài liệu này hướng dẫn cách cấu hình frontend để kết nối với backend API đã được deploy trên Render.

## ✅ Đã hoàn thành

1. ✅ Đã thêm `VITE_API_BASE` vào file `.env` trong thư mục `t-zone/`
2. ✅ Đã cập nhật backend để sử dụng biến môi trường `ALLOWED_ORIGINS`
3. ✅ Đã cập nhật `meditationStatsService.ts` để sử dụng `VITE_API_BASE`
4. ✅ Đã tạo file hướng dẫn `t-zone/ENV_SETUP.md`

## 📋 Các bước cấu hình

### Bước 1: Kiểm tra file .env

File `.env` trong thư mục `t-zone/` đã được tạo với nội dung:

```bash
VITE_API_BASE=https://tzone-backend.onrender.com
```

**Lưu ý**: Nếu URL backend của bạn khác, hãy cập nhật giá trị này.

### Bước 2: Cấu hình CORS trên Render

Trên Render Dashboard, vào Web Service backend của bạn và thêm/cập nhật biến môi trường:

```bash
ALLOWED_ORIGINS=https://tzone-0273.web.app,https://tzone-0273.firebaseapp.com
```

**Hoặc** nếu bạn có domain frontend khác:

```bash
ALLOWED_ORIGINS=https://your-frontend-domain.com
```

**Lưu ý**: 
- Có thể thêm nhiều origins, phân cách bằng dấu phẩy
- Backend sẽ tự động merge với các localhost origins cho development

### Bước 3: Restart Services

1. **Frontend**: Restart development server nếu đang chạy local
   ```bash
   cd t-zone
   npm run dev
   ```

2. **Backend**: Render sẽ tự động deploy lại khi bạn cập nhật environment variables

### Bước 4: Kiểm tra kết nối

1. Mở Developer Console trong browser
2. Kiểm tra Network tab khi ứng dụng gọi API
3. Các requests sẽ gửi đến: `https://tzone-backend.onrender.com/api/...`

## 🔍 Kiểm tra và Troubleshooting

### Kiểm tra file .env

```bash
cd t-zone
cat .env  # Linux/Mac
type .env # Windows
```

Đảm bảo có dòng:
```
VITE_API_BASE=https://tzone-backend.onrender.com
```

### Kiểm tra CORS trên Render

1. Vào Render Dashboard → Web Service backend
2. Tab "Environment"
3. Kiểm tra biến `ALLOWED_ORIGINS` đã được set chưa

### Lỗi thường gặp

#### ❌ Lỗi: API calls vẫn gửi đến localhost

**Nguyên nhân**: File `.env` chưa được load hoặc dev server chưa restart

**Giải pháp**:
1. Kiểm tra file `.env` có đúng vị trí (`t-zone/.env`)
2. Restart dev server: `npm run dev`
3. Xóa cache: `rm -rf node_modules/.vite` (hoặc `Remove-Item -Recurse -Force node_modules\.vite` trên Windows)

#### ❌ Lỗi: CORS policy blocked

**Nguyên nhân**: Backend chưa cấu hình CORS đúng

**Giải pháp**:
1. Kiểm tra `ALLOWED_ORIGINS` trên Render Dashboard
2. Đảm bảo domain frontend được thêm vào `ALLOWED_ORIGINS`
3. Deploy lại backend sau khi cập nhật environment variables

#### ❌ Lỗi: API_BASE not configured

**Nguyên nhân**: Biến `VITE_API_BASE` chưa được set

**Giải pháp**:
1. Kiểm tra file `.env` có biến `VITE_API_BASE` không
2. Đảm bảo không có khoảng trắng thừa
3. Restart dev server

## 📝 Cấu trúc file

```
webapp/
├── t-zone/
│   ├── .env                    # Environment variables (đã tạo)
│   ├── env.template           # Template file
│   ├── ENV_SETUP.md          # Hướng dẫn chi tiết
│   └── src/
│       └── services/
│           └── meditationStatsService.ts  # Đã cập nhật
└── backend/
    └── src/
        └── app.ts              # Đã cập nhật CORS
```

## 🚀 Production Deployment

Khi deploy frontend lên hosting (Firebase Hosting, Vercel, etc.):

1. **Build frontend**:
   ```bash
   cd t-zone
   npm run build
   ```

2. **File `.env` sẽ không được include trong build**
   - Với Vite, các biến `VITE_*` sẽ được embed vào code khi build
   - Đảm bảo file `.env` có `VITE_API_BASE` trước khi build

3. **Với Firebase Hosting**:
   - Build sẽ tự động sử dụng `VITE_API_BASE` từ `.env`
   - Hoặc set environment variables trong Firebase Console

4. **Với Vercel/Netlify**:
   - Thêm `VITE_API_BASE` vào Environment Variables trong dashboard
   - Giá trị: `https://tzone-backend.onrender.com`

## 📚 Tài liệu tham khảo

- [Vite Environment Variables](https://vitejs.dev/guide/env-and-mode.html)
- [Render Environment Variables](https://render.com/docs/environment-variables)
- File `t-zone/ENV_SETUP.md` - Hướng dẫn chi tiết về environment variables
- File `RENDER_DEPLOYMENT.md` - Hướng dẫn deploy backend lên Render

## ✅ Checklist

- [x] File `.env` đã được tạo với `VITE_API_BASE`
- [x] Backend đã được cập nhật để sử dụng `ALLOWED_ORIGINS`
- [x] `meditationStatsService.ts` đã được cập nhật
- [ ] `ALLOWED_ORIGINS` đã được set trên Render Dashboard
- [ ] Đã test kết nối API từ frontend
- [ ] Đã kiểm tra không có lỗi CORS

