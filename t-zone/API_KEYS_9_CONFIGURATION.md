# 🔑 Cấu Hình 9 API Keys - Phân Chia Theo Giao Diện

## 📊 Tổng Quan

Hệ thống sử dụng **9 API key riêng biệt** cho Gemini AI, mỗi key phục vụ một giao diện/tính năng cụ thể.

**Lợi ích:**
- ✅ **180 cuộc gọi AI/ngày** (20 × 9 keys) thay vì 20
- ✅ Tránh lỗi 429 (Too Many Requests) hiệu quả
- ✅ Mỗi giao diện hoạt động độc lập
- ✅ Load balancing cho chat (2 keys xen kẽ)

---

## 🎯 Phân Chia 9 API Keys

### 1. 🔔 Thông Báo & Khen Thưởng
```env
VITE_AI_KEY_NOTIFICATION=AIzaSyDPUi7yQB6oro3b6IYApHA-6DqNoPzgwCA
```
- **Delay**: 5 giây
- **Dùng cho**: Khen ngợi sau meditation, workout, running
- **Giao diện**: Celebrations, success messages

### 2. 💡 Gợi Ý Chung
```env
VITE_AI_KEY_SUGGESTION=AIzaSyDFsRnvlmf42HQqOU_scW1H2sDAMcQDLyM
```
- **Delay**: 4 giây
- **Dùng cho**: Quick actions, gợi ý chung
- **Giao diện**: Home screen suggestions

### 3. 🥗 Giao Diện Dinh Dưỡng
```env
VITE_AI_KEY_NUTRITION=AIzaSyCy0qlqEB9HgdJMhtFjMVzr-6UnIe-no3U
```
- **Delay**: 3 giây
- **Dùng cho**: Phân tích calories, gợi ý bữa ăn, tracking dinh dưỡng
- **Giao diện**: Nutrition tab, food logging

### 4. 💪 Giao Diện Tập Luyện
```env
VITE_AI_KEY_WORKOUT=AIzaSyBP4JXgyFwW9N90RozRXlkhC22CNsSeE5U
```
- **Delay**: 3.5 giây
- **Dùng cho**: Gợi ý bài tập, phân tích challenge, workout plans
- **Giao diện**: Workout tab, challenges

### 5. 📊 Giao Diện Báo Cáo Tuần
```env
VITE_AI_KEY_REPORT=AIzaSyCm3nS_Mzcd8SLbpvkloc1e2TSzIIwdCNE
```
- **Delay**: 4 giây
- **Dùng cho**: Báo cáo tuần, phân tích tiến độ
- **Giao diện**: Reports tab (weekly view)

### 6. 📈 Giao Diện Báo Cáo Tháng
```env
VITE_AI_KEY_MONTHLY_REPORT=AIzaSyDWuoeERJi-TiNiImtD9kZAVc7r0_d5n8k
```
- **Delay**: 5 giây
- **Dùng cho**: Báo cáo tháng, tổng kết dài hạn
- **Giao diện**: Reports tab (monthly view)

### 7. 💬 Chat Chính (Primary)
```env
VITE_AI_KEY_CHAT_PRIMARY=AIzaSyAt04nXsWSTvinONdTv-YFc8RncHVZTb70
```
- **Delay**: 2.2 giây (nhanh nhất)
- **Dùng cho**: Chat với AI trainer (key chính)
- **Giao diện**: AI Chat tab
- **Load balancing**: Tự động xen kẽ với chat_secondary

### 8. 💬 Chat Phụ (Secondary)
```env
VITE_AI_KEY_CHAT_SECONDARY=AIzaSyAOV13nCkv5LJIFhflBADthfDuo-WQLKZA
```
- **Delay**: 2.2 giây (nhanh nhất)
- **Dùng cho**: Chat với AI trainer (key phụ)
- **Giao diện**: AI Chat tab
- **Load balancing**: Hệ thống tự động xen kẽ giữa 2 keys

### 9. ⏰ Nhắc Nhở
```env
VITE_AI_KEY_REMINDER=AIzaSyDfZeJbbZGEGKuPmiaRlNuxQqSL2JRspiU
```
- **Delay**: 3 giây
- **Dùng cho**: Nhắc nhở tập luyện, bong bóng AI companion
- **Giao diện**: AI Companion bubble, reminders

---

## 📋 Bảng Tổng Hợp

| # | Tính Năng | Key Variable | Delay | RPM | RPD | Giao Diện |
|---|-----------|--------------|-------|-----|-----|-----------|
| 1 | 🔔 Notification | `VITE_AI_KEY_NOTIFICATION` | 5s | 10 | 20 | Celebrations |
| 2 | 💡 Suggestion | `VITE_AI_KEY_SUGGESTION` | 4s | 10 | 20 | Home suggestions |
| 3 | 🥗 Nutrition | `VITE_AI_KEY_NUTRITION` | 3s | 10 | 20 | Nutrition tab |
| 4 | 💪 Workout | `VITE_AI_KEY_WORKOUT` | 3.5s | 10 | 20 | Workout/Challenges |
| 5 | 📊 Report | `VITE_AI_KEY_REPORT` | 4s | 10 | 20 | Weekly reports |
| 6 | 📈 Monthly Report | `VITE_AI_KEY_MONTHLY_REPORT` | 5s | 10 | 20 | Monthly reports |
| 7 | 💬 Chat Primary | `VITE_AI_KEY_CHAT_PRIMARY` | 2.2s | 10 | 20 | Chat (auto balance) |
| 8 | 💬 Chat Secondary | `VITE_AI_KEY_CHAT_SECONDARY` | 2.2s | 10 | 20 | Chat (auto balance) |
| 9 | ⏰ Reminder | `VITE_AI_KEY_REMINDER` | 3s | 10 | 20 | AI Companion |

**Tổng capacity**: 90 RPM, 180 RPD

---

## 🚀 Hướng Dẫn Cấu Hình

### Bước 1: Chuẩn Bị API Keys

Bạn đã có sẵn 9 keys:
1. `AIzaSyDPUi7yQB6oro3b6IYApHA-6DqNoPzgwCA` → Notification
2. `AIzaSyDFsRnvlmf42HQqOU_scW1H2sDAMcQDLyM` → Suggestion
3. `AIzaSyCy0qlqEB9HgdJMhtFjMVzr-6UnIe-no3U` → Nutrition
4. `AIzaSyBP4JXgyFwW9N90RozRXlkhC22CNsSeE5U` → Workout
5. `AIzaSyCm3nS_Mzcd8SLbpvkloc1e2TSzIIwdCNE` → Report
6. `AIzaSyDWuoeERJi-TiNiImtD9kZAVc7r0_d5n8k` → Monthly Report
7. `AIzaSyAt04nXsWSTvinONdTv-YFc8RncHVZTb70` → Chat Primary
8. `AIzaSyAOV13nCkv5LJIFhflBADthfDuo-WQLKZA` → Chat Secondary
9. `AIzaSyDfZeJbbZGEGKuPmiaRlNuxQqSL2JRspiU` → Reminder

### Bước 2: Tạo File `.env`

```bash
cd t-zone
cp env.template .env
```

### Bước 3: Thêm Vào File `.env`

Mở file `.env` và thêm (bỏ dấu `#` ở đầu mỗi dòng):

```env
# 1. Notification - Khen thưởng
VITE_AI_KEY_NOTIFICATION=AIzaSyDPUi7yQB6oro3b6IYApHA-6DqNoPzgwCA

# 2. Suggestion - Gợi ý chung
VITE_AI_KEY_SUGGESTION=AIzaSyDFsRnvlmf42HQqOU_scW1H2sDAMcQDLyM

# 3. Nutrition - Dinh dưỡng
VITE_AI_KEY_NUTRITION=AIzaSyCy0qlqEB9HgdJMhtFjMVzr-6UnIe-no3U

# 4. Workout - Tập luyện
VITE_AI_KEY_WORKOUT=AIzaSyBP4JXgyFwW9N90RozRXlkhC22CNsSeE5U

# 5. Report - Báo cáo tuần
VITE_AI_KEY_REPORT=AIzaSyCm3nS_Mzcd8SLbpvkloc1e2TSzIIwdCNE

# 6. Monthly Report - Báo cáo tháng
VITE_AI_KEY_MONTHLY_REPORT=AIzaSyDWuoeERJi-TiNiImtD9kZAVc7r0_d5n8k

# 7. Chat Primary - Chat chính
VITE_AI_KEY_CHAT_PRIMARY=AIzaSyAt04nXsWSTvinONdTv-YFc8RncHVZTb70

# 8. Chat Secondary - Chat phụ
VITE_AI_KEY_CHAT_SECONDARY=AIzaSyAOV13nCkv5LJIFhflBADthfDuo-WQLKZA

# 9. Reminder - Nhắc nhở
VITE_AI_KEY_REMINDER=AIzaSyDfZeJbbZGEGKuPmiaRlNuxQqSL2JRspiU
```

### Bước 4: Khởi Động Lại App

```bash
npm run dev
```

---

## 🔍 Kiểm Tra Hoạt Động

Sau khi khởi động, mở Console (F12) và kiểm tra log:

```
[AI notification] Thông báo & khen thưởng sau hoạt động - Using key: VITE_AI_KEY_NOTIFICATION ✅
[AI nutrition] Giao diện dinh dưỡng, phân tích calories - Using key: VITE_AI_KEY_NUTRITION ✅
[AI chat_primary] Chat chính với AI trainer - Using key: VITE_AI_KEY_CHAT_PRIMARY ✅
[AI Chat Load Balancing] Using chat_secondary ✅
```

---

## ⚡ Tính Năng Load Balancing Chat

Khi bạn có **cả 2 keys chat**, hệ thống tự động:
1. Phát hiện có 2 keys chat
2. **Xen kẽ tự động** giữa `chat_primary` và `chat_secondary`
3. Mỗi tin nhắn dùng key khác nhau
4. **Tăng gấp đôi capacity** cho chat: 20 RPM, 40 RPD

**Ví dụ:**
- Message 1 → `chat_primary`
- Message 2 → `chat_secondary`
- Message 3 → `chat_primary`
- Message 4 → `chat_secondary`
- ...

Nếu chỉ có 1 key chat, hệ thống tự động dùng key đó.

---

## 📊 So Sánh Trước/Sau

### Trước (1 Key)
- ❌ 10 calls/phút
- ❌ 20 calls/ngày
- ❌ Dễ vượt quota
- ❌ Tất cả giao diện tranh nhau 1 key

### Sau (9 Keys)
- ✅ 90 calls/phút (x9)
- ✅ 180 calls/ngày (x9)
- ✅ Mỗi giao diện có key riêng
- ✅ Chat có 2 keys load balancing
- ✅ Tránh 429 hiệu quả

---

## 🛠️ Troubleshooting

### Vấn đề: "Thiếu VITE_AI_KEY_XXX"

**Giải pháp:**
1. Kiểm tra file `.env` có tồn tại không
2. Đảm bảo đã bỏ dấu `#` ở đầu dòng
3. Khởi động lại: `npm run dev`

### Vấn đề: Chat không load balance

**Nguyên nhân:** Chỉ có 1 key chat

**Giải pháp:** Thêm cả 2 keys:
```env
VITE_AI_KEY_CHAT_PRIMARY=...
VITE_AI_KEY_CHAT_SECONDARY=...
```

### Vấn đề: Vẫn bị 429

**Nguyên nhân:** Key đang dùng ở nơi khác

**Giải pháp:**
1. Kiểm tra key không bị dùng chung với project khác
2. Tạo key mới từ [Google AI Studio](https://makersuite.google.com/app/apikey)
3. Thay key cũ bằng key mới trong `.env`

---

## 🎯 Best Practices

1. **Không commit `.env`**: File đã có trong `.gitignore`
2. **Backup keys**: Lưu keys ở nơi an toàn
3. **Monitor usage**: Theo dõi console log
4. **Rotate keys**: Nếu key bị leak, tạo mới ngay
5. **Test từng giao diện**: Đảm bảo mỗi giao diện dùng đúng key

---

## 📚 Tài Liệu Tham Khảo

- [Google AI Studio](https://makersuite.google.com/)
- [Gemini API Docs](https://ai.google.dev/docs)
- File cấu hình: `env.template`

---

## ✨ Tóm Tắt

✅ **9 keys** phân chia rõ ràng cho từng giao diện  
✅ **Load balancing** tự động cho chat  
✅ **180 calls/ngày** thay vì 20  
✅ **Tránh 429** hiệu quả  
✅ **Sẵn sàng deploy**

🎉 Chỉ cần copy keys vào `.env` và khởi động lại!


