# 🚀 Quick Start - Survey System

## 📋 Tổng quan
Hệ thống khảo sát người dùng mới (Onboarding Survey) đã được triển khai hoàn chỉnh với đầy đủ tính năng theo yêu cầu.

## 🎯 Các tính năng đã hoàn thành

### ✅ Core Features
- [x] **Multi-step Form**: 7 bước khảo sát với UI/UX tối ưu
- [x] **Dark Theme**: Giao diện tối với điểm nhấn màu mint (#00e6a8)
- [x] **Responsive Design**: Tương thích mobile và desktop
- [x] **Smooth Animations**: Framer Motion animations mượt mà
- [x] **Auto-save**: Lưu tạm vào localStorage, restore khi quay lại
- [x] **Progress Tracking**: Thanh tiến trình rõ ràng
- [x] **Confetti Animation**: Hiệu ứng chúc mừng khi hoàn thành

### ✅ Survey Steps
1. **Giới tính & Tuổi** - Chọn giới tính, nhập tuổi
2. **Thông tin cơ thể** - Chiều cao, cân nặng, tính BMI
3. **Mức độ hoạt động** - 5 mức độ từ ít vận động đến rất năng động
4. **Thói quen ăn uống** - Chế độ ăn, thói quen, dị ứng
5. **Mục tiêu sức khỏe** - Chọn tối đa 3 mục tiêu
6. **Kế hoạch tập luyện** - Số ngày/tuần, thời gian (tùy chọn)
7. **Tóm tắt & Hoàn tất** - Xem lại và hoàn tất

### ✅ Technical Features
- [x] **TypeScript**: Full type safety
- [x] **Context API**: State management
- [x] **Local Storage**: Auto-save và restore
- [x] **Validation**: Form validation cho từng bước
- [x] **Error Handling**: Graceful error handling
- [x] **Accessibility**: Keyboard navigation, screen reader support

## 🚀 Cách test

### 1. Test cơ bản
```bash
# Chạy dev server
npm run dev

# Truy cập test page
http://localhost:5175/survey-test
```

### 2. Test trong app
```bash
# Truy cập demo page
http://localhost:5175/survey
```

### 3. Test integration
```tsx
// Trong component của bạn
import { SurveyProvider, SurveyPrompt } from './components/survey';

function YourComponent() {
  return (
    <SurveyProvider userId="your-user-id">
      <YourAppContent />
      <SurveyPrompt /> {/* Hiển thị prompt nếu chưa hoàn thành */}
    </SurveyProvider>
  );
}
```

## 📁 File Structure
```
src/components/survey/
├── index.ts                    # Export tất cả
├── SurveyModal.tsx             # Modal chính
├── SurveyProvider.tsx          # Context provider
├── SurveyPrompt.tsx            # Prompt component
├── SurveyDemo.tsx              # Demo page
├── SurveyTestPage.tsx          # Test page
├── SurveyWrapper.tsx           # Wrapper component
├── ProgressBar.tsx             # Progress bar
├── OptionCard.tsx              # Option selection
├── NumericInput.tsx            # Number input
├── MultiSelectChips.tsx        # Multi-select
├── ConfettiAnimation.tsx       # Confetti effect
├── steps/                      # Survey steps
│   ├── Step1GenderAge.tsx
│   ├── Step2BodyInfo.tsx
│   ├── Step3ActivityLevel.tsx
│   ├── Step4DietHabits.tsx
│   ├── Step5HealthGoals.tsx
│   ├── Step6Preferences.tsx
│   └── Step7Summary.tsx
├── README.md                   # Full documentation
└── QUICK_START.md              # This file
```

## 🎨 Styling
- **Theme**: Dark mode (#0f0f0f)
- **Accent**: Mint green (#00e6a8)
- **Font**: Inter/Poppins
- **Animations**: Framer Motion
- **Responsive**: Mobile-first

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
/>
```

## 🚀 Next Steps

### 1. Firebase Integration
```tsx
// Implement trong useSurvey hook
const saveSurveyToFirebase = async (data: SurveyData) => {
  try {
    await setDoc(doc(db, 'users', userId, 'surveyData'), data);
    // Sync với MySQL backend
    await fetch('/api/sync-survey', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  } catch (error) {
    console.error('Error saving survey:', error);
  }
};
```

### 2. Backend Integration
- Tạo API endpoint `/api/sync-survey`
- Đồng bộ dữ liệu với MySQL
- Xử lý error và retry logic

### 3. Production Deployment
- Build project: `npm run build`
- Deploy lên hosting platform
- Cấu hình Firebase rules
- Setup MySQL backend sync

## 🐛 Troubleshooting

### Survey không hiển thị
- Kiểm tra `isVisible` state
- Verify SurveyProvider setup

### Data không lưu
- Check localStorage permissions
- Verify Firebase configuration

### Animation lag
- Reduce particle count trong ConfettiAnimation
- Optimize Framer Motion settings

## 📊 Performance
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

**Status**: ✅ Hoàn thành  
**Version**: 1.0.0  
**Last Updated**: 2024
