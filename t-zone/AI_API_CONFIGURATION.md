# Cấu Hình API Key AI Theo Tính Năng

## Tổng Quan

Hệ thống sử dụng **4 API key riêng biệt** cho Gemini AI, mỗi key phục vụ một tính năng cụ thể để tránh vượt quá giới hạn RPD (Requests Per Day) và RPM (Requests Per Minute).

## Phân Chia API Key

### 1. 🔔 Notification Key - Thông Báo & Khen Chúc Mừng
- **Biến môi trường**: `VITE_AI_KEY_NOTIFICATION`
- **Dùng cho**: 
  - Khen ngợi sau khi hoàn thành meditation
  - Chúc mừng sau workout session
  - Động viên sau buổi chạy bộ
  - Các thông báo celebration khác
- **Thời gian phản hồi**: 5 giây (không cần quá nhanh)
- **Giới hạn**: 10 cuộc gọi/phút, 20 cuộc gọi/ngày

### 2. 💬 Chat Key - Trò Chuyện Với AI Trainer
- **Biến môi trường**: `VITE_AI_KEY_CHAT`
- **Dùng cho**: 
  - Chat trực tiếp với AI trainer
  - Hỏi đáp về sức khỏe, dinh dưỡng
  - Tư vấn bài tập
- **Thời gian phản hồi**: 2.2 giây (nhanh nhất - ưu tiên UX)
- **Giới hạn**: 10 cuộc gọi/phút, 20 cuộc gọi/ngày

### 3. ⏰ Reminder Key - Nhắc Nhở Thông Minh
- **Biến môi trường**: `VITE_AI_KEY_REMINDER`
- **Dùng cho**: 
  - Tạo nội dung nhắc nhở tập luyện
  - Nhắc nhở uống nước, nghỉ ngơi
  - Lời nhắc về kế hoạch tập luyện
- **Thời gian phản hồi**: 3 giây (trung bình)
- **Giới hạn**: 10 cuộc gọi/phút, 20 cuộc gọi/ngày

### 4. 💡 Suggestion Key - Gợi Ý & Đề Xuất
- **Biến môi trường**: `VITE_AI_KEY_SUGGESTION`
- **Dùng cho**: 
  - Gợi ý bài tập hôm nay
  - Đề xuất thực đơn dinh dưỡng
  - Kế hoạch tập luyện tuần
  - Phân tích tiến độ
- **Thời gian phản hồi**: 4 giây (có thể đợi lâu hơn)
- **Giới hạn**: 10 cuộc gọi/phút, 20 cuộc gọi/ngày

## Hướng Dẫn Cấu Hình

### Bước 1: Tạo API Keys

1. Truy cập [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Tạo **4 API key mới** (mỗi key cho một tính năng)
3. Copy các key và giữ cẩn thận

### Bước 2: Cấu Hình File `.env`

1. Copy file `env.template` thành `.env`:
   ```bash
   cp env.template .env
   ```

2. Mở file `.env` và thêm các key:
   ```env
   # Notification - Thông báo & khen chúc mừng
   VITE_AI_KEY_NOTIFICATION=AIzaSyDPUi7yQB6oro3b6IYApHA-6DqNoPzgwCA
   
   # Chat - Trò chuyện với AI trainer
   VITE_AI_KEY_CHAT=AIzaSyCy0qlqEB9HgdJMhtFjMVzr-6UnIe-no3U
   
   # Reminder - Nhắc nhở thông minh
   VITE_AI_KEY_REMINDER=AIzaSyAt04nXsWSTvinONdTv-YFc8RncHVZTb70
   
   # Suggestion - Gợi ý & đề xuất
   VITE_AI_KEY_SUGGESTION=AIzaSyCm3nS_Mzcd8SLbpvkloc1e2TSzIIwdCNE
   ```

3. **LƯU Ý QUAN TRỌNG**: 
   - File `.env` chứa API key thật, **TUYỆT ĐỐI KHÔNG** commit lên Git
   - File này đã được thêm vào `.gitignore`

### Bước 3: Fallback Key (Tuỳ chọn)

Nếu bạn chỉ có **1 API key**, có thể đặt vào `VITE_GEMINI_API_KEY`. Hệ thống sẽ dùng key này cho tất cả tính năng:

```env
# Fallback key - dùng chung cho tất cả nếu không có key riêng
VITE_GEMINI_API_KEY=your_single_api_key_here
```

## Cơ Chế Hoạt Động

### Rate Limiting Độc Lập

Mỗi API key có **hệ thống rate limiting riêng**:
- Theo dõi số lượng cuộc gọi trong 1 phút
- Theo dõi số lượng cuộc gọi trong 1 ngày
- Tự động chờ khi đạt giới hạn

### Ví dụ về phân bổ:

```
Giả sử RPD = 20 cuộc gọi/ngày cho mỗi key:

Key Notification: 15/20 cuộc gọi đã dùng
Key Chat:         8/20 cuộc gọi đã dùng
Key Reminder:     3/20 cuộc gọi đã dùng
Key Suggestion:   12/20 cuộc gọi đã dùng

→ Tổng: 38 cuộc gọi AI/ngày (so với 20 nếu dùng 1 key)
```

## Kiểm Tra Cấu Hình

Sau khi cấu hình xong, khởi động lại app:

```bash
npm run dev
```

Kiểm tra console log khi sử dụng AI:
```
[AI notification] Using key from: VITE_AI_KEY_NOTIFICATION
[AI chat] Using key from: VITE_AI_KEY_CHAT
```

## Xử Lý Sự Cố

### Vấn đề: "Thiếu VITE_AI_KEY_XXX"

**Nguyên nhân**: Chưa cấu hình key trong file `.env`

**Giải pháp**: 
1. Đảm bảo file `.env` tồn tại ở thư mục `t-zone/`
2. Kiểm tra các biến đã được uncomment (bỏ dấu `#`)
3. Khởi động lại dev server

### Vấn đề: API vẫn bị 429 (Too Many Requests)

**Nguyên nhân**: 
- Key đang bị sử dụng ở nơi khác
- Giới hạn quota của key đã đạt

**Giải pháp**:
1. Kiểm tra [Google Cloud Console](https://console.cloud.google.com/) để xem quota
2. Tạo key mới nếu cần
3. Tăng thời gian delay trong code nếu cần:
   ```typescript
   // Trong FEATURE_CONFIGS
   minDelayMs: 10000 // Tăng lên 10 giây
   ```

### Vấn đề: Muốn dùng chung 1 key cho tất cả

**Giải pháp**: Đặt key vào `VITE_GEMINI_API_KEY` thay vì 4 biến riêng. Hệ thống sẽ tự động fallback.

## Tối Ưu Chi Phí

### Chiến lược phân chia key:

1. **Notification**: Ít quan trọng về tốc độ → delay cao → tiết kiệm quota
2. **Chat**: Quan trọng về UX → delay thấp → ưu tiên trải nghiệm
3. **Reminder**: Trung bình → cân bằng giữa tốc độ và quota
4. **Suggestion**: Có thể đợi → delay cao → tiết kiệm quota

### Monitoring:

- Theo dõi log console để xem key nào đang được sử dụng nhiều
- Điều chỉnh delay hoặc giới hạn theo nhu cầu thực tế

## Tham Khảo

- [Google AI Studio](https://makersuite.google.com/)
- [Gemini API Docs](https://ai.google.dev/docs)
- [Rate Limiting Best Practices](https://cloud.google.com/architecture/rate-limiting-strategies-techniques)
