/**
 * Seed User Data for T-Zone Mobile App
 * This script creates sample data for:
 * - User Plans (workout/meditation/nutrition plans)
 * - Activity Logs (daily activity records)
 * - User Stats (aggregated statistics)
 */

const admin = require('firebase-admin');
const path = require('path');

// Initialize Firebase Admin
const serviceAccount = require(path.join(__dirname, '../firebase-admin.json'));

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    databaseURL: 'https://tzone-0273-default-rtdb.firebaseio.com'
  });
}

const db = admin.firestore();

async function seedUserData() {
  console.log('🌱 Starting User Data Seeding...\n');

  // ===========================
  // 1. USER PLANS (Kế hoạch cá nhân)
  // ===========================
  console.log('📋 Seeding User Plans...');
  const plans = [
    {
      userId: 'demo-user-001',
      title: 'Chạy bộ sáng sớm',
      category: 'running',
      targetValue: 30,
      targetUnit: 'minutes',
      frequency: 'daily',
      daysPerWeek: 7,
      startDate: new Date('2025-01-01'),
      endDate: new Date('2025-03-31'),
      currentProgress: 65,
      completedSessions: 45,
      totalSessions: 69,
      status: 'active',
      notes: 'Chạy quanh công viên, nhịp độ vừa phải',
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    },
    {
      userId: 'demo-user-001',
      title: 'Thiền 15 phút mỗi tối',
      category: 'meditation',
      targetValue: 15,
      targetUnit: 'minutes',
      frequency: 'daily',
      daysPerWeek: 7,
      startDate: new Date('2025-01-01'),
      endDate: new Date('2025-12-31'),
      currentProgress: 85,
      completedSessions: 60,
      totalSessions: 70,
      status: 'active',
      notes: 'Thiền trước khi ngủ để thư giãn',
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    },
    {
      userId: 'demo-user-001',
      title: 'Tập Yoga 3 lần/tuần',
      category: 'workout',
      targetValue: 45,
      targetUnit: 'minutes',
      frequency: 'weekly',
      daysPerWeek: 3,
      startDate: new Date('2025-01-15'),
      endDate: new Date('2025-06-30'),
      currentProgress: 40,
      completedSessions: 18,
      totalSessions: 45,
      status: 'active',
      notes: 'Yoga cho người mới bắt đầu',
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    },
    {
      userId: 'demo-user-001',
      title: 'Giảm 5kg trong 3 tháng',
      category: 'nutrition',
      targetValue: 5,
      targetUnit: 'kg',
      frequency: 'monthly',
      daysPerWeek: 7,
      startDate: new Date('2025-01-01'),
      endDate: new Date('2025-03-31'),
      currentProgress: 60,
      completedSessions: 0,
      totalSessions: 0,
      status: 'active',
      notes: 'Kiểm soát calo, ăn nhiều rau xanh',
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    }
  ];

  const planPromises = plans.map(plan => 
    db.collection('user_plans').add(plan)
  );
  await Promise.all(planPromises);
  console.log(`✅ Created ${plans.length} user plans\n`);

  // ===========================
  // 2. ACTIVITY LOGS (Nhật ký hoạt động)
  // ===========================
  console.log('📝 Seeding Activity Logs...');
  const activities = [];
  const today = new Date();
  
  // Generate activities for the last 30 days
  for (let i = 0; i < 30; i++) {
    const activityDate = new Date(today);
    activityDate.setDate(today.getDate() - i);
    
    // Running activity (most days)
    if (Math.random() > 0.2) {
      activities.push({
        userId: 'demo-user-001',
        type: 'running',
        title: 'Chạy bộ buổi sáng',
        duration: Math.floor(Math.random() * 20) + 20, // 20-40 minutes
        distance: (Math.random() * 3 + 2).toFixed(2), // 2-5 km
        calories: Math.floor(Math.random() * 200) + 200, // 200-400 kcal
        heartRate: Math.floor(Math.random() * 30) + 140, // 140-170 bpm
        feeling: ['great', 'good', 'normal', 'tired'][Math.floor(Math.random() * 4)],
        notes: i === 0 ? 'Hôm nay chạy rất tốt!' : '',
        date: activityDate,
        createdAt: admin.firestore.FieldValue.serverTimestamp()
      });
    }
    
    // Meditation activity (60% of days)
    if (Math.random() > 0.4) {
      activities.push({
        userId: 'demo-user-001',
        type: 'meditation',
        title: 'Thiền tĩnh tâm',
        duration: 15,
        calories: 20,
        feeling: ['relaxed', 'calm', 'focused'][Math.floor(Math.random() * 3)],
        notes: '',
        date: activityDate,
        createdAt: admin.firestore.FieldValue.serverTimestamp()
      });
    }
    
    // Workout activity (3-4 times per week)
    if (i % 2 === 0 && Math.random() > 0.3) {
      activities.push({
        userId: 'demo-user-001',
        type: 'workout',
        title: 'Yoga buổi tối',
        duration: Math.floor(Math.random() * 20) + 30, // 30-50 minutes
        calories: Math.floor(Math.random() * 150) + 150, // 150-300 kcal
        feeling: ['energized', 'good', 'normal'][Math.floor(Math.random() * 3)],
        notes: '',
        date: activityDate,
        createdAt: admin.firestore.FieldValue.serverTimestamp()
      });
    }
  }

  const activityPromises = activities.map(activity => 
    db.collection('activity_logs').add(activity)
  );
  await Promise.all(activityPromises);
  console.log(`✅ Created ${activities.length} activity logs\n`);

  // ===========================
  // 3. USER STATS (Thống kê người dùng)
  // ===========================
  console.log('📊 Seeding User Stats...');
  const userStats = {
    userId: 'demo-user-001',
    // Overall stats
    totalActivities: activities.length,
    totalDuration: activities.reduce((sum, a) => sum + a.duration, 0),
    totalCalories: activities.reduce((sum, a) => sum + a.calories, 0),
    totalDistance: activities
      .filter(a => a.distance)
      .reduce((sum, a) => sum + parseFloat(a.distance), 0)
      .toFixed(2),
    
    // Streak data
    currentStreak: 6,
    longestStreak: 12,
    lastActivityDate: today,
    
    // By category
    byCategory: {
      running: {
        count: activities.filter(a => a.type === 'running').length,
        totalDuration: activities.filter(a => a.type === 'running').reduce((sum, a) => sum + a.duration, 0),
        totalCalories: activities.filter(a => a.type === 'running').reduce((sum, a) => sum + a.calories, 0)
      },
      meditation: {
        count: activities.filter(a => a.type === 'meditation').length,
        totalDuration: activities.filter(a => a.type === 'meditation').reduce((sum, a) => sum + a.duration, 0),
        totalCalories: activities.filter(a => a.type === 'meditation').reduce((sum, a) => sum + a.calories, 0)
      },
      workout: {
        count: activities.filter(a => a.type === 'workout').length,
        totalDuration: activities.filter(a => a.type === 'workout').reduce((sum, a) => sum + a.duration, 0),
        totalCalories: activities.filter(a => a.type === 'workout').reduce((sum, a) => sum + a.calories, 0)
      }
    },
    
    // Weekly stats
    weeklyGoal: 300, // minutes
    weeklyProgress: 262,
    weeklyPercentage: 87,
    
    // Monthly stats
    monthlyGoal: 1200, // minutes
    monthlyProgress: 856,
    monthlyPercentage: 71,
    
    // Best records
    bestRecords: {
      longestRun: 8.5, // km
      longestWorkout: 65, // minutes
      mostCaloriesDay: 980, // kcal
      bestDay: new Date('2025-10-10')
    },
    
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  };

  await db.collection('user_stats').doc('demo-user-001').set(userStats);
  console.log('✅ Created user stats\n');

  // ===========================
  // 4. USER PROFILE (Extended info)
  // ===========================
  console.log('👤 Seeding User Profile Info...');
  const userProfile = {
    uid: 'demo-user-001',
    fullName: 'Nguyễn Trung Trực',
    email: 'trungtruc@tzone.com',
    photoURL: '',
    age: 25,
    gender: 'male',
    height: 175, // cm
    weight: 70, // kg
    bmi: 22.86,
    bmiCategory: 'normal',
    activityLevel: 'moderate',
    fitnessGoal: 'maintain',
    targetWeight: 68,
    
    // Preferences
    preferences: {
      darkMode: true,
      language: 'vi',
      distanceUnit: 'km',
      energyUnit: 'kcal',
      notifications: {
        workout: true,
        achievements: true,
        weekly: true
      }
    },
    
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  };

  await db.collection('users').doc('demo-user-001').set(userProfile, { merge: true });
  console.log('✅ Created user profile\n');

  console.log('🎉 User Data Seeding Completed!\n');
  console.log('📊 Summary:');
  console.log(`   • ${plans.length} Plans created`);
  console.log(`   • ${activities.length} Activity logs created`);
  console.log(`   • 1 User stats document created`);
  console.log(`   • 1 User profile updated`);
}

// Run the seed function
seedUserData()
  .then(() => {
    console.log('\n✅ All data seeded successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Error seeding data:', error);
    process.exit(1);
  });

