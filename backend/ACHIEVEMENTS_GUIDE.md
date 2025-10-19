# 🏅 Hướng dẫn Quản lý Thành tích (Achievements)

## 📋 Tổng quan

Trang **Achievements** cho phép admin quản lý hệ thống huy hiệu thành tích để khuyến khích người dùng đạt được các mục tiêu tập luyện.

---

## ✨ Tính năng chính

### 1. 📊 Hiển thị danh sách thành tích
- **Grid layout 4 cột** với hiệu ứng hover đẹp mắt
- **Animations**: 
  - Hover: Scale up + Shadow glow
  - Card rotation nhẹ khi hover vào icon
  - Smooth transitions
- **Color coding** theo tier:
  - 🥉 Bronze: Màu nâu đồng
  - 🥈 Silver: Màu xám bạc
  - 🥇 Gold: Màu vàng
  - 💎 Platinum: Màu xanh dương
  - 💠 Diamond: Màu tím hồng

### 2. 🎯 Filter & Search
- **Filter theo Tier**: Bronze, Silver, Gold, Platinum, Diamond
- **Filter theo Category**: Running, Workout, Nutrition, Meditation, Streak, Social
- Real-time filtering

### 3. ➕ Thêm thành tích mới

#### Upload biểu tượng (2 cách):

**Option 1: Upload file**
- Click nút "📁 Chọn hình ảnh"
- Chọn file từ máy tính
- Hỗ trợ: JPG, PNG, GIF, WEBP
- Tối đa: 5MB
- File sẽ tự động upload lên **Firebase Storage**
- URL được lưu vào Firestore

**Option 2: Nhập URL trực tiếp**
- Paste URL hình ảnh từ internet
- VD: `https://img.icons8.com/fluency/96/medal.png`
- Hữu ích cho icon từ Icons8, Flaticon, v.v.

#### Thông tin bắt buộc:
- ✅ Tên thành tích
- ✅ Mô tả
- ✅ Biểu tượng (upload hoặc URL)
- ✅ Điều kiện đạt được
- ✅ Cấp độ (Tier)
- ✅ Danh mục (Category)
- ✅ Điểm thưởng

#### Optional:
- ⏸️ Trạng thái kích hoạt (mặc định: ON)

### 4. ✏️ Chỉnh sửa thành tích
- Click nút "✏️ Sửa" trên card
- Tất cả thông tin có thể chỉnh sửa
- Thay đổi icon:
  - Upload file mới → File cũ tự động xóa khỏi Storage
  - Hoặc thay đổi URL
- Cập nhật realtime vào Firestore

### 5. 🗑️ Xóa thành tích
- Click nút "🗑️ Xóa"
- Hiển thị confirm dialog
- Xóa đồng thời:
  - Document trong Firestore
  - File icon trong Firebase Storage (nếu có)
- ⚠️ **Không thể hoàn tác!**

### 6. 📥 Export JSON
- Click "📥 Export JSON"
- Xuất toàn bộ danh sách thành tích ra file JSON
- Hữu ích cho:
  - Backup data
  - Migration
  - Sharing với developers

---

## 🔥 Firebase Storage Integration

### Storage Structure:
```
gs://tzone-0273.firebasestorage.app/
└── achievements/
    ├── 1697123456789_achievement_icon.png
    ├── 1697123457890_badge_gold.png
    └── ...
```

### Upload Process:
1. User chọn file
2. Frontend validate (type, size)
3. Generate unique filename: `{timestamp}_{sanitized_name}`
4. Upload to Firebase Storage path: `achievements/{filename}`
5. Get download URL
6. Save URL + storage path to Firestore
7. Display uploaded image

### Delete Process:
1. Get `iconStoragePath` from Firestore document
2. Delete file from Storage using path
3. Delete Firestore document
4. Refresh list

---

## 📊 Data Structure

### Firestore Document Schema:
```typescript
{
  id: string // Auto-generated
  name: string // "Người Mới Bắt Đầu"
  description: string // "Hoàn thành bài tập đầu tiên"
  iconUrl: string // Firebase Storage URL hoặc external URL
  iconStoragePath?: string // "achievements/123456_icon.png" (for deletion)
  tier: 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond'
  category: 'running' | 'workout' | 'nutrition' | 'meditation' | 'streak' | 'social'
  rewardPoints: number // 50
  unlockCondition: string // "Hoàn thành 1 bài tập bất kỳ"
  unlockedCount: number // Số người đã đạt
  isActive: boolean // true/false
  createdAt: Timestamp
  updatedAt: Timestamp
}
```

### MySQL Sync (Optional - For Analytics):
```sql
CREATE TABLE achievements (
  id VARCHAR(128) PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  description TEXT,
  icon_url VARCHAR(500),
  tier ENUM('bronze','silver','gold','platinum','diamond'),
  category ENUM('running','workout','nutrition','meditation','streak','social'),
  reward_points INT DEFAULT 0,
  unlock_condition VARCHAR(500),
  unlocked_count INT DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- User unlocked achievements
CREATE TABLE user_achievements (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id VARCHAR(128) NOT NULL,
  achievement_id VARCHAR(128) NOT NULL,
  unlocked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY unique_user_achievement (user_id, achievement_id)
);
```

---

## 🎨 UI/UX Features

### Animations:
```css
/* Hover effects */
.achievement-card:hover {
  transform: scale(1.05);
  box-shadow: 0 20px 40px rgba(0,0,0,0.3);
}

/* Icon rotation */
.achievement-icon:hover {
  transform: rotate(6deg) scale(1.1);
}

/* Modal animations */
.modal {
  animation: fadeIn 0.2s ease-out;
}
.modal-content {
  animation: slideUp 0.3s ease-out;
}
```

### Color Scheme:
- **Bronze**: `from-amber-700/20 to-orange-600/20`
- **Silver**: `from-gray-400/20 to-gray-500/20`
- **Gold**: `from-yellow-500/20 to-yellow-600/20`
- **Platinum**: `from-cyan-400/20 to-blue-500/20`
- **Diamond**: `from-purple-500/20 to-pink-500/20`

---

## 🔧 Troubleshooting

### Issue 1: "Upload failed"
**Cause**: File quá lớn hoặc sai định dạng  
**Solution**: 
- Kiểm tra file size (max 5MB)
- Chỉ upload ảnh (JPG, PNG, GIF, WEBP)
- Compress ảnh trước khi upload

### Issue 2: "Icon không hiển thị"
**Cause**: URL không hợp lệ hoặc CORS issue  
**Solution**: 
- Kiểm tra URL có truy cập được không
- Sử dụng HTTPS URLs
- Upload lên Firebase Storage thay vì external URL

### Issue 3: "Xóa không thành công"
**Cause**: Storage permission issue  
**Solution**: 
- Check Firebase Storage Rules
- Ensure admin has delete permission
- File có thể đã bị xóa trước đó

---

## 📚 Best Practices

### 1. Icon Design:
✅ **DO:**
- Sử dụng icon vuông (1:1 ratio)
- Size khuyến nghị: 96x96px đến 512x512px
- PNG với transparent background
- Sử dụng dịch vụ icons chuyên nghiệp:
  - [Icons8](https://icons8.com/)
  - [Flaticon](https://www.flaticon.com/)
  - [Iconscout](https://iconscout.com/)

❌ **DON'T:**
- Icon quá nhỏ (< 64x64px)
- File size quá lớn (> 5MB)
- Background không trong suốt
- Low quality / pixelated images

### 2. Achievement Design:
✅ **DO:**
- Tên ngắn gọn, dễ nhớ (< 30 ký tự)
- Mô tả rõ ràng, súc tích
- Điều kiện cụ thể, đo lường được
- Phần thưởng hợp lý với độ khó

❌ **DON'T:**
- Tên quá dài hoặc phức tạp
- Mô tả mơ hồ
- Điều kiện không thể đạt được
- Phần thưởng quá cao/thấp

### 3. Tier Assignment:
```
🥉 Bronze: Dễ đạt, người mới (10-50 points)
🥈 Silver: Trung bình, cần cố gắng (50-200 points)
🥇 Gold: Khó, cần kiên trì (200-500 points)
💎 Platinum: Rất khó, chuyên nghiệp (500-1000 points)
💠 Diamond: Cực khó, huyền thoại (1000+ points)
```

### 4. Category Guidelines:
- **Running**: Quãng đường, tốc độ, thời gian chạy
- **Workout**: Số buổi tập, exercises hoàn thành
- **Nutrition**: Ghi nhận bữa ăn, calories
- **Meditation**: Số phiên thiền, thời gian
- **Streak**: Chuỗi ngày liên tục
- **Social**: Tham gia thử thách nhóm, kết nối

---

## 🚀 Advanced Features (Future)

### 1. Unlock Animation:
- Animation đặc biệt khi user đạt achievement
- Confetti effect
- Sound effects
- Push notification

### 2. Progress Tracking:
- Hiển thị % hoàn thành cho mỗi achievement
- Progress bar
- Predicted completion date

### 3. Batch Upload:
- Import nhiều achievements từ CSV/JSON
- Bulk edit
- Template system

### 4. 3D Icons:
- Support GLB/GLTF 3D models
- WebGL viewer
- Interactive hover effects

### 5. Dynamic Achievements:
- Auto-generate based on user activity
- Personalized challenges
- Time-limited achievements

---

## 📊 Analytics

### Track These Metrics:
- Total achievements created
- Most popular tier
- Most unlocked achievement
- Average unlock time
- Category distribution
- Upload success rate

### Firebase Analytics Events:
```javascript
// Track achievement creation
analytics.logEvent('achievement_created', {
  achievement_name: 'Người Mới Bắt Đầu',
  tier: 'bronze',
  category: 'workout'
});

// Track achievement unlock
analytics.logEvent('achievement_unlocked', {
  achievement_id: 'abc123',
  user_id: 'user456',
  time_to_unlock_days: 7
});
```

---

## 🎯 Example Achievement Ideas

### Running:
- 🏃 "First Steps" - Hoàn thành 1km đầu tiên
- 🏃‍♂️ "5K Runner" - Chạy 5km liên tục
- 🏃 "Half Marathon" - Hoàn thành 21km
- 🏃‍♂️ "Marathon Master" - Hoàn thành 42km
- 🏃 "Ultra Runner" - Chạy 100km tổng

### Workout:
- 💪 "Beginner Gains" - 10 buổi tập đầu tiên
- 💪 "Consistency King" - Tập 30 ngày liên tục
- 💪 "Muscle Master" - 100 bài tập sức mạnh
- 💪 "Iron Will" - 500 bài tập tổng

### Meditation:
- 🧘 "Zen Starter" - 1 phiên thiền đầu tiên
- 🧘 "Mindful Week" - Thiền 7 ngày liên tục
- 🧘 "Inner Peace" - 30 ngày thiền
- 🧘 "Meditation Master" - 100 phiên thiền

### Social:
- 👥 "Team Player" - Tham gia 1 thử thách nhóm
- 👥 "Social Butterfly" - Kết nối 10 người
- 👥 "Community Leader" - Tạo 5 thử thách
- 👥 "Influencer" - 100 followers

---

## ✅ Checklist

Before launching achievements system:

- [ ] Firebase Storage rules configured
- [ ] Firestore security rules updated
- [ ] Test upload với các file types khác nhau
- [ ] Test delete (both Firestore + Storage)
- [ ] Verify tier colors display correctly
- [ ] Test filters work properly
- [ ] Export JSON functionality works
- [ ] Mobile responsive design
- [ ] Loading states implemented
- [ ] Error handling for failed uploads
- [ ] Confirmation dialogs for destructive actions
- [ ] Analytics tracking setup
- [ ] Documentation updated
- [ ] Seed data created

---

**✨ Hoàn thành! Trang Achievements đã sẵn sàng với Firebase Storage integration!**

