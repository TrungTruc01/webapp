# 🏃‍♂️ T-Zone - Ứng Dụng Fitness & Wellness Toàn Diện

## 📋 Giới Thiệu Dự Án

**T-Zone** là một ứng dụng web toàn diện về sức khỏe và thể dục, được xây dựng để giúp người dùng theo dõi, quản lý và cải thiện sức khỏe của mình một cách khoa học và hiệu quả. Dự án tích hợp nhiều tính năng từ tập luyện thể dục, chạy bộ với GPS, thiền định, dinh dưỡng, đến hệ thống thử thách và AI chat hỗ trợ.

## 🎯 Mục Tiêu Dự Án

- Cung cấp một nền tảng tập trung để quản lý sức khỏe và thể dục
- Theo dõi hoạt động thể chất với độ chính xác cao (GPS, calories, thời gian)
- Khuyến khích người dùng duy trì thói quen lành mạnh thông qua hệ thống thử thách và thành tích
- Hỗ trợ người dùng với AI chat thông minh và gợi ý cá nhân hóa
- Quản lý nội dung và người dùng hiệu quả thông qua hệ thống admin

## ✨ Tính Năng Chính

### 🏋️‍♂️ Theo Dõi Tập Luyện
- Thư viện bài tập đa dạng (Cardio, Strength, Yoga, Flexibility, Sports)
- Theo dõi lịch sử tập luyện chi tiết
- Tính toán calories tiêu thụ tự động
- Hướng dẫn video và hình ảnh cho từng bài tập
- Phân loại theo nhóm cơ và độ khó

### 🏃‍♂️ Chạy Bộ với GPS
- Theo dõi vị trí GPS thời gian thực
- Hiển thị bản đồ với lộ trình chi tiết (sử dụng Leaflet & OpenStreetMap)
- Tính toán quãng đường, tốc độ trung bình/tối đa
- Theo dõi độ cao và elevation gain
- Lưu trữ lịch sử chạy bộ với dữ liệu GPS đầy đủ
- Thống kê chi tiết về hoạt động chạy bộ

### 🧘‍♀️ Thiền Định
- Thư viện bài thiền đa dạng (thiền tập trung, thư giãn, hít thở, chánh niệm, yoga)
- Phân loại theo cấp độ (dễ/trung bình/khó)
- Theo dõi phiên thiền và streak
- Thống kê thời gian thiền theo tuần/tháng
- Tích hợp YouTube để thêm bài thiền từ video

### 🥗 Dinh Dưỡng
- Nhật ký dinh dưỡng hàng ngày
- Theo dõi calories và macros (protein, carbs, fat)
- Gợi ý bữa ăn thông minh với AI
- Quản lý chế độ ăn và thói quen ăn uống
- Theo dõi mục tiêu dinh dưỡng

### 🎯 Thử Thách & Thành Tích
- Hệ thống thử thách đa dạng (chạy bộ, thiền, dinh dưỡng, sức mạnh, cardio)
- Theo dõi tiến độ hoàn thành thử thách
- Hệ thống thành tích và badges
- Bảng xếp hạng người dùng
- Điểm thưởng và phần thưởng

### 💬 AI Chat & Hỗ Trợ
- AI Chat thông minh với 9 API keys được phân chia theo tính năng
- Gợi ý cá nhân hóa về tập luyện, dinh dưỡng, sức khỏe
- AI Companion với tính năng nhắc nhở
- Load balancing tự động cho chat
- Tích hợp OpenAI API

### 📊 Báo Cáo & Thống Kê
- Dashboard tổng quan với các chỉ số sức khỏe
- Biểu đồ hoạt động theo tuần/tháng/năm
- Thống kê calories, quãng đường, thời gian tập luyện
- Báo cáo chi tiết về tiến độ
- Xuất báo cáo ra CSV/Excel

### 👤 Quản Lý Người Dùng
- Hệ thống đăng nhập/đăng ký với Firebase Authentication
- Hồ sơ người dùng chi tiết
- Khảo sát onboarding để cá nhân hóa trải nghiệm
- Quản lý mục tiêu và kế hoạch tập luyện
- Lịch sử hoạt động đầy đủ

### 🔔 Thông Báo
- Push notifications với Firebase Cloud Messaging
- Thông báo về thử thách, thành tích, nhắc nhở
- Service Worker cho offline support
- Quản lý thông báo trong ứng dụng

### 🛠️ Hệ Thống Admin
- Dashboard quản trị với thống kê tổng quan
- Quản lý người dùng (thêm, sửa, xóa, phân quyền)
- Quản lý bài tập và bài thiền
- Quản lý thử thách và thành tích
- Quản lý hoạt động chạy bộ
- Gửi thông báo đến người dùng
- Hỗ trợ người dùng qua ticket system
- Xuất báo cáo và dữ liệu

## 🛠️ Công Nghệ Sử Dụng

### Frontend
- **React 18** với TypeScript
- **Vite** - Build tool hiện đại
- **Material-UI (MUI)** - UI component library
- **React Router** - Điều hướng
- **Framer Motion** - Animations
- **Leaflet & React-Leaflet** - Bản đồ GPS
- **Recharts** - Biểu đồ và thống kê
- **Firebase SDK** - Tích hợp Firebase

### Backend
- **Node.js** với Express
- **TypeScript** - Type safety
- **MySQL** - Database quan hệ
- **Firebase Admin SDK** - Quản lý Firebase từ backend
- **Cloudinary** - Lưu trữ và xử lý hình ảnh
- **Multer** - Upload file
- **Helmet** - Bảo mật
- **CORS** - Cross-origin resource sharing

### Database
- **Firebase Firestore** - NoSQL database cho dữ liệu real-time
- **MySQL** - Relational database cho analytics và backup
- **Firebase Storage** - Lưu trữ file và media

### Services & APIs
- **Firebase Authentication** - Xác thực người dùng
- **Firebase Cloud Messaging** - Push notifications
- **OpenAI API** - AI chat và gợi ý
- **YouTube API** - Tích hợp video YouTube
- **OpenStreetMap** - Bản đồ miễn phí

### DevOps & Deployment
- **Docker** - Containerization
- **Firebase Hosting** - Hosting frontend
- **Railway/Render** - Hosting backend
- **Git** - Version control

## 📁 Cấu Trúc Dự Án

```
webapp/
├── t-zone/                 # Frontend React application
│   ├── src/
│   │   ├── components/     # React components
│   │   │   ├── admin/      # Admin dashboard components
│   │   │   ├── desktop/    # Desktop layout components
│   │   │   ├── mobile/     # Mobile components
│   │   │   ├── auth/       # Authentication components
│   │   │   └── survey/     # Survey/onboarding components
│   │   ├── services/       # Business logic & API services
│   │   ├── hooks/          # Custom React hooks
│   │   ├── utils/          # Utility functions
│   │   └── App.tsx         # Main app component
│   ├── public/             # Static assets
│   ├── functions/          # Firebase Cloud Functions
│   └── package.json
│
├── backend/                # Backend Node.js API
│   ├── src/
│   │   ├── controllers/    # Request handlers
│   │   ├── models/         # Data models
│   │   ├── routes/         # API routes
│   │   ├── services/       # Business logic
│   │   ├── middlewares/    # Express middlewares
│   │   └── config/         # Configuration files
│   ├── database/           # Database schemas & migrations
│   ├── scripts/            # Utility scripts
│   └── package.json
│
└── README.md               # File này
```

## 🚀 Cài Đặt & Chạy Dự Án

### Yêu Cầu Hệ Thống
- Node.js >= 18.x
- npm hoặc yarn
- MySQL >= 8.0
- Firebase account
- Git

### Cài Đặt Frontend

```bash
cd t-zone
npm install
npm run dev
```

Frontend sẽ chạy tại `http://localhost:5176`

### Cài Đặt Backend

```bash
cd backend
npm install
npm run dev
```

Backend sẽ chạy tại `http://localhost:3000` (hoặc port được cấu hình)

### Cấu Hình Môi Trường

Tạo file `.env` trong thư mục `backend/` và `t-zone/` với các biến môi trường cần thiết:

```env
# Firebase
FIREBASE_API_KEY=your_api_key
FIREBASE_AUTH_DOMAIN=your_auth_domain
FIREBASE_PROJECT_ID=your_project_id

# MySQL
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=tzone_db

# OpenAI
OPENAI_API_KEY=your_openai_key

# Cloudinary
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

## 📱 Tính Năng Nổi Bật

### 1. Responsive Design
- Giao diện tối ưu cho cả mobile và desktop
- Material-UI responsive components
- Touch-friendly cho mobile

### 2. Real-time Updates
- Cập nhật dữ liệu real-time với Firestore
- Synchronization giữa Firebase và MySQL
- Offline support với Service Worker

### 3. Security
- Firebase Security Rules cho Firestore
- Authentication với Firebase Auth
- Role-based access control (User/Admin)
- SQL injection prevention với prepared statements

### 4. Performance
- Code splitting và lazy loading
- Image optimization với Cloudinary
- Database indexing và query optimization
- Caching strategies

## 🎓 Mục Đích Học Tập

Dự án này được phát triển như một **Báo Cáo Tốt Nghiệp** (BCTN) cho năm 5, học kỳ 1, với mục đích:

- Áp dụng kiến thức về phát triển web full-stack
- Tích hợp nhiều công nghệ hiện đại (React, Node.js, Firebase, MySQL)
- Xây dựng một ứng dụng thực tế với đầy đủ tính năng
- Quản lý dự án với Git và các công cụ DevOps
- Tối ưu hóa performance và security

## 📚 Tài Liệu Tham Khảo

- [React Documentation](https://react.dev/)
- [Firebase Documentation](https://firebase.google.com/docs)
- [Material-UI Documentation](https://mui.com/)
- [MySQL Documentation](https://dev.mysql.com/doc/)
- [TypeScript Documentation](https://www.typescriptlang.org/docs/)

## 👥 Đóng Góp

Dự án này được phát triển bởi sinh viên năm 5, học kỳ 1, chuyên ngành Công nghệ Thông tin.

## 📄 License

Dự án này được phát triển cho mục đích học tập và nghiên cứu.

---

**T-Zone** - Nơi bạn bắt đầu hành trình sức khỏe của mình! 🏃‍♂️💪🧘‍♀️



# T_Zone
