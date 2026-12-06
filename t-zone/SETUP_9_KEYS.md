# 🚀 Setup Nhanh - 9 API Keys

## Copy Ngay Vào File `.env`

```env
# ============================================================
# 9 API Keys - Copy & Paste vào file .env
# ============================================================

# 1. Notification - Khen thưởng (5s delay)
VITE_AI_KEY_NOTIFICATION=AIzaSyDPUi7yQB6oro3b6IYApHA-6DqNoPzgwCA

# 2. Suggestion - Gợi ý chung (4s delay)
VITE_AI_KEY_SUGGESTION=AIzaSyDFsRnvlmf42HQqOU_scW1H2sDAMcQDLyM

# 3. Nutrition - Dinh dưỡng (3s delay)
VITE_AI_KEY_NUTRITION=AIzaSyCy0qlqEB9HgdJMhtFjMVzr-6UnIe-no3U

# 4. Workout - Tập luyện (3.5s delay)
VITE_AI_KEY_WORKOUT=AIzaSyBP4JXgyFwW9N90RozRXlkhC22CNsSeE5U

# 5. Report - Báo cáo tuần (4s delay)
VITE_AI_KEY_REPORT=AIzaSyCm3nS_Mzcd8SLbpvkloc1e2TSzIIwdCNE

# 6. Monthly Report - Báo cáo tháng (5s delay)
VITE_AI_KEY_MONTHLY_REPORT=AIzaSyDWuoeERJi-TiNiImtD9kZAVc7r0_d5n8k

# 7. Chat Primary - Chat chính (2.2s delay) - Auto load balance
VITE_AI_KEY_CHAT_PRIMARY=AIzaSyAt04nXsWSTvinONdTv-YFc8RncHVZTb70

# 8. Chat Secondary - Chat phụ (2.2s delay) - Auto load balance
VITE_AI_KEY_CHAT_SECONDARY=AIzaSyAOV13nCkv5LJIFhflBADthfDuo-WQLKZA

# 9. Reminder - Nhắc nhở (3s delay)
VITE_AI_KEY_REMINDER=AIzaSyDfZeJbbZGEGKuPmiaRlNuxQqSL2JRspiU
```

---

## 📋 Checklist Setup

- [ ] Copy file `env.template` thành `.env`: `cp env.template .env`
- [ ] Copy 9 dòng trên vào file `.env`
- [ ] Khởi động lại: `npm run dev`
- [ ] Kiểm tra console log (F12)

---

## 🎯 Phân Chia Keys

| # | Key | Dùng Cho | Giao Diện |
|---|-----|----------|-----------|
| 1 | Notification | Khen ngợi sau hoạt động | Celebrations |
| 2 | Suggestion | Gợi ý chung | Home, Quick Actions |
| 3 | Nutrition | Phân tích dinh dưỡng | Tab Nutrition |
| 4 | Workout | Gợi ý bài tập | Tab Workout/Challenges |
| 5 | Report | Báo cáo tuần | Tab Reports (weekly) |
| 6 | Monthly Report | Báo cáo tháng | Tab Reports (monthly) |
| 7 | Chat Primary | Chat AI (xen kẽ tự động) | Tab Chat |
| 8 | Chat Secondary | Chat AI (xen kẽ tự động) | Tab Chat |
| 9 | Reminder | Nhắc nhở | AI Companion Bubble |

---

## ⚡ Tính Năng Đặc Biệt

### Load Balancing Chat (2 Keys)
- Hệ thống tự động **xen kẽ** giữa `chat_primary` và `chat_secondary`
- Message 1 → Primary, Message 2 → Secondary, Message 3 → Primary...
- **Tăng gấp đôi capacity**: 20 RPM → 40 RPM, 20 RPD → 40 RPD

---

## 📊 Kết Quả

✅ **Trước**: 1 key = 20 calls/ngày  
✅ **Sau**: 9 keys = **180 calls/ngày** (x9)

✅ Chat có **load balancing** = 40 calls/ngày  
✅ Mỗi giao diện độc lập, **không tranh nhau**  
✅ **Tránh lỗi 429** hoàn toàn

---

## 🔍 Kiểm Tra

Mở Console (F12) xem log:
```
[AI notification] Using key: VITE_AI_KEY_NOTIFICATION ✅
[AI nutrition] Using key: VITE_AI_KEY_NUTRITION ✅
[AI chat_primary] Using key: VITE_AI_KEY_CHAT_PRIMARY ✅
[AI Chat Load Balancing] Using chat_secondary ✅
```

---

📖 **Chi tiết đầy đủ**: Xem `API_KEYS_9_CONFIGURATION.md`


