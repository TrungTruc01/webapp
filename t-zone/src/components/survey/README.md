# 🎯 Survey Components - Onboarding Survey System

Hệ thống khảo sát người dùng mới (Onboarding Survey) được thiết kế để cá nhân hóa trải nghiệm trong Web App theo mục tiêu sức khỏe của người dùng.

## 🚀 Tính năng chính

- **Multi-step Form**: 7 bước khảo sát với UI/UX tối ưu
- **Dark Theme**: Giao diện tối với điểm nhấn màu mint (#00e6a8)
- **Responsive Design**: Tương thích mobile và desktop
- **Smooth Animations**: Framer Motion animations mượt mà
- **Auto-save**: Lưu tạm vào localStorage, restore khi quay lại
- **Progress Tracking**: Thanh tiến trình rõ ràng
- **Confetti Animation**: Hiệu ứng chúc mừng khi hoàn thành
- **Firebase Integration**: Lưu trữ dữ liệu vào Firebase + MySQL

## 📁 Cấu trúc Components

```
src/components/survey/
├── index.ts                    # Export tất cả components
├── SurveyModal.tsx             # Modal chính chứa toàn bộ survey
├── SurveyProvider.tsx          # Context provider quản lý state
├── SurveyDemo.tsx              # Component demo để test
├── ProgressBar.tsx             # Thanh tiến trình
├── OptionCard.tsx              # Card chọn tùy chọn
├── NumericInput.tsx            # Input số
├── MultiSelectChips.tsx       # Chọn nhiều mục tiêu
├── ConfettiAnimation.tsx      # Animation confetti
└── steps/                      # Các bước khảo sát
    ├── Step1GenderAge.tsx      # Bước 1: Giới tính & Tuổi
    ├── Step2BodyInfo.tsx       # Bước 2: Thông tin cơ thể
    ├── Step3ActivityLevel.tsx  # Bước 3: Mức độ hoạt động
    ├── Step4DietHabits.tsx    # Bước 4: Thói quen ăn uống
    ├── Step5HealthGoals.tsx    # Bước 5: Mục tiêu sức khỏe
    ├── Step6Preferences.tsx   # Bước 6: Kế hoạch tập luyện
    └── Step7Summary.tsx       # Bước 7: Tóm tắt & Hoàn tất
```

## 🎨 Các bước khảo sát

### Bước 1 - Giới tính & Tuổi
- Chọn giới tính: Nam/Nữ/Khác/Không nói
- Nhập tuổi (13-100)

### Bước 2 - Thông tin cơ thể
- Chiều cao (cm)
- Cân nặng (kg)
- Tính toán BMI tự động

### Bước 3 - Mức độ hoạt động
- Ít vận động 🪑
- Nhẹ 🚶‍♂️
- Trung bình 🏋️
- Năng động 🏃
- Rất năng động ⚡

### Bước 4 - Thói quen ăn uống
- Chế độ ăn: Bình thường/Chay/Thuần chay/Keto/Low-carb/Khác
- Thói quen ăn uống (multi-select)
- Dị ứng thực phẩm (tùy chọn)

### Bước 5 - Mục tiêu sức khỏe
- Chọn tối đa 3 mục tiêu:
  - 📉 Giảm cân
  - 💪 Tăng cơ
  - ⚖️ Giữ cân
  - 💤 Cải thiện giấc ngủ
  - 😌 Giảm stress
  - 🌿 Sống lành mạnh
  - ⚡ Tăng năng lượng
  - 🤸 Tăng độ dẻo dai

### Bước 6 - Kế hoạch tập luyện (Tùy chọn)
- Số ngày tập/tuần (1-7)
- Thời gian tập ưa thích

### Bước 7 - Tóm tắt & Hoàn tất
- Hiển thị tất cả thông tin đã nhập
- Nút "Hoàn tất & Đi tới Dashboard 🚀"
- Confetti animation

## 🛠️ Cách sử dụng

### 1. Import và setup

```tsx
import { SurveyProvider, useSurveyContext } from './components/survey';

// Wrap app với SurveyProvider
function App() {
  return (
    <SurveyProvider userId="user-id">
      <YourAppContent />
    </SurveyProvider>
  );
}
```

### 2. Sử dụng trong component

```tsx
import { useSurveyContext } from './components/survey';

function YourComponent() {
  const { showSurvey, surveyState } = useSurveyContext();

  return (
    <div>
      <button onClick={showSurvey}>
        Bắt đầu khảo sát
      </button>
      
      {surveyState.isCompleted && (
        <div>Khảo sát đã hoàn thành!</div>
      )}
    </div>
  );
}
```

### 3. Tích hợp với Firebase

```tsx
// Trong useSurvey hook, implement Firebase save
const saveSurveyToFirebase = async (data: SurveyData) => {
  try {
    await setDoc(doc(db, 'users', userId, 'surveyData'), data);
    // Đồng bộ với MySQL backend
    await fetch('/api/sync-survey', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  } catch (error) {
    console.error('Error saving survey:', error);
  }
};
```

## 🎯 Data Structure

```typescript
interface SurveyData {
  // Bước 1
  gender: 'male' | 'female' | 'other' | 'prefer_not_to_say';
  age: number;
  
  // Bước 2
  height_cm: number;
  weight_kg: number;
  bmi?: number;
  
  // Bước 3
  activity_level: 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
  
  // Bước 4
  diet_type: 'normal' | 'vegetarian' | 'vegan' | 'keto' | 'low_carb' | 'other';
  eating_habits: string[];
  food_allergies?: string;
  
  // Bước 5
  goals: string[];
  
  // Bước 6
  preferred_workout_days?: number;
  preferred_time?: 'morning' | 'afternoon' | 'evening' | 'night';
  
  // Metadata
  completed_at?: Date;
  survey_completed: boolean;
  survey_skipped: boolean;
}
```

## 🎨 Styling

- **Theme**: Dark mode với màu chủ đạo #0f0f0f
- **Accent**: Mint green #00e6a8
- **Font**: Inter/Poppins
- **Animations**: Framer Motion
- **Responsive**: Mobile-first design

## 🔧 Customization

### Thay đổi số bước
```tsx
// Trong SurveyModal.tsx
const totalSteps = 7; // Thay đổi số bước
```

### Thêm bước mới
1. Tạo component trong `steps/`
2. Thêm vào `steps` array trong `SurveyModal.tsx`
3. Cập nhật validation logic

### Custom styling
```tsx
// Override CSS classes
<SurveyModal 
  className="custom-survey-modal"
  // Custom styles sẽ override default
/>
```

## 🚀 Deployment

1. Build project: `npm run build`
2. Deploy lên hosting platform
3. Cấu hình Firebase rules
4. Setup MySQL backend sync

## 📱 Mobile Optimization

- Touch-friendly buttons
- Swipe gestures (có thể thêm)
- Responsive breakpoints
- Optimized animations

## 🐛 Troubleshooting

### Survey không hiển thị
- Kiểm tra `isVisible` state
- Verify SurveyProvider setup

### Data không lưu
- Check Firebase configuration
- Verify localStorage permissions

### Animation lag
- Reduce particle count trong ConfettiAnimation
- Optimize Framer Motion settings

## 📈 Performance

- Lazy loading components
- Optimized animations
- Efficient state management
- Minimal re-renders

## 🔒 Security

- Validate input data
- Sanitize user inputs
- Secure Firebase rules
- Backend validation

---

**Tác giả**: T-Zone Development Team  
**Version**: 1.0.0  
**Last Updated**: 2024
