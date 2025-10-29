# 🔥 Firebase + MySQL Integration Setup

## 📋 Tổng quan
Hệ thống khảo sát đã được tích hợp hoàn chỉnh với Firebase và MySQL để lưu trữ dữ liệu.

## 🏗️ Kiến trúc hệ thống

```
Frontend (React) 
    ↓
Firebase Firestore (Primary Storage)
    ↓
Backend API (/api/survey/sync)
    ↓
MySQL Database (Secondary Storage)
```

## 🔥 Firebase Integration

### 1. Cấu hình Firebase
Firebase đã được cấu hình sẵn trong `src/lib/firebase.ts`:
- Project ID: `tzone-0273`
- Authentication: Enabled
- Firestore: Enabled

### 2. Survey Service (Frontend)
```typescript
// src/services/surveyService.ts
- saveSurveyData()     // Lưu vào Firebase
- getSurveyData()      // Lấy từ Firebase
- updateSurveyData()   // Cập nhật Firebase
- markSurveyCompleted() // Đánh dấu hoàn thành
- markSurveySkipped()  // Đánh dấu bỏ qua
- syncToBackend()      // Sync với MySQL
```

### 3. Data Structure trong Firebase
```
users/{userId}/surveyData/main
├── gender: string
├── age: number
├── height_cm: number
├── weight_kg: number
├── bmi: number
├── activity_level: string
├── diet_type: string
├── eating_habits: array
├── food_allergies: string
├── goals: array
├── preferred_workout_days: number
├── preferred_time: string
├── survey_completed: boolean
├── survey_skipped: boolean
├── completed_at: timestamp
├── updatedAt: timestamp
├── syncedToBackend: boolean
└── syncedAt: timestamp
```

## 🗄️ MySQL Integration

### 1. Database Schema
```sql
-- Chạy file: backend/database/survey_schema.sql
CREATE TABLE user_surveys (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id VARCHAR(255) NOT NULL,
    gender ENUM('male', 'female', 'other', 'prefer_not_to_say'),
    age INT,
    height_cm INT,
    weight_kg DECIMAL(5,2),
    bmi DECIMAL(4,1) GENERATED ALWAYS AS (...),
    activity_level ENUM('sedentary', 'light', 'moderate', 'active', 'very_active'),
    diet_type ENUM('normal', 'vegetarian', 'vegan', 'keto', 'low_carb', 'other'),
    eating_habits JSON,
    food_allergies TEXT,
    goals JSON,
    preferred_workout_days INT,
    preferred_time ENUM('morning', 'afternoon', 'evening', 'night'),
    survey_completed BOOLEAN DEFAULT FALSE,
    survey_skipped BOOLEAN DEFAULT FALSE,
    completed_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY unique_user_survey (user_id)
);
```

### 2. Backend API Endpoints
```
POST /api/survey/sync          # Sync từ Firebase → MySQL
GET  /api/survey/:userId       # Lấy survey data từ MySQL
PUT  /api/survey/:userId       # Cập nhật survey data trong MySQL
GET  /api/survey/admin/statistics # Thống kê survey (admin)
```

### 3. MySQL Service (Backend)
```typescript
// backend/src/services/surveyService.ts
- saveSurveyData()     // Lưu vào MySQL
- getSurveyData()      // Lấy từ MySQL
- updateSurveyData()   // Cập nhật MySQL
- deleteSurveyData()   // Xóa khỏi MySQL
- getSurveyStatistics() // Thống kê
```

## 🚀 Setup Instructions

### 1. Frontend Setup
```bash
# Dependencies đã có sẵn
npm install firebase framer-motion

# Không cần cài thêm gì
```

### 2. Backend Setup
```bash
cd backend

# Cài dependencies (nếu chưa có)
npm install mysql2

# Chạy database schema
mysql -u username -p database_name < database/survey_schema.sql
```

### 3. Environment Variables
```env
# Backend .env
DB_HOST=localhost
DB_USER=your_username
DB_PASSWORD=your_password
DB_NAME=your_database
FIREBASE_PROJECT_ID=tzone-0273
```

## 🔄 Data Flow

### 1. User hoàn thành survey
```
1. User điền survey → Frontend
2. Lưu vào localStorage (backup)
3. Lưu vào Firebase Firestore
4. Gọi API /api/survey/sync
5. Backend lưu vào MySQL
6. Đánh dấu syncedToBackend = true
```

### 2. User đăng nhập lại
```
1. Check Firebase Firestore
2. Nếu có data → Load từ Firebase
3. Nếu không có → Check localStorage
4. Hiển thị survey prompt nếu chưa hoàn thành
```

### 3. Auto-save trong quá trình
```
1. User thay đổi data → updateSurveyData()
2. Auto-save vào Firebase
3. Không sync MySQL cho đến khi hoàn thành
```

## 🧪 Testing

### 1. Test Frontend
```bash
# Chạy dev server
npm run dev

# Test survey
http://localhost:5175/survey-test
```

### 2. Test Backend API
```bash
# Chạy backend
cd backend && npm run dev

# Test API endpoints
curl -X POST http://localhost:3000/api/survey/sync \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_FIREBASE_TOKEN" \
  -d '{"userId":"test-user","surveyData":{...}}'
```

### 3. Test Database
```sql
-- Kiểm tra data trong MySQL
SELECT * FROM user_surveys WHERE user_id = 'test-user';

-- Kiểm tra thống kê
SELECT * FROM survey_gender_stats;
SELECT * FROM survey_activity_stats;
```

## 📊 Monitoring & Analytics

### 1. Firebase Console
- Vào Firebase Console → Firestore
- Xem collection `users/{userId}/surveyData`
- Monitor real-time updates

### 2. MySQL Queries
```sql
-- Tổng số survey
SELECT COUNT(*) FROM user_surveys;

-- Survey hoàn thành
SELECT COUNT(*) FROM user_surveys WHERE survey_completed = TRUE;

-- Thống kê theo giới tính
SELECT * FROM survey_gender_stats;

-- Thống kê theo mức độ hoạt động
SELECT * FROM survey_activity_stats;
```

### 3. Backend Logs
```bash
# Xem logs backend
tail -f backend/logs/app.log

# Logs sẽ hiển thị:
# ✅ Survey data saved to Firebase
# ✅ Survey data synced to MySQL
# ❌ Error saving survey data
```

## 🔧 Troubleshooting

### 1. Firebase Connection Issues
```typescript
// Check Firebase config
import { getFirebase } from './lib/firebase';
const { auth, db } = getFirebase();
console.log('Firebase connected:', !!db);
```

### 2. MySQL Connection Issues
```typescript
// Check MySQL connection
import { getDbConnection } from './config/db';
const connection = await getDbConnection();
console.log('MySQL connected:', !!connection);
```

### 3. API Endpoint Issues
```bash
# Test API health
curl http://localhost:3000/api/survey/admin/statistics

# Check authentication
curl -H "Authorization: Bearer TOKEN" http://localhost:3000/api/survey/user123
```

## 🚀 Production Deployment

### 1. Firebase Rules
```javascript
// firestore.rules
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/surveyData/{document} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

### 2. MySQL Production
```sql
-- Tạo indexes cho performance
CREATE INDEX idx_user_surveys_user_id ON user_surveys(user_id);
CREATE INDEX idx_user_surveys_completed ON user_surveys(survey_completed);
CREATE INDEX idx_user_surveys_created_at ON user_surveys(created_at);
```

### 3. Environment Variables
```env
# Production
NODE_ENV=production
DB_HOST=your-production-host
DB_USER=your-production-user
DB_PASSWORD=your-production-password
FIREBASE_PROJECT_ID=tzone-0273
```

## 📈 Performance Optimization

### 1. Firebase
- Sử dụng batch writes cho multiple updates
- Implement offline persistence
- Cache frequently accessed data

### 2. MySQL
- Sử dụng connection pooling
- Implement query optimization
- Add proper indexes

### 3. API
- Implement rate limiting
- Add request caching
- Use compression

## 🔒 Security

### 1. Firebase Security
- User authentication required
- User can only access their own data
- Input validation on frontend

### 2. MySQL Security
- Parameterized queries (prevent SQL injection)
- User authentication via Firebase token
- Input validation on backend

### 3. API Security
- Firebase token authentication
- Rate limiting
- Input sanitization

---

**Status**: ✅ Firebase + MySQL Integration Complete  
**Version**: 1.0.0  
**Last Updated**: 2024
