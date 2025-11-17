# Hướng dẫn tải audio từ YouTube và upload lên Supabase Storage

## 📋 Tổng quan

Hệ thống này cho phép:
1. **Tải audio từ YouTube** (thông qua backend)
2. **Upload lên Supabase Storage** (tự động sau khi tải)

## 🏗️ Kiến trúc

```
Frontend (React)
    ↓
Backend API (/api/youtube/download-and-upload)
    ↓
1. Tải audio từ YouTube (yt-dlp)
    ↓
2. Upload lên Supabase Storage
    ↓
Trả về URL công khai
```

## ⚙️ Cài đặt

### 1. Backend Dependencies

```bash
cd backend
npm install @supabase/supabase-js
```

### 2. Cài đặt yt-dlp

**Windows:**
```bash
choco install yt-dlp
# hoặc
pip install yt-dlp
```

**macOS:**
```bash
brew install yt-dlp
```

**Linux:**
```bash
pip install yt-dlp
```

### 3. Cấu hình Environment Variables

Thêm vào `backend/.env`:

```env
# Supabase Configuration (optional - đã có default)
SUPABASE_URL=https://tfeeshbcosiriqskclzh.supabase.co
SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRmZWVzYmhjb3Npcmlxc2tjbHpoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjMyOTYzMTgsImV4cCI6MjA3ODg3MjMxOH0.pUaJfA48kCiNgfK8vr_Tlo9jFwQH60QtfcFqoP2ns3Q
# SUPABASE_SERVICE_ROLE_KEY=your_service_role_key (optional, nếu có)
```

### 4. Tạo Supabase Storage Bucket

1. Đăng nhập vào [Supabase Dashboard](https://supabase.com/dashboard)
2. Vào **Storage** → **Buckets**
3. Tạo bucket mới tên `audio` (hoặc tên khác)
4. Đặt bucket là **Public** để có thể truy cập file từ URL công khai
5. Cấu hình **File size limit**: 50MB (hoặc lớn hơn)
6. **Allowed MIME types**: `audio/*`, `video/*`

**Lưu ý:** Nếu bucket chưa tồn tại, API sẽ tự động tạo (nếu có service role key).

## 🚀 Sử dụng

### Từ Frontend (React)

```typescript
import { downloadAndUploadYouTubeAudio } from './utils/supabaseUpload';

// Trong component
const handleDownloadAndUpload = async () => {
  const youtubeUrl = 'https://www.youtube.com/watch?v=VIDEO_ID';
  
  const result = await downloadAndUploadYouTubeAudio(youtubeUrl, {
    bucketName: 'audio',
    folder: 'meditations',
  });

  if (result.success) {
    console.log('✅ Upload thành công!');
    console.log('URL:', result.url);
    console.log('Title:', result.title);
    console.log('Duration:', result.duration);
  } else {
    console.error('❌ Lỗi:', result.error);
  }
};
```

### Từ Backend (Direct API Call)

```typescript
// POST /api/youtube/download-and-upload
// Headers: Authorization: Bearer <firebase_token>
// Body:
{
  "youtubeUrl": "https://www.youtube.com/watch?v=VIDEO_ID",
  "bucketName": "audio",  // optional, default: 'audio'
  "folder": "meditations" // optional, default: 'meditations'
}

// Response:
{
  "success": true,
  "url": "https://tfeeshbcosiriqskclzh.supabase.co/storage/v1/object/public/audio/meditations/VIDEO_ID_1234567890.mp3",
  "path": "meditations/VIDEO_ID_1234567890.mp3",
  "title": "Video Title",
  "duration": 300,
  "videoId": "VIDEO_ID",
  "message": "Audio downloaded and uploaded successfully"
}
```

### Lấy thông tin video (không tải)

```typescript
import { getYouTubeVideoInfo } from './utils/supabaseUpload';

const info = await getYouTubeVideoInfo('https://www.youtube.com/watch?v=VIDEO_ID');
console.log(info.title, info.duration, info.thumbnail);
```

## 📁 Cấu trúc Files

```
backend/
  src/
    utils/
      supabase.ts          # Supabase utility functions
      youtubeDownloader.ts # YouTube download functions
    routes/
      youtube.routes.ts    # API endpoints
    config/
      env.ts               # Environment config (đã thêm Supabase)

t-zone/
  src/
    utils/
      supabaseUpload.ts    # Frontend utility functions
```

## 🔒 Bảo mật

1. **Authentication**: Tất cả API endpoints yêu cầu Firebase Auth token
2. **RLS Policies**: Cấu hình Row Level Security trong Supabase nếu cần
3. **Service Role Key**: Chỉ dùng trong backend, không expose ra frontend

## ⚠️ Lưu ý

1. **yt-dlp phải được cài đặt** trên server backend
2. **Supabase bucket phải là Public** để có thể truy cập file từ URL
3. **File tạm** sẽ tự động được xóa sau khi upload
4. **YouTube Terms of Service**: Đảm bảo tuân thủ khi tải nội dung

## 🐛 Troubleshooting

### Lỗi: "yt-dlp not found"
- Cài đặt yt-dlp: `pip install yt-dlp` hoặc `brew install yt-dlp`
- Kiểm tra PATH: `which yt-dlp` hoặc `yt-dlp --version`

### Lỗi: "Supabase upload error"
- Kiểm tra bucket đã tồn tại và là Public
- Kiểm tra API key đúng
- Kiểm tra RLS policies nếu có

### Lỗi: "Authentication required"
- Đảm bảo user đã đăng nhập
- Kiểm tra Firebase Auth token hợp lệ

## 📝 Ví dụ sử dụng trong MeditationPlayer

```typescript
// Khi thêm meditation mới từ YouTube URL
const handleAddMeditation = async (youtubeUrl: string) => {
  const result = await downloadAndUploadYouTubeAudio(youtubeUrl, {
    bucketName: 'audio',
    folder: 'meditations',
  });

  if (result.success && result.url) {
    // Lưu meditation với audioUrl từ Supabase
    const meditation = {
      title: result.title,
      audioUrl: result.url, // URL từ Supabase
      youtubeUrl: youtubeUrl,
      duration: result.duration,
    };
    
    // Save to database...
  }
};
```

## 🔄 Frontend vs Backend

**Có thể làm trong frontend không?**

- ❌ **Tải audio từ YouTube**: Không thể (CORS, copyright, cần yt-dlp)
- ✅ **Upload lên Supabase**: Có thể (nếu có anon key và RLS policies đúng)

**Khuyến nghị:**
- Sử dụng **Backend API** cho việc tải YouTube (bắt buộc)
- Có thể upload trực tiếp từ frontend nếu đã có file sẵn

