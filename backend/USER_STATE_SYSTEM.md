# User State System Documentation

## 🎯 Tổng quan

Hệ thống User State được thiết kế để phân biệt và xử lý các trạng thái khác nhau của user:

1. **Brand New User** - User mới đăng ký, chưa có hoạt động nào
2. **Active User** - User đã có hoạt động, hiển thị dữ liệu mới nhất
3. **Inactive User** - User đã từng hoạt động nhưng không có hoạt động gần đây

## 🏗️ Kiến trúc

### Backend Services

#### `UserInitService`
- **Khởi tạo user mới:** Tạo dữ liệu mặc định cho user mới
- **Kiểm tra trạng thái:** Phân biệt user mới vs user đã sử dụng
- **Theo dõi hoạt động:** Cập nhật trạng thái khi user có hoạt động

#### API Endpoints

```typescript
// Kiểm tra trạng thái user
GET /api/auth/user-state/:username
Response: {
  isNewUser: boolean,
  hasActivity: boolean,
  lastActivityDate: string | null,
  userState: 'brand_new' | 'inactive' | 'active'
}

// Cập nhật hoạt động user
POST /api/auth/update-activity
Body: { username: string, activityType: string }

// Đánh dấu user không còn mới
POST /api/auth/mark-established
Body: { username: string }
```

### Frontend Services

#### `UserStateService`
- **Kiểm tra trạng thái:** Gọi API để lấy thông tin user state
- **Cập nhật hoạt động:** Thông báo backend khi user có hoạt động mới
- **Listener system:** Theo dõi thay đổi trạng thái real-time

#### `useUserState` Hook
```typescript
const {
  userState,
  loading,
  error,
  isNewUser,
  hasActivity,
  userStateType,
  shouldShowOnboarding,
  shouldShowWelcomeScreen,
  updateActivity,
  markAsEstablished
} = useUserState(username);
```

#### `UserStateIndicator` Component
- Hiển thị trạng thái user với icon và màu sắc phù hợp
- Nút đánh dấu user không còn mới
- Thông báo phù hợp với từng trạng thái

## 🎨 Giao diện theo trạng thái

### Brand New User (🆕)
- **Màu:** Xanh lá (Green)
- **Hiển thị:** Onboarding, hướng dẫn sử dụng
- **Thông báo:** "Chào mừng bạn đến với T-Zone! Hãy bắt đầu hành trình sức khỏe của bạn."

### Active User (✅)
- **Màu:** Xanh dương (Blue)
- **Hiển thị:** Dữ liệu mới nhất, dashboard đầy đủ
- **Thông báo:** "Chào mừng bạn trở lại! Lần hoạt động cuối: [ngày]"

### Inactive User (⏸️)
- **Màu:** Vàng (Yellow)
- **Hiển thị:** Welcome back screen, khuyến khích hoạt động
- **Thông báo:** "Chào mừng bạn trở lại! Hãy tiếp tục hành trình sức khỏe của bạn."

## 🔄 Luồng hoạt động

### 1. User đăng ký mới
```
Register → UserInitService.initializeNewUser() → 
Firestore với isNewUser: true → 
Welcome notification → 
Frontend hiển thị onboarding
```

### 2. User có hoạt động đầu tiên
```
User activity → UserStateService.updateActivity() → 
Backend cập nhật isNewUser: false → 
Frontend chuyển sang hiển thị dữ liệu
```

### 3. User trở lại sau thời gian dài
```
Login → UserStateService.checkUserState() → 
Phân biệt active/inactive → 
Frontend hiển thị phù hợp
```

## 📊 Dữ liệu theo dõi

### Hoạt động được theo dõi:
- **Running:** Chạy bộ, đi bộ
- **Nutrition:** Ăn uống, ghi nhận bữa ăn
- **Meditation:** Thiền định
- **Workout:** Tập luyện

### Metrics được cập nhật:
- `totalRuns`, `totalMeals`, `totalSessions`, `totalWorkouts`
- `lastRunDate`, `lastMealDate`, `lastSessionDate`
- `isNewUser`, `updatedAt`

## 🚀 Cách sử dụng

### Backend
```typescript
// Khởi tạo user mới
await UserInitService.initializeNewUser(userData);

// Kiểm tra trạng thái
const state = await UserInitService.checkUserState(username);

// Cập nhật hoạt động
await UserInitService.updateUserActivity(username, 'running');
```

### Frontend
```typescript
// Sử dụng hook
const { userState, updateActivity } = useUserState(username);

// Cập nhật hoạt động khi user thực hiện
await updateActivity('running');

// Hiển thị component
<UserStateIndicator username={username} />
```

## 🎯 Lợi ích

1. **Trải nghiệm cá nhân hóa:** Mỗi user thấy giao diện phù hợp với trạng thái
2. **Onboarding hiệu quả:** User mới được hướng dẫn chi tiết
3. **Retention tốt hơn:** User cũ được chào đón phù hợp
4. **Dữ liệu chính xác:** Phân biệt rõ user mới vs user đã sử dụng
5. **Analytics tốt hơn:** Theo dõi được hành vi user theo từng giai đoạn

## 🔧 Cấu hình

### Environment Variables
```env
# Backend
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=tzone_app

# Frontend
VITE_API_URL=http://localhost:3000
```

### Firestore Rules
```javascript
// Cho phép user đọc/ghi dữ liệu của chính mình
match /users/{username} {
  allow read, write: if request.auth != null && request.auth.token.username == username;
}
```

## 📝 Notes

- Hệ thống tự động cập nhật `isNewUser: false` khi user có hoạt động đầu tiên
- Frontend có thể override trạng thái bằng cách gọi `markAsEstablished()`
- Tất cả hoạt động đều được log để debug
- Hệ thống có thể mở rộng thêm các loại hoạt động khác
