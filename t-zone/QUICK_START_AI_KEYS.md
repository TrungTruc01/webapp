# 🚀 Quick Start - Cấu Hình 4 API Key AI

## TL;DR - Bắt Đầu Ngay

1. **Tạo 4 API key** từ [Google AI Studio](https://makersuite.google.com/app/apikey)
2. **Copy** file `env.template` thành `.env`
3. **Thêm** 4 key vào file `.env`:

```env
VITE_AI_KEY_NOTIFICATION=AIzaSy...  # Khen chúc mừng, thông báo
VITE_AI_KEY_CHAT=AIzaSy...          # Chat với AI trainer
VITE_AI_KEY_REMINDER=AIzaSy...      # Nhắc nhở thông minh
VITE_AI_KEY_SUGGESTION=AIzaSy...    # Gợi ý bài tập
```

4. **Khởi động lại** app: `npm run dev`

✅ Xong! Mỗi tính năng giờ dùng key riêng, tránh vượt RPD/RPM.

---

## 📊 Phân Chia Tính Năng

| Tính Năng | Key | Delay | Dùng Cho |
|-----------|-----|-------|----------|
| 🔔 Notification | `VITE_AI_KEY_NOTIFICATION` | 5s | Khen ngợi sau workout/meditation/running |
| 💬 Chat | `VITE_AI_KEY_CHAT` | 2.2s | Chat trực tiếp với AI trainer |
| ⏰ Reminder | `VITE_AI_KEY_REMINDER` | 3s | Nhắc nhở tập luyện, uống nước |
| 💡 Suggestion | `VITE_AI_KEY_SUGGESTION` | 4s | Gợi ý bài tập, thực đơn |

**Giới hạn mỗi key**: 10 calls/phút, 20 calls/ngày

---

## 🎯 Lợi Ích

✅ **Trước** (1 key): 20 cuộc gọi AI/ngày  
✅ **Sau** (4 keys): **80 cuộc gọi AI/ngày** (20 × 4)

✅ Tránh lỗi 429 (Too Many Requests)  
✅ Mỗi tính năng hoạt động độc lập  
✅ Tối ưu thời gian phản hồi theo ngữ cảnh

---

## 🛠️ Fallback Option

Nếu **chỉ có 1 key**, đặt vào:
```env
VITE_GEMINI_API_KEY=your_key_here
```
Hệ thống sẽ tự động dùng chung cho tất cả tính năng.

---

## 🔍 Kiểm Tra

Xem console log khi dùng AI:
```
[AI notification] Using key from: VITE_AI_KEY_NOTIFICATION ✅
[AI chat] Using key from: VITE_AI_KEY_CHAT ✅
```

---

📖 **Chi tiết đầy đủ**: Xem file `AI_API_CONFIGURATION.md`
