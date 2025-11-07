# Cloudinary Setup Guide

## Đã hoàn thành

✅ Backend Cloudinary config đã được cập nhật để sử dụng environment variables
✅ Frontend Cloudinary service đã được tạo với các functions upload
✅ MediaLibrary component đã được tích hợp upload file
✅ PersonalInfo component đã được tích hợp upload avatar/cover
✅ Backend API routes cho Cloudinary (delete, signature)

## Cấu hình Cloudinary

### 1. Backend Configuration

Tạo file `.env` trong thư mục `backend/` với nội dung:

```env
CLOUDINARY_URL=cloudinary://213866779385455:LDKstzFmC-S7C-wnPaEt7b8ApFo@dkzirn7jd
```

Hoặc sử dụng các biến riêng lẻ:

```env
CLOUDINARY_CLOUD_NAME=dkzirn7jd
CLOUDINARY_API_KEY=213866779385455
CLOUDINARY_API_SECRET=LDKstzFmC-S7C-wnPaEt7b8ApFo
```

### 2. Frontend Configuration

Tạo file `.env` trong thư mục `t-zone/` với nội dung:

```env
VITE_CLOUDINARY_CLOUD_NAME=dkzirn7jd
VITE_CLOUDINARY_UPLOAD_PRESET=tzone_unsigned
```

### 3. Tạo Upload Preset trong Cloudinary Dashboard

**Bước 1:** Truy cập Cloudinary Dashboard
- Link: https://console.cloudinary.com/
- Đăng nhập vào tài khoản của bạn

**Bước 2:** Tạo Upload Preset
1. Vào **Settings** > **Upload**
2. Scroll xuống phần **Upload presets**
3. Click **Add upload preset**
4. Đặt tên: `tzone_unsigned`
5. Chọn **Signing mode: Unsigned**
6. Cấu hình các settings:
   - **Folder:** `tzone_uploads` (optional)
   - **Use filename:** Enabled
   - **Unique filename:** Enabled
   - **Overwrite:** Enabled (nếu muốn ghi đè file cũ)
7. Click **Save**

**Bước 3:** Cấu hình Resource Types (nếu cần)
- Cho phép upload: Images, Videos, Raw files
- Giới hạn kích thước file (optional)

## Sử dụng

### Upload Avatar/Cover (PersonalInfo)

1. Vào trang **Personal Info**
2. Click icon camera trên avatar hoặc cover
3. Chọn file ảnh (max 5MB cho avatar, 10MB cho cover)
4. File sẽ tự động upload lên Cloudinary và cập nhật URL

### Upload Media (MediaLibrary)

1. Vào **Admin Panel** > **Media Library**
2. Click **➕ Thêm Media**
3. Chọn file hoặc nhập URL
4. Điền thông tin (tiêu đề, mô tả, tags, category)
5. Click **💾 Lưu Media**
6. File sẽ được upload lên Cloudinary và lưu vào database

## API Endpoints

### Delete from Cloudinary
```
POST /api/cloudinary/delete
Authorization: Bearer <token>
Body: { "publicId": "folder/public_id" }
```

### Get Upload Signature (optional)
```
POST /api/cloudinary/signature
Authorization: Bearer <token>
Body: { "timestamp": 1234567890, "folder": "optional", "publicId": "optional" }
```

## Folder Structure trong Cloudinary

- `tzone_uploads/images/` - Images chung
- `tzone_uploads/videos/` - Videos chung
- `tzone_uploads/media/{category}/` - Media theo category
- `user_uploads/{userId}/avatar/` - Avatar của user
- `user_uploads/{userId}/cover/` - Cover của user

## Lưu ý

1. **Upload Preset phải được tạo trước** khi sử dụng frontend upload
2. **File size limits:** 
   - Avatar: 5MB
   - Cover: 10MB
   - Media: Tùy theo cấu hình Cloudinary
3. **File types được hỗ trợ:**
   - Images: jpg, png, gif, webp, etc.
   - Videos: mp4, webm, mov, etc.
   - Audio: mp3, wav, etc.
4. **Security:** Upload preset nên được set là "Unsigned" cho frontend uploads, nhưng có thể thêm validation trong Cloudinary settings

## Troubleshooting

### Lỗi "Upload preset not found"
- Kiểm tra tên upload preset trong `.env` có đúng không
- Đảm bảo upload preset đã được tạo trong Cloudinary Dashboard

### Lỗi "Invalid API credentials"
- Kiểm tra `CLOUDINARY_URL` hoặc các biến riêng lẻ trong backend `.env`
- Đảm bảo API key và secret đúng

### File upload bị lỗi
- Kiểm tra kích thước file có vượt quá giới hạn không
- Kiểm tra file type có được hỗ trợ không
- Kiểm tra network connection

