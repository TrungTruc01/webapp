# 🔗 Hướng dẫn liên kết Firebase & MySQL

## 📋 Tổng quan

T-Zone sử dụng **cấu trúc dữ liệu kép** để tận dụng ưu điểm của cả Firebase và MySQL:

### 🔥 Firebase (Firestore + Storage)
**Sử dụng cho:**
- ✅ Dữ liệu realtime (hoạt động người dùng, thông báo)
- ✅ File storage (video, hình ảnh, mô hình 3D)
- ✅ Dữ liệu NoSQL linh hoạt (exercises, challenges)
- ✅ Authentication & Session management

**Collections:**
```
📦 Firebase Firestore
├── users/                    # Thông tin user cơ bản
├── admin/                    # Admin users
├── exercises/                # Thư viện bài tập
├── challenges/               # Thử thách
├── achievements/             # Thành tích & huy hiệu
├── guides/                   # Hướng dẫn
├── media_library/            # Metadata của media files
├── run_activities/           # Hoạt động chạy bộ
├── admin_notifications/      # Thông báo hệ thống
└── support_tickets/          # Tickets hỗ trợ
```

### 🗄️ MySQL
**Sử dụng cho:**
- ✅ Dữ liệu quan hệ phức tạp
- ✅ Transactions & ACID compliance
- ✅ Reporting & Analytics
- ✅ User credentials & permissions

**Tables:**
```sql
📊 MySQL Database
├── users                     # Thông tin user đầy đủ
├── user_profiles            # Profile chi tiết
├── workout_logs             # Nhật ký tập luyện
├── nutrition_logs           # Nhật ký dinh dưỡng
├── leaderboard              # Bảng xếp hạng
├── user_achievements        # Thành tích của user
├── user_challenges          # Tham gia thử thách
└── system_settings          # Cấu hình hệ thống
```

---

## 🚀 Setup Firebase

### 1. Cài đặt Firebase Admin SDK

```bash
cd backend
npm install firebase-admin
```

### 2. Download Service Account Key

1. Vào [Firebase Console](https://console.firebase.google.com/)
2. Chọn project `tzone-0273`
3. Project Settings → Service Accounts
4. Generate new private key
5. Lưu file JSON vào `backend/serviceAccountKey.json`

### 3. Seed dữ liệu mẫu

```bash
# Seed tất cả dữ liệu mẫu
node backend/scripts/seed-firebase-data.js seed

# Xóa toàn bộ dữ liệu
node backend/scripts/seed-firebase-data.js clear

# Reset (xóa + seed lại)
node backend/scripts/seed-firebase-data.js reset
```

---

## 🔌 Kết nối MySQL

### 1. Cài đặt MySQL Driver

```bash
cd backend
npm install mysql2
```

### 2. Cấu hình Database

**File: `backend/.env`**
```env
# MySQL Configuration
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=tzone_db

# Firebase Admin
FIREBASE_PROJECT_ID=tzone-0273
FIREBASE_PRIVATE_KEY=...
FIREBASE_CLIENT_EMAIL=...
```

### 3. Tạo Database Schema

```sql
-- Create database
CREATE DATABASE IF NOT EXISTS tzone_db;
USE tzone_db;

-- Users table (sync with Firebase Auth)
CREATE TABLE users (
    id VARCHAR(128) PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    full_name VARCHAR(100),
    phone VARCHAR(20),
    gender ENUM('male', 'female', 'other'),
    date_of_birth DATE,
    role ENUM('user', 'admin') DEFAULT 'user',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_username (username),
    INDEX idx_email (email)
);

-- User profiles
CREATE TABLE user_profiles (
    user_id VARCHAR(128) PRIMARY KEY,
    height DECIMAL(5,2),
    weight DECIMAL(5,2),
    fitness_level ENUM('beginner', 'intermediate', 'advanced'),
    goals TEXT,
    total_points INT DEFAULT 0,
    total_workouts INT DEFAULT 0,
    total_distance DECIMAL(10,2) DEFAULT 0,
    streak_days INT DEFAULT 0,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Workout logs
CREATE TABLE workout_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id VARCHAR(128) NOT NULL,
    exercise_id VARCHAR(128),
    exercise_name VARCHAR(200),
    duration INT,
    calories INT,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_date (user_id, created_at)
);

-- Leaderboard (cache for performance)
CREATE TABLE leaderboard (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id VARCHAR(128) NOT NULL,
    period ENUM('daily', 'weekly', 'monthly', 'all_time') NOT NULL,
    metric ENUM('points', 'distance', 'workouts', 'streak') NOT NULL,
    value DECIMAL(10,2) NOT NULL,
    rank INT,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY unique_user_period_metric (user_id, period, metric),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_period_metric_rank (period, metric, rank)
);

-- User achievements
CREATE TABLE user_achievements (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id VARCHAR(128) NOT NULL,
    achievement_id VARCHAR(128) NOT NULL,
    unlocked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY unique_user_achievement (user_id, achievement_id),
    INDEX idx_user (user_id)
);

-- User challenges
CREATE TABLE user_challenges (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id VARCHAR(128) NOT NULL,
    challenge_id VARCHAR(128) NOT NULL,
    progress DECIMAL(5,2) DEFAULT 0,
    status ENUM('in_progress', 'completed', 'failed') DEFAULT 'in_progress',
    joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY unique_user_challenge (user_id, challenge_id),
    INDEX idx_user_status (user_id, status)
);
```

---

## 🔄 Đồng bộ Firebase ↔ MySQL

### Strategy 1: Firebase as Source of Truth

**Frontend** → **Firebase** (realtime) → **Cloud Functions** → **MySQL** (backup)

```javascript
// backend/src/services/sync.service.ts
import * as admin from 'firebase-admin';
import { pool } from '../config/database';

export class SyncService {
  // Sync user từ Firebase Auth → MySQL
  async syncUserToMySQL(uid: string, userData: any) {
    const connection = await pool.getConnection();
    try {
      await connection.query(`
        INSERT INTO users (id, username, email, full_name, role)
        VALUES (?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
          full_name = VALUES(full_name),
          updated_at = CURRENT_TIMESTAMP
      `, [uid, userData.username, userData.email, userData.fullName, userData.role || 'user']);
      
      console.log(`✅ Synced user ${uid} to MySQL`);
    } finally {
      connection.release();
    }
  }

  // Sync workout log từ Firebase → MySQL
  async syncWorkoutToMySQL(userId: string, workoutData: any) {
    const connection = await pool.getConnection();
    try {
      await connection.query(`
        INSERT INTO workout_logs 
        (user_id, exercise_id, exercise_name, duration, calories, notes)
        VALUES (?, ?, ?, ?, ?, ?)
      `, [
        userId,
        workoutData.exerciseId,
        workoutData.exerciseName,
        workoutData.duration,
        workoutData.calories,
        workoutData.notes
      ]);
      
      // Update user profile stats
      await connection.query(`
        UPDATE user_profiles
        SET total_workouts = total_workouts + 1,
            total_points = total_points + ?
        WHERE user_id = ?
      `, [workoutData.calories, userId]);
      
      console.log(`✅ Synced workout for user ${userId}`);
    } finally {
      connection.release();
    }
  }

  // Calculate and update leaderboard
  async updateLeaderboard(period: string = 'all_time') {
    const connection = await pool.getConnection();
    try {
      // Calculate rankings for points
      await connection.query(`
        INSERT INTO leaderboard (user_id, period, metric, value, rank)
        SELECT 
          user_id,
          '${period}' as period,
          'points' as metric,
          total_points as value,
          RANK() OVER (ORDER BY total_points DESC) as rank
        FROM user_profiles
        WHERE total_points > 0
        ON DUPLICATE KEY UPDATE
          value = VALUES(value),
          rank = VALUES(rank),
          updated_at = CURRENT_TIMESTAMP
      `);
      
      console.log(`✅ Updated leaderboard for period: ${period}`);
    } finally {
      connection.release();
    }
  }
}
```

### Strategy 2: MySQL as Source of Truth

**Frontend** → **Backend API** → **MySQL** (primary) → **Firebase** (cache/realtime)

```javascript
// backend/src/controllers/workout.controller.ts
export async function logWorkout(req, res) {
  const { userId, exerciseId, duration, calories } = req.body;
  
  try {
    // 1. Save to MySQL (primary)
    const [result] = await pool.query(`
      INSERT INTO workout_logs (user_id, exercise_id, duration, calories)
      VALUES (?, ?, ?, ?)
    `, [userId, exerciseId, duration, calories]);
    
    // 2. Update Firebase for realtime sync
    await admin.firestore()
      .collection('user_activities')
      .doc(userId)
      .collection('workouts')
      .add({
        exerciseId,
        duration,
        calories,
        timestamp: admin.firestore.FieldValue.serverTimestamp()
      });
    
    // 3. Update leaderboard cache
    await updateLeaderboard('all_time');
    
    res.json({ success: true, id: result.insertId });
  } catch (error) {
    console.error('Error logging workout:', error);
    res.status(500).json({ error: 'Failed to log workout' });
  }
}
```

---

## 🔥 Firebase Cloud Functions (Recommended)

Sử dụng Cloud Functions để tự động đồng bộ:

```javascript
// functions/index.js
const functions = require('firebase-functions');
const admin = require('firebase-admin');
const mysql = require('mysql2/promise');

admin.initializeApp();

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME
});

// Trigger khi user mới được tạo trong Firestore
exports.onUserCreated = functions.firestore
  .document('users/{userId}')
  .onCreate(async (snap, context) => {
    const userData = snap.data();
    const userId = context.params.userId;
    
    try {
      await pool.query(`
        INSERT INTO users (id, username, email, full_name)
        VALUES (?, ?, ?, ?)
      `, [userId, userData.username, userData.email, userData.fullName]);
      
      console.log(`✅ User ${userId} synced to MySQL`);
    } catch (error) {
      console.error('Error syncing user:', error);
    }
  });

// Trigger khi có workout mới
exports.onWorkoutLogged = functions.firestore
  .document('run_activities/{activityId}')
  .onCreate(async (snap, context) => {
    const activity = snap.data();
    
    try {
      await pool.query(`
        INSERT INTO workout_logs 
        (user_id, exercise_name, duration, calories)
        VALUES (?, ?, ?, ?)
      `, [
        activity.userId,
        'Running',
        activity.duration,
        activity.calories
      ]);
      
      // Update user stats
      await pool.query(`
        UPDATE user_profiles
        SET total_workouts = total_workouts + 1,
            total_distance = total_distance + ?,
            total_points = total_points + ?
        WHERE user_id = ?
      `, [activity.distance, activity.calories, activity.userId]);
      
      console.log(`✅ Workout synced for user ${activity.userId}`);
    } catch (error) {
      console.error('Error syncing workout:', error);
    }
  });

// Scheduled function - update leaderboard mỗi giờ
exports.updateLeaderboard = functions.pubsub
  .schedule('every 1 hours')
  .onRun(async (context) => {
    try {
      const connection = await pool.getConnection();
      
      // Fetch top users from MySQL
      const [users] = await connection.query(`
        SELECT user_id, total_points, total_distance, total_workouts
        FROM user_profiles
        ORDER BY total_points DESC
        LIMIT 100
      `);
      
      // Update Firebase leaderboard cache
      const batch = admin.firestore().batch();
      users.forEach((user, index) => {
        const docRef = admin.firestore().collection('leaderboard').doc(user.user_id);
        batch.set(docRef, {
          rank: index + 1,
          points: user.total_points,
          distance: user.total_distance,
          workouts: user.total_workouts,
          updatedAt: admin.firestore.FieldValue.serverTimestamp()
        });
      });
      
      await batch.commit();
      connection.release();
      
      console.log('✅ Leaderboard updated');
    } catch (error) {
      console.error('Error updating leaderboard:', error);
    }
  });
```

---

## 📊 API Endpoints

### Backend API Structure

```
backend/src/
├── routes/
│   ├── users.routes.ts          # User management
│   ├── workouts.routes.ts       # Workout logging
│   ├── leaderboard.routes.ts    # Leaderboard API
│   └── sync.routes.ts           # Manual sync endpoints
├── controllers/
│   ├── users.controller.ts
│   ├── workouts.controller.ts
│   └── leaderboard.controller.ts
├── services/
│   ├── firebase.service.ts      # Firebase operations
│   ├── mysql.service.ts         # MySQL operations
│   └── sync.service.ts          # Sync logic
└── config/
    ├── firebase.config.ts
    └── database.config.ts
```

### Example API Routes

```typescript
// GET /api/users/:id - Get user from MySQL
router.get('/users/:id', async (req, res) => {
  const [rows] = await pool.query(
    'SELECT * FROM users WHERE id = ?',
    [req.params.id]
  );
  res.json(rows[0]);
});

// GET /api/leaderboard - Get leaderboard (from MySQL cache)
router.get('/leaderboard', async (req, res) => {
  const { period = 'all_time', metric = 'points' } = req.query;
  
  const [rows] = await pool.query(`
    SELECT l.*, u.username, u.full_name
    FROM leaderboard l
    JOIN users u ON l.user_id = u.id
    WHERE l.period = ? AND l.metric = ?
    ORDER BY l.rank
    LIMIT 100
  `, [period, metric]);
  
  res.json(rows);
});

// POST /api/sync/user/:id - Manual sync user
router.post('/sync/user/:id', async (req, res) => {
  const userId = req.params.id;
  
  // Fetch from Firebase
  const userDoc = await admin.firestore()
    .collection('users')
    .doc(userId)
    .get();
  
  if (!userDoc.exists) {
    return res.status(404).json({ error: 'User not found' });
  }
  
  // Sync to MySQL
  await syncService.syncUserToMySQL(userId, userDoc.data());
  
  res.json({ success: true });
});
```

---

## 🎯 Best Practices

### 1. **Data Flow**
```
User Action → Firebase (realtime) → Cloud Functions → MySQL (backup)
                ↓
           Admin Dashboard
```

### 2. **Caching Strategy**
- Firebase: Hot data (realtime activities, notifications)
- MySQL: Cold data (historical logs, analytics)

### 3. **Error Handling**
```javascript
try {
  // Try Firebase first
  await firebase.save(data);
  
  // Then MySQL
  await mysql.save(data);
} catch (error) {
  // Log error
  await logError(error);
  
  // Retry mechanism
  await retryQueue.add(data);
}
```

### 4. **Security Rules**

**Firebase:**
```javascript
// firestore.rules
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users can only read/write their own data
    match /users/{userId} {
      allow read, write: if request.auth.uid == userId;
    }
    
    // Admin can read all
    match /admin/{adminId} {
      allow read, write: if request.auth.token.role == 'admin';
    }
    
    // Everyone can read exercises
    match /exercises/{exerciseId} {
      allow read: if true;
      allow write: if request.auth.token.role == 'admin';
    }
  }
}
```

**MySQL:**
```sql
-- Create read-only user for reporting
CREATE USER 'tzone_readonly'@'localhost' IDENTIFIED BY 'password';
GRANT SELECT ON tzone_db.* TO 'tzone_readonly'@'localhost';

-- Create app user with limited permissions
CREATE USER 'tzone_app'@'localhost' IDENTIFIED BY 'password';
GRANT SELECT, INSERT, UPDATE ON tzone_db.* TO 'tzone_app'@'localhost';
```

---

## 🚀 Deployment

### 1. Deploy Firebase Functions
```bash
cd functions
npm install
firebase deploy --only functions
```

### 2. Setup MySQL (Production)
```bash
# AWS RDS / Google Cloud SQL / DigitalOcean
# Configure connection pooling
# Enable SSL
# Setup automated backups
```

### 3. Environment Variables
```bash
# .env.production
NODE_ENV=production
FIREBASE_PROJECT_ID=tzone-0273
DB_HOST=your-mysql-host.com
DB_PORT=3306
DB_NAME=tzone_prod
DB_USER=tzone_app
DB_PASSWORD=secure_password
```

---

## 📚 Documentation

- [Firebase Admin SDK](https://firebase.google.com/docs/admin/setup)
- [Cloud Functions](https://firebase.google.com/docs/functions)
- [MySQL Node.js](https://github.com/sidorares/node-mysql2)

---

**✅ Hoàn thành!** Bạn đã có hệ thống liên kết Firebase & MySQL hoàn chỉnh!

