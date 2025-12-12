# Changelog - Cấu Hình 4 API Key Riêng Biệt

## 📅 Ngày Cập Nhật
11/12/2025

## 🎯 Mục Tiêu
Phân chia 4 API key Gemini AI riêng biệt cho từng tính năng để:
- Tránh vượt giới hạn RPD (20 calls/ngày) và RPM (10 calls/phút)
- Tối ưu thời gian phản hồi theo từng ngữ cảnh sử dụng
- Mở rộng khả năng sử dụng AI lên **80 cuộc gọi/ngày** (20 × 4 keys)

## ✅ Các Thay Đổi

### 1. Core Service (`src/services/aiChat.ts`)
- ✅ Thêm type `AIFeatureType` với 4 giá trị: `'notification'`, `'chat'`, `'reminder'`, `'suggestion'`
- ✅ Cấu hình `FEATURE_CONFIGS` cho mỗi feature:
  - **Notification**: 5s delay, key `VITE_AI_KEY_NOTIFICATION`
  - **Chat**: 2.2s delay, key `VITE_AI_KEY_CHAT` (ưu tiên UX)
  - **Reminder**: 3s delay, key `VITE_AI_KEY_REMINDER`
  - **Suggestion**: 4s delay, key `VITE_AI_KEY_SUGGESTION`
- ✅ Rate limiting độc lập cho mỗi key
- ✅ Fallback về `VITE_GEMINI_API_KEY` nếu không có key riêng
- ✅ Thêm parameter `feature` vào hàm `sendAIMessage()`

### 2. Celebration & Notifications
**File: `src/services/firebaseService.ts`**
- ✅ Meditation completion praise → `'notification'`
- ✅ Workout completion praise → `'notification'`

**File: `src/services/runningService.ts`**
- ✅ Running completion celebration → `'notification'`

**File: `src/utils/soundUtils.ts`**
- ✅ General celebration messages → `'notification'`

### 3. Chat Interface
**File: `src/components/mobile/AIChat.tsx`**
- ✅ Chat với AI trainer → mặc định `'chat'` (không cần sửa)

### 4. Reports & Analytics
**File: `src/components/mobile/ReportsCalendar.tsx`**
- ✅ Daily summary AI prompt → `'suggestion'`

**File: `src/components/mobile/Reports.tsx`**
- ✅ Weekly AI advice → `'suggestion'`

### 5. Nutrition
**File: `src/components/mobile/Nutrition.tsx`**
- ✅ Nutrition progress suggestion → `'suggestion'`
- ✅ Meal entry reminder → `'reminder'`

### 6. AI Companion Bubble
**File: `src/components/AICompanion.tsx`**
- ✅ Floating reminder bubble → `'reminder'`

### 7. Environment Configuration
**File: `env.template`**
- ✅ Thêm hướng dẫn chi tiết cho 4 biến môi trường:
  - `VITE_AI_KEY_NOTIFICATION`
  - `VITE_AI_KEY_CHAT`
  - `VITE_AI_KEY_REMINDER`
  - `VITE_AI_KEY_SUGGESTION`
- ✅ Giải thích fallback key `VITE_GEMINI_API_KEY`

### 8. Documentation
- ✅ Tạo `AI_API_CONFIGURATION.md` - Hướng dẫn đầy đủ
- ✅ Tạo `QUICK_START_AI_KEYS.md` - Hướng dẫn nhanh
- ✅ Tạo `CHANGELOG_AI_KEYS.md` - File này

## 📊 Phân Chia Tính Năng

| Feature | Key Env Variable | Delay | RPM | RPD | Use Cases |
|---------|-----------------|-------|-----|-----|-----------|
| 🔔 Notification | `VITE_AI_KEY_NOTIFICATION` | 5s | 10 | 20 | Khen ngợi, chúc mừng sau hoạt động |
| 💬 Chat | `VITE_AI_KEY_CHAT` | 2.2s | 10 | 20 | Chat trực tiếp với AI trainer |
| ⏰ Reminder | `VITE_AI_KEY_REMINDER` | 3s | 10 | 20 | Nhắc nhở tập luyện, bong bóng AI |
| 💡 Suggestion | `VITE_AI_KEY_SUGGESTION` | 4s | 10 | 20 | Gợi ý bài tập, dinh dưỡng, báo cáo |

## 🔍 Kiểm Tra Đầy Đủ

### All `sendAIMessage()` Calls
✅ **11/11 cuộc gọi** đã được cấu hình đúng feature type:

1. ✅ `AIChat.tsx` (line 435) → default `'chat'`
2. ✅ `ReportsCalendar.tsx` (line 126) → `'suggestion'`
3. ✅ `Reports.tsx` (line 292) → `'suggestion'`
4. ✅ `AICompanion.tsx` (line 125) → `'reminder'`
5. ✅ `Nutrition.tsx` (line 383) → `'suggestion'`
6. ✅ `Nutrition.tsx` (line 409) → `'reminder'`
7. ✅ `soundUtils.ts` (line 378) → `'notification'`
8. ✅ `firebaseService.ts` (line 855) → `'notification'` (meditation)
9. ✅ `firebaseService.ts` (line 955) → `'notification'` (workout)
10. ✅ `runningService.ts` (line 227) → `'notification'` (running)
11. ✅ `aiChat.ts` (line 200) → function definition

### Linter Check
✅ **0 lỗi** - Tất cả code compile thành công

## 🚀 Cách Sử Dụng

### Bước 1: Tạo API Keys
```bash
# Truy cập Google AI Studio
https://makersuite.google.com/app/apikey

# Tạo 4 API key mới
```

### Bước 2: Cấu Hình `.env`
```bash
# Copy template
cp env.template .env

# Thêm 4 key vào file .env
VITE_AI_KEY_NOTIFICATION=AIzaSy...
VITE_AI_KEY_CHAT=AIzaSy...
VITE_AI_KEY_REMINDER=AIzaSy...
VITE_AI_KEY_SUGGESTION=AIzaSy...
```

### Bước 3: Khởi Động Lại
```bash
npm run dev
```

### Bước 4: Kiểm Tra Console
```
[AI notification] Using key from: VITE_AI_KEY_NOTIFICATION ✅
[AI chat] Using key from: VITE_AI_KEY_CHAT ✅
[AI reminder] Using key from: VITE_AI_KEY_REMINDER ✅
[AI suggestion] Using key from: VITE_AI_KEY_SUGGESTION ✅
```

## 📈 Lợi Ích

### Trước Khi Cập Nhật
- ❌ 1 API key dùng chung
- ❌ 20 cuộc gọi AI/ngày
- ❌ Dễ vượt giới hạn → lỗi 429
- ❌ Delay cố định 2.2s cho tất cả

### Sau Khi Cập Nhật
- ✅ 4 API key riêng biệt
- ✅ **80 cuộc gọi AI/ngày** (20 × 4)
- ✅ Tránh lỗi 429 hiệu quả
- ✅ Delay tối ưu theo ngữ cảnh:
  - Chat: 2.2s (nhanh - UX tốt)
  - Reminder: 3s (trung bình)
  - Suggestion: 4s (có thể đợi)
  - Notification: 5s (không gấp)

## ⚠️ Lưu Ý

1. **Bảo Mật**
   - File `.env` chứa API key thật
   - **TUYỆT ĐỐI KHÔNG** commit `.env` lên Git
   - Đã thêm vào `.gitignore`

2. **Fallback**
   - Nếu chỉ có 1 key, đặt vào `VITE_GEMINI_API_KEY`
   - Hệ thống tự động dùng chung cho tất cả feature

3. **Monitoring**
   - Theo dõi console log để xem key nào đang dùng
   - Điều chỉnh delay/limit trong `FEATURE_CONFIGS` nếu cần

## 🔗 Tài Liệu Tham Khảo

- `QUICK_START_AI_KEYS.md` - Hướng dẫn nhanh
- `AI_API_CONFIGURATION.md` - Hướng dẫn chi tiết đầy đủ
- `env.template` - Template cấu hình môi trường

## ✨ Kết Luận

**Tất cả đã được cấu hình hoàn chỉnh!** 

- ✅ 11/11 cuộc gọi AI đã phân loại đúng feature
- ✅ 4 key độc lập với rate limiting riêng
- ✅ Tài liệu đầy đủ cho developer
- ✅ Không có lỗi linter
- ✅ Sẵn sàng deploy

🎉 **Chỉ cần thêm API key vào `.env` và khởi động lại app!**
