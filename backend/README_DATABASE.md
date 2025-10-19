# 🗄️ T-Zone Database Documentation

## 📁 Cấu trúc Files

```
backend/
├── scripts/
│   └── seed-firebase-data.js        # Script seed dữ liệu vào Firebase
├── database/
│   └── schema.sql                   # MySQL database schema
├── serviceAccountKey.json           # Firebase Admin credentials (⚠️ DO NOT commit)
├── .env                             # Environment variables (⚠️ DO NOT commit)
├── QUICK_START.md                   # Hướng dẫn setup nhanh
├── FIREBASE_MYSQL_INTEGRATION.md   # Chi tiết integration
└── README_DATABASE.md               # File này
```

---

## 📊 Database Architecture

### 🔥 Firebase Firestore (NoSQL)

**Collections:**

| Collection | Purpose | Documents | Realtime |
|------------|---------|-----------|----------|
| `users` | Thông tin user cơ bản | ~1000 | ✅ |
| `admin` | Admin users | ~10 | ✅ |
| `exercises` | Thư viện bài tập | ~100 | ❌ |
| `challenges` | Thử thách | ~50 | ✅ |
| `achievements` | Thành tích & badges | ~50 | ❌ |
| `guides` | Hướng dẫn | ~20 | ❌ |
| `media_library` | Metadata files | ~200 | ❌ |
| `run_activities` | Hoạt động chạy | ~10000 | ✅ |
| `admin_notifications` | Thông báo admin | ~100 | ✅ |
| `support_tickets` | Tickets hỗ trợ | ~500 | ✅ |

**Ưu điểm:**
- ✅ Realtime updates
- ✅ Scalability tốt
- ✅ Offline support
- ✅ Easy to setup

**Nhược điểm:**
- ❌ Không có JOIN
- ❌ Phức tạp cho queries nhiều điều kiện
- ❌ Chi phí cao với data lớn

---

### 🗄️ MySQL (Relational)

**Tables:**

| Table | Records | Purpose |
|-------|---------|---------|
| `users` | ~1000 | User accounts (synced with Firebase) |
| `user_profiles` | ~1000 | Extended user info |
| `workout_logs` | ~50000 | Chi tiết tập luyện |
| `run_activities` | ~10000 | Running tracking |
| `nutrition_logs` | ~20000 | Nhật ký dinh dưỡng |
| `meditation_sessions` | ~5000 | Phiên thiền |
| `user_challenges` | ~2000 | Participation tracking |
| `user_achievements` | ~5000 | Unlocked badges |
| `leaderboard` | ~4000 | Bảng xếp hạng cache |
| `notifications` | ~10000 | Notifications queue |

**Ưu điểm:**
- ✅ Complex queries với JOIN
- ✅ ACID transactions
- ✅ Mature ecosystem
- ✅ Cost-effective cho data lớn

**Nhược điểm:**
- ❌ Không realtime (cần polling)
- ❌ Scaling phức tạp hơn
- ❌ Cần optimize indexes

---

## 🔄 Data Flow

### Flow 1: User Activity Logging

```mermaid
User Action (Frontend)
    ↓
Firebase Firestore (Realtime)
    ↓
Cloud Function (Trigger)
    ↓
MySQL (Backup + Analytics)
    ↓
Leaderboard Update
```

**Example:**
```javascript
// 1. User completes workout
await firestore.collection('run_activities').add({
  userId: 'user123',
  distance: 5.2,
  duration: 32,
  calories: 320
});

// 2. Cloud Function auto-triggered
exports.onRunActivity = functions.firestore
  .document('run_activities/{id}')
  .onCreate(async (snap, context) => {
    const data = snap.data();
    
    // Save to MySQL
    await mysql.query(`
      INSERT INTO run_activities (user_id, distance, duration, calories)
      VALUES (?, ?, ?, ?)
    `, [data.userId, data.distance, data.duration, data.calories]);
    
    // Update user stats
    await mysql.query(`
      UPDATE user_profiles
      SET total_distance = total_distance + ?,
          total_workouts = total_workouts + 1
      WHERE user_id = ?
    `, [data.distance, data.userId]);
  });
```

### Flow 2: Leaderboard Update

```mermaid
Scheduled Job (Every hour)
    ↓
Query MySQL (Calculate ranks)
    ↓
Update MySQL leaderboard table
    ↓
Sync to Firebase (Cache)
    ↓
Admin Dashboard (Realtime)
```

---

## 📝 Collections Schema

### 1. **exercises** Collection

```typescript
{
  id: string,
  name: string,
  category: 'cardio' | 'strength' | 'yoga' | 'flexibility' | 'sports',
  muscleGroup: string,
  difficulty: 'beginner' | 'intermediate' | 'advanced',
  duration: number,        // minutes
  calories: number,
  description: string,
  videoUrl?: string,
  imageUrl?: string,
  equipment: string[],
  instructions: string[],
  benefits: string[],
  createdAt: Timestamp,
  updatedAt: Timestamp
}
```

### 2. **challenges** Collection

```typescript
{
  id: string,
  name: string,
  description: string,
  type: 'individual' | 'group',
  category: 'running' | 'workout' | 'nutrition' | 'meditation' | 'general',
  goal: {
    type: 'distance' | 'time' | 'count' | 'calories',
    value: number,
    unit: string
  },
  reward: {
    points: number,
    badge?: string,
    description: string
  },
  duration: {
    startDate: Timestamp,
    endDate: Timestamp
  },
  participants: number,
  completedBy: number,
  status: 'upcoming' | 'active' | 'completed' | 'expired',
  imageUrl?: string,
  createdAt: Timestamp
}
```

### 3. **achievements** Collection

```typescript
{
  id: string,
  name: string,
  description: string,
  category: 'running' | 'workout' | 'nutrition' | 'meditation' | 'streak' | 'social',
  tier: 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond',
  icon: string,
  badge: string,
  requirement: {
    type: 'distance' | 'time' | 'count' | 'streak' | 'calories' | 'points',
    value: number,
    unit: string
  },
  reward: {
    points: number,
    title?: string
  },
  unlockedBy: number,
  isActive: boolean,
  createdAt: Timestamp
}
```

### 4. **run_activities** Collection

```typescript
{
  id: string,
  userId: string,
  username: string,
  distance: number,        // km
  duration: number,        // minutes
  avgSpeed: number,        // km/h
  maxSpeed: number,        // km/h
  calories: number,
  elevationGain: number,   // meters
  route?: {
    startPoint: GeoPoint,
    endPoint: GeoPoint,
    waypoints: GeoPoint[]
  },
  weather?: string,
  notes?: string,
  createdAt: Timestamp
}
```

---

## 🔐 Security

### Firebase Security Rules

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users: read own data, admin read all
    match /users/{userId} {
      allow read: if request.auth.uid == userId || 
                     request.auth.token.role == 'admin';
      allow write: if request.auth.uid == userId;
    }
    
    // Admin: only admin can read/write
    match /admin/{adminId} {
      allow read, write: if request.auth.token.role == 'admin';
    }
    
    // Exercises: everyone read, admin write
    match /exercises/{exerciseId} {
      allow read: if true;
      allow write: if request.auth.token.role == 'admin';
    }
    
    // Challenges: everyone read, admin write
    match /challenges/{challengeId} {
      allow read: if true;
      allow write: if request.auth.token.role == 'admin';
    }
    
    // Run activities: users can read/write own, admin can read all
    match /run_activities/{activityId} {
      allow read: if request.auth.token.role == 'admin';
      allow create: if request.auth != null && 
                       request.resource.data.userId == request.auth.uid;
      allow update, delete: if request.auth != null && 
                               resource.data.userId == request.auth.uid;
    }
  }
}
```

### MySQL Security

```sql
-- Create dedicated users
CREATE USER 'tzone_app'@'localhost' IDENTIFIED BY 'secure_password';
GRANT SELECT, INSERT, UPDATE ON tzone_db.* TO 'tzone_app'@'localhost';

CREATE USER 'tzone_readonly'@'localhost' IDENTIFIED BY 'readonly_pass';
GRANT SELECT ON tzone_db.* TO 'tzone_readonly'@'localhost';

-- Never grant DELETE to app user
-- Never grant DROP/ALTER to app user
-- Always use prepared statements (prevent SQL injection)
```

---

## 📈 Performance Optimization

### Firebase

1. **Indexing:**
```javascript
// Create composite index for common queries
// Firebase Console → Firestore → Indexes
{
  collectionId: 'run_activities',
  fields: [
    { fieldPath: 'userId', mode: 'ASCENDING' },
    { fieldPath: 'createdAt', mode: 'DESCENDING' }
  ]
}
```

2. **Pagination:**
```javascript
// Use cursor pagination
const query = firestore.collection('exercises')
  .orderBy('createdAt', 'desc')
  .limit(20)
  .startAfter(lastDoc);
```

3. **Offline Persistence:**
```javascript
firebase.firestore().enablePersistence();
```

### MySQL

1. **Indexes:**
```sql
-- Already created in schema.sql
CREATE INDEX idx_workout_logs_user_recent 
ON workout_logs(user_id, created_at DESC);

CREATE INDEX idx_leaderboard_lookup 
ON leaderboard(period, metric, rank);
```

2. **Query Optimization:**
```sql
-- Use EXPLAIN to analyze queries
EXPLAIN SELECT * FROM workout_logs 
WHERE user_id = 'user123' 
ORDER BY created_at DESC LIMIT 10;

-- Use covering indexes
-- Add columns to index to avoid table lookup
```

3. **Connection Pooling:**
```javascript
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  connectionLimit: 10,
  queueLimit: 0
});
```

---

## 🔧 Maintenance

### Backup Strategy

**Firebase:**
```bash
# Export Firestore data
gcloud firestore export gs://your-bucket/backups/$(date +%Y%m%d)

# Restore
gcloud firestore import gs://your-bucket/backups/20241016
```

**MySQL:**
```bash
# Daily backup
mysqldump -u root -p tzone_db > backup_$(date +%Y%m%d).sql

# Restore
mysql -u root -p tzone_db < backup_20241016.sql

# Automated backup (cron)
0 2 * * * /usr/bin/mysqldump -u root -pPASS tzone_db > /backups/$(date +\%Y\%m\%d).sql
```

### Database Cleanup

```sql
-- Delete old notifications (> 30 days)
DELETE FROM notifications 
WHERE created_at < DATE_SUB(NOW(), INTERVAL 30 DAY) 
AND is_read = TRUE;

-- Archive old workout logs (> 1 year)
CREATE TABLE workout_logs_archive LIKE workout_logs;
INSERT INTO workout_logs_archive 
SELECT * FROM workout_logs 
WHERE created_at < DATE_SUB(NOW(), INTERVAL 1 YEAR);

DELETE FROM workout_logs 
WHERE created_at < DATE_SUB(NOW(), INTERVAL 1 YEAR);
```

### Monitoring

**Key Metrics:**
- Firebase read/write operations per day
- MySQL connection pool usage
- Average query response time
- Storage size growth
- Failed sync operations

```javascript
// Log slow queries
const slowQueryThreshold = 1000; // ms

function logSlowQuery(query, duration) {
  if (duration > slowQueryThreshold) {
    console.warn(`Slow query (${duration}ms): ${query}`);
  }
}
```

---

## 📚 Resources

- [Firebase Documentation](https://firebase.google.com/docs)
- [MySQL Documentation](https://dev.mysql.com/doc/)
- [Firestore Data Modeling](https://firebase.google.com/docs/firestore/data-model)
- [MySQL Performance Tuning](https://dev.mysql.com/doc/refman/8.0/en/optimization.html)

---

## ✅ Checklist

Setup completion checklist:

- [ ] Firebase project created
- [ ] serviceAccountKey.json downloaded
- [ ] MySQL database created
- [ ] schema.sql executed
- [ ] .env file configured
- [ ] Seed data script ran successfully
- [ ] Admin user created
- [ ] Frontend connects to Firebase
- [ ] Backend connects to MySQL
- [ ] Admin dashboard accessible
- [ ] Security rules deployed
- [ ] Backup strategy in place

---

**🎉 Database setup complete!**

