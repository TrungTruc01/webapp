# 🔄 Firestore ID Migration Scripts

Scripts để chuyển đổi Firestore document IDs từ random format sang readable format.

## 📋 Danh sách Scripts

### 1. `fix-activity-ids.js`
Chuyển đổi IDs cho collection `activity_logs`.

**Format mới:**
```
{userId}_{activityType}_{timestamp}
```

**Ví dụ:**
```
001_running_20251016_131052
001_meditation_20251016_131052
001_workout_20251014_131052
```

**Chạy:**
```bash
node scripts/fix-activity-ids.js
```

---

### 2. `fix-plan-ids.js`
Chuyển đổi IDs cho collection `user_plans`.

**Format mới:**
```
{userId}_{category}_{startDate}
```

**Ví dụ:**
```
001_running_20250101
001_meditation_20250115
001_workout_20250120
```

**Chạy:**
```bash
node scripts/fix-plan-ids.js
```

---

### 3. `fix-all-ids.js` ⭐ (Recommended)
Chuyển đổi IDs cho TẤT CẢ collections trong một lần chạy.

**Collections hỗ trợ:**
- ✅ `activity_logs`
- ✅ `user_plans`
- 🔜 Có thể thêm các collections khác

**Chạy:**
```bash
node scripts/fix-all-ids.js
```

**Output mẫu:**
```
🚀 Starting All IDs Migration...
============================================================
📝 Fixing Activity Logs...
  ✅ 0yQFjAqaNeoW3HvzXmTN → 001_meditation_20251007_131052
  ✅ 2EmywXvVJnvVl2bI9HIH → 001_workout_20250928_131052
  ...

📋 Fixing User Plans...
  ✅ A4JeXU0zohpXnDjUa2u9 → 001_meditation_20250101
  ✅ HQ5drtbfuYXAGInFvAso → 001_workout_20250115
  ...

============================================================
✅ All IDs Migration Completed!

📊 Summary:
   🏃 Activity Logs: 56 migrated
   📋 User Plans: 4 migrated
   📝 Total: 60 documents
============================================================
```

---

## 🎯 Lợi ích của Readable IDs

### Trước (Random IDs):
```
0yQFjAqaNeoW3HvzXmTN
A4JeXU0zohpXnDjUa2u9
HQ5drtbfuYXAGInFvAso
```
❌ Khó đọc, khó debug, khó tìm kiếm

### Sau (Readable IDs):
```
001_running_20251016_131052
001_meditation_20250101
001_workout_20250115
```
✅ Dễ đọc, dễ hiểu, dễ debug
✅ Biết ngay: ai, làm gì, khi nào
✅ Có thể sort theo thời gian

---

## ⚠️ Lưu ý

1. **Backup trước khi chạy**: Scripts này sẽ XÓA documents cũ và tạo documents mới.

2. **Kiểm tra trùng lặp**: Scripts tự động xử lý duplicate IDs bằng cách thêm counter.

3. **Chạy lại an toàn**: Scripts kiểm tra format ID, nếu đã migrate rồi sẽ skip.

4. **Test trên dev trước**: Nên test trên Firebase project dev trước khi chạy production.

---

## 🔧 Customize

Để thêm collections mới vào `fix-all-ids.js`:

```javascript
// Fix New Collection
async function fixNewCollection() {
  console.log('\n🆕 Fixing New Collection...');
  const snapshot = await db.collection('new_collection').get();
  
  let count = 0;
  for (const doc of snapshot.docs) {
    const data = doc.data();
    const oldId = doc.id;
    
    // Skip if already migrated
    if (oldId.includes('_')) continue;
    
    // Create new ID format
    const newId = `your_custom_format_${data.field}`;
    
    await db.collection('new_collection').doc(newId).set(data);
    await db.collection('new_collection').doc(oldId).delete();
    
    console.log(`  ✅ ${oldId} → ${newId}`);
    count++;
  }
  
  return count;
}

// Add to main function
const newCount = await fixNewCollection();
```

---

## 📝 Changelog

### v1.0.0 (2025-10-16)
- ✅ Initial release
- ✅ Support `activity_logs`
- ✅ Support `user_plans`
- ✅ All-in-one script

---

## 🆘 Troubleshooting

**Lỗi: "Cannot find module '../firebase-admin.json'"**
- Đảm bảo file `backend/firebase-admin.json` tồn tại
- Kiểm tra đường dẫn relative

**Lỗi: "PERMISSION_DENIED"**
- Kiểm tra Firebase Admin credentials
- Đảm bảo service account có quyền write vào Firestore

**IDs vẫn random sau khi chạy**
- Refresh lại Firebase Console
- Chờ 1-2 phút để Firestore sync
- Kiểm tra console logs xem có lỗi không

---

Made with ❤️ for T-Zone Project

