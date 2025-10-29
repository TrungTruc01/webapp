# Firebase Integration cho Mobile Components

## Tổng quan

Dự án đã được tích hợp Firebase hoàn toàn cho tất cả các component mobile, bao gồm:

- **Firebase Authentication** - Xác thực người dùng
- **Firestore Database** - Lưu trữ dữ liệu real-time
- **Firebase Storage** - Lưu trữ file và hình ảnh
- **Firebase Analytics** - Theo dõi và phân tích

## Cấu trúc Files

### Services
- `src/services/firebaseService.ts` - Service chính để tương tác với Firebase
- `src/services/firebaseAuth.ts` - Service xác thực Firebase
- `src/lib/firebase.ts` - Cấu hình Firebase

### Hooks
- `src/hooks/useFirebase.ts` - React hooks để sử dụng Firebase services
- `src/services/userData.tsx` - Hook quản lý dữ liệu người dùng

### Components
- `src/components/MobileFirebaseIntegration.tsx` - Component tổng hợp cho mobile
- `src/components/FirebaseIntegration.tsx` - Component tích hợp Firebase chung

## Các Component Mobile đã tích hợp Firebase

### 1. Challenges (`src/components/mobile/Challenges.tsx`)
- ✅ Sử dụng `useChallenges()` và `useUserChallenges()`
- ✅ Tham gia thử thách và cập nhật tiến độ
- ✅ Hiển thị danh sách thử thách từ Firestore

### 2. Profile (`src/components/mobile/Profile.tsx`)
- ✅ Sử dụng `useUserProfile()` và `useActivityLogs()`
- ✅ Hiển thị thông tin người dùng từ Firebase
- ✅ Quản lý kế hoạch và hoạt động

### 3. Meditation (`src/components/mobile/Meditation.tsx`)
- ✅ Sử dụng `useMeditationSessions()`
- ✅ Lưu trữ phiên thiền vào Firebase
- ✅ Theo dõi tiến độ thiền định

### 4. Nutrition (`src/components/mobile/Nutrition.tsx`)
- ✅ Sử dụng `useNutritionEntries()`
- ✅ Lưu trữ thông tin dinh dưỡng
- ✅ Theo dõi calories và macros

### 5. Workout (`src/components/mobile/Workout.tsx`)
- ✅ Sử dụng `useWorkoutSessions()`
- ✅ Lưu trữ phiên tập luyện
- ✅ Theo dõi bài tập và tiến độ

### 6. Reports (`src/components/mobile/Reports.tsx`)
- ✅ Sử dụng `useUserStats()` và `useActivityLogs()`
- ✅ Hiển thị thống kê từ Firebase
- ✅ Tạo báo cáo dựa trên dữ liệu thực

### 7. Home (`src/components/mobile/Home.tsx`)
- ✅ Sử dụng `useUserProfile()` và `useAuth()`
- ✅ Hiển thị thông tin người dùng từ Firebase

## Cách sử dụng

### 1. Sử dụng Firebase Hooks

```tsx
import { useAuth, useUserProfile, useActivityLogs } from '../hooks/useFirebase'

function MyComponent() {
  const { user, isAuthenticated } = useAuth()
  const { profile, updateProfile } = useUserProfile()
  const { logs, addLog } = useActivityLogs()

  // Sử dụng các hooks này để tương tác với Firebase
}
```

### 2. Sử dụng Mobile Firebase Context

```tsx
import { useMobileFirebase, MobileAuthGuard } from '../components/MobileFirebaseIntegration'

function MyMobileComponent() {
  const { 
    isAuthenticated, 
    profile, 
    activityLogs, 
    addActivityLog,
    userStats 
  } = useMobileFirebase()

  return (
    <MobileAuthGuard>
      {/* Nội dung chỉ hiển thị khi đã đăng nhập */}
    </MobileAuthGuard>
  )
}
```

### 3. Thêm hoạt động mới

```tsx
const handleAddActivity = async () => {
  try {
    await addActivityLog({
      type: 'running',
      title: 'Chạy bộ buổi sáng',
      description: 'Chạy bộ 5km trong công viên',
      duration: 30,
      distance: 5,
      calories: 300,
      date: new Date()
    })
    alert('Đã thêm hoạt động thành công!')
  } catch (error) {
    console.error('Error adding activity:', error)
  }
}
```

## Cấu trúc Database Firestore

### Collections

1. **users** - Thông tin người dùng
   ```typescript
   {
     uid: string
     username: string
     fullName: string
     email: string
     phone?: string
     gender?: 'male' | 'female' | 'other'
     // ... other fields
   }
   ```

2. **activity_logs** - Nhật ký hoạt động
   ```typescript
   {
     userId: string
     type: 'running' | 'meditation' | 'workout' | 'nutrition'
     title: string
     description?: string
     duration?: number
     distance?: number
     calories?: number
     date: Timestamp
   }
   ```

3. **challenges** - Thử thách
   ```typescript
   {
     title: string
     description: string
     type: 'running' | 'meditation' | 'workout' | 'nutrition'
     targetValue: number
     targetUnit: string
     duration: number
     difficulty: 'easy' | 'medium' | 'hard'
     isActive: boolean
   }
   ```

4. **user_challenges** - Thử thách của người dùng
   ```typescript
   {
     userId: string
     challengeId: string
     progress: number
     currentValue: number
     status: 'active' | 'completed' | 'paused'
     startDate: Timestamp
   }
   ```

5. **meditation_sessions** - Phiên thiền
6. **nutrition_entries** - Mục dinh dưỡng
7. **workout_sessions** - Phiên tập luyện
8. **achievements** - Thành tích
9. **notifications** - Thông báo

## Tính năng đã tích hợp

### ✅ Authentication
- Đăng nhập/đăng ký với email/password
- Quản lý trạng thái đăng nhập
- Bảo vệ routes yêu cầu đăng nhập

### ✅ Real-time Data
- Đồng bộ dữ liệu real-time với Firestore
- Cập nhật tự động khi có thay đổi
- Offline support

### ✅ Activity Tracking
- Theo dõi hoạt động thể thao
- Lưu trữ lịch sử hoạt động
- Thống kê và báo cáo

### ✅ User Management
- Quản lý profile người dùng
- Cập nhật thông tin cá nhân
- Lưu trữ preferences

### ✅ Challenges & Achievements
- Hệ thống thử thách
- Theo dõi tiến độ
- Thành tích và huy hiệu

### ✅ Notifications
- Thông báo real-time
- Quản lý trạng thái đã đọc
- Push notifications

## Lưu ý quan trọng

1. **Security Rules**: Đảm bảo Firestore security rules được cấu hình đúng
2. **Error Handling**: Tất cả Firebase operations đều có error handling
3. **Loading States**: Sử dụng loading states để cải thiện UX
4. **Offline Support**: Firebase tự động cache dữ liệu offline
5. **Performance**: Sử dụng pagination cho danh sách lớn

## Troubleshooting

### Lỗi thường gặp

1. **Firebase not initialized**
   - Kiểm tra file `src/lib/firebase.ts`
   - Đảm bảo config Firebase đúng

2. **Permission denied**
   - Kiểm tra Firestore security rules
   - Đảm bảo user đã đăng nhập

3. **Network errors**
   - Kiểm tra kết nối internet
   - Firebase sẽ tự động retry

4. **Data not syncing**
   - Kiểm tra Firestore indexes
   - Đảm bảo queries đúng syntax

## Kết luận

Firebase đã được tích hợp hoàn toàn vào tất cả mobile components. Hệ thống hiện tại hỗ trợ:

- ✅ Authentication đầy đủ
- ✅ Real-time data synchronization
- ✅ Offline support
- ✅ Error handling
- ✅ Performance optimization
- ✅ Security best practices

Tất cả components mobile giờ đây có thể sử dụng Firebase một cách nhất quán và hiệu quả.
