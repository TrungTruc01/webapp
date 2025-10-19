/**
 * Seed Content Data for T-Zone App
 * This script creates sample data for:
 * - Exercises (bài tập)
 * - Challenges (thử thách) 
 * - Achievements (thành tích)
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

async function seedContentData() {
  console.log('🌱 Bắt đầu tạo dữ liệu nội dung...\n');

  // ===========================
  // 1. EXERCISES (Bài tập)
  // ===========================
  console.log('💪 Seeding Exercises...');
  const exercises = [
    {
      id: 'ex-001',
      name: 'Chạy bộ cơ bản',
      category: 'cardio',
      difficulty: 'beginner',
      duration: 30,
      calories: 300,
      description: 'Chạy bộ nhẹ nhàng để cải thiện sức khỏe tim mạch',
      instructions: [
        'Khởi động 5 phút đi bộ chậm',
        'Chạy với tốc độ vừa phải trong 20 phút',
        'Hạ nhiệt 5 phút đi bộ chậm'
      ],
      equipment: 'Không cần thiết bị',
      muscleGroups: ['legs', 'core', 'cardiovascular'],
      tags: ['cardio', 'beginner', 'outdoor'],
      imageUrl: '/images/exercises/running.jpg',
      videoUrl: '/videos/exercises/running.mp4',
      isActive: true,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    },
    {
      id: 'ex-002',
      name: 'Yoga cơ bản',
      category: 'flexibility',
      difficulty: 'beginner',
      duration: 45,
      calories: 150,
      description: 'Các tư thế yoga cơ bản để tăng cường sự dẻo dai',
      instructions: [
        'Tư thế ngồi thiền 5 phút',
        'Thực hiện các động tác kéo giãn',
        'Tư thế thư giãn cuối buổi'
      ],
      equipment: 'Thảm yoga',
      muscleGroups: ['full-body', 'flexibility'],
      tags: ['yoga', 'flexibility', 'mindfulness'],
      imageUrl: '/images/exercises/yoga.jpg',
      videoUrl: '/videos/exercises/yoga.mp4',
      isActive: true,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    },
    {
      id: 'ex-003',
      name: 'Plank',
      category: 'strength',
      difficulty: 'intermediate',
      duration: 5,
      calories: 50,
      description: 'Tư thế plank để tăng cường sức mạnh cốt lõi',
      instructions: [
        'Nằm sấp, chống tay và mũi chân',
        'Giữ thẳng lưng và cổ',
        'Giữ tư thế trong 30-60 giây'
      ],
      equipment: 'Không cần thiết bị',
      muscleGroups: ['core', 'shoulders', 'arms'],
      tags: ['strength', 'core', 'bodyweight'],
      imageUrl: '/images/exercises/plank.jpg',
      videoUrl: '/videos/exercises/plank.mp4',
      isActive: true,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    },
    {
      id: 'ex-004',
      name: 'Push-ups',
      category: 'strength',
      difficulty: 'intermediate',
      duration: 10,
      calories: 80,
      description: 'Hít đất để tăng cường sức mạnh tay và ngực',
      instructions: [
        'Bắt đầu ở tư thế plank',
        'Hạ người xuống cho đến khi ngực gần chạm đất',
        'Đẩy lên về vị trí ban đầu'
      ],
      equipment: 'Không cần thiết bị',
      muscleGroups: ['chest', 'arms', 'shoulders'],
      tags: ['strength', 'bodyweight', 'upper-body'],
      imageUrl: '/images/exercises/pushups.jpg',
      videoUrl: '/videos/exercises/pushups.mp4',
      isActive: true,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    },
    {
      id: 'ex-005',
      name: 'Thiền định',
      category: 'mindfulness',
      difficulty: 'beginner',
      duration: 20,
      calories: 20,
      description: 'Thiền định để giảm stress và tăng cường sự tập trung',
      instructions: [
        'Ngồi thoải mái, lưng thẳng',
        'Nhắm mắt và tập trung vào hơi thở',
        'Thiền trong 15-20 phút'
      ],
      equipment: 'Không cần thiết bị',
      muscleGroups: ['mind'],
      tags: ['meditation', 'mindfulness', 'stress-relief'],
      imageUrl: '/images/exercises/meditation.jpg',
      videoUrl: '/videos/exercises/meditation.mp4',
      isActive: true,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    }
  ];

  for (const exercise of exercises) {
    await db.collection('exercises').doc(exercise.id).set(exercise);
  }
  console.log(`✅ Created ${exercises.length} exercises\n`);

  // ===========================
  // 2. CHALLENGES (Thử thách)
  // ===========================
  console.log('🎯 Seeding Challenges...');
  const challenges = [
    {
      id: 'ch-001',
      title: 'Thử thách 7 ngày chạy bộ',
      description: 'Chạy bộ liên tục trong 7 ngày để xây dựng thói quen',
      category: 'cardio',
      difficulty: 'beginner',
      duration: 7, // days
      targetValue: 30, // minutes per day
      targetUnit: 'minutes',
      reward: {
        points: 100,
        badge: 'runner-7-days',
        title: 'Người chạy bộ kiên trì'
      },
      requirements: {
        minDailyMinutes: 20,
        consecutiveDays: 7
      },
      isActive: true,
      startDate: new Date(),
      endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
      participants: 0,
      completed: 0,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    },
    {
      id: 'ch-002',
      title: 'Thử thách 30 ngày thiền',
      description: 'Thiền định mỗi ngày trong 30 ngày để cải thiện tinh thần',
      category: 'mindfulness',
      difficulty: 'beginner',
      duration: 30,
      targetValue: 15,
      targetUnit: 'minutes',
      reward: {
        points: 200,
        badge: 'meditation-master',
        title: 'Bậc thầy thiền định'
      },
      requirements: {
        minDailyMinutes: 10,
        consecutiveDays: 30
      },
      isActive: true,
      startDate: new Date(),
      endDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000), // 60 days from now
      participants: 0,
      completed: 0,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    },
    {
      id: 'ch-003',
      title: 'Thử thách 100km trong tháng',
      description: 'Chạy tổng cộng 100km trong một tháng',
      category: 'cardio',
      difficulty: 'advanced',
      duration: 30,
      targetValue: 100,
      targetUnit: 'kilometers',
      reward: {
        points: 500,
        badge: 'century-runner',
        title: 'Vận động viên 100km'
      },
      requirements: {
        totalDistance: 100,
        timeLimit: 30
      },
      isActive: true,
      startDate: new Date(),
      endDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
      participants: 0,
      completed: 0,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    },
    {
      id: 'ch-004',
      title: 'Thử thách Plank 30 ngày',
      description: 'Tăng dần thời gian plank từ 30 giây đến 5 phút',
      category: 'strength',
      difficulty: 'intermediate',
      duration: 30,
      targetValue: 300, // 5 minutes in seconds
      targetUnit: 'seconds',
      reward: {
        points: 300,
        badge: 'plank-champion',
        title: 'Vua Plank'
      },
      requirements: {
        dailyPlank: true,
        progressiveIncrease: true
      },
      isActive: true,
      startDate: new Date(),
      endDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
      participants: 0,
      completed: 0,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    }
  ];

  for (const challenge of challenges) {
    await db.collection('challenges').doc(challenge.id).set(challenge);
  }
  console.log(`✅ Created ${challenges.length} challenges\n`);

  // ===========================
  // 3. ACHIEVEMENTS (Thành tích)
  // ===========================
  console.log('🏆 Seeding Achievements...');
  const achievements = [
    {
      id: 'ach-001',
      title: 'Người mới bắt đầu',
      description: 'Hoàn thành bài tập đầu tiên',
      category: 'milestone',
      icon: '🌱',
      points: 10,
      requirements: {
        firstExercise: true
      },
      rarity: 'common',
      isActive: true,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    },
    {
      id: 'ach-002',
      title: 'Người chạy bộ',
      description: 'Chạy bộ tổng cộng 10km',
      category: 'distance',
      icon: '🏃‍♂️',
      points: 50,
      requirements: {
        totalDistance: 10,
        unit: 'kilometers'
      },
      rarity: 'common',
      isActive: true,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    },
    {
      id: 'ach-003',
      title: 'Thiền sư',
      description: 'Thiền định tổng cộng 10 giờ',
      category: 'mindfulness',
      icon: '🧘‍♂️',
      points: 100,
      requirements: {
        totalMinutes: 600,
        activity: 'meditation'
      },
      rarity: 'uncommon',
      isActive: true,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    },
    {
      id: 'ach-004',
      title: 'Kiên trì 7 ngày',
      description: 'Tập luyện liên tục trong 7 ngày',
      category: 'streak',
      icon: '🔥',
      points: 75,
      requirements: {
        consecutiveDays: 7
      },
      rarity: 'uncommon',
      isActive: true,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    },
    {
      id: 'ach-005',
      title: 'Vận động viên 100km',
      description: 'Chạy bộ tổng cộng 100km',
      category: 'distance',
      icon: '🏅',
      points: 500,
      requirements: {
        totalDistance: 100,
        unit: 'kilometers'
      },
      rarity: 'rare',
      isActive: true,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    },
    {
      id: 'ach-006',
      title: 'Bậc thầy thiền định',
      description: 'Thiền định tổng cộng 100 giờ',
      category: 'mindfulness',
      icon: '🧘‍♀️',
      points: 1000,
      requirements: {
        totalMinutes: 6000,
        activity: 'meditation'
      },
      rarity: 'epic',
      isActive: true,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    },
    {
      id: 'ach-007',
      title: 'Kiên trì 30 ngày',
      description: 'Tập luyện liên tục trong 30 ngày',
      category: 'streak',
      icon: '💎',
      points: 1000,
      requirements: {
        consecutiveDays: 30
      },
      rarity: 'legendary',
      isActive: true,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    },
    {
      id: 'ach-008',
      title: 'Người đốt cháy',
      description: 'Đốt cháy tổng cộng 10,000 calo',
      category: 'calories',
      icon: '🔥',
      points: 200,
      requirements: {
        totalCalories: 10000
      },
      rarity: 'uncommon',
      isActive: true,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    }
  ];

  for (const achievement of achievements) {
    await db.collection('achievements').doc(achievement.id).set(achievement);
  }
  console.log(`✅ Created ${achievements.length} achievements\n`);

  console.log('🎉 Content Data Seeding Completed!\n');
  console.log('📊 Summary:');
  console.log(`   • ${exercises.length} Exercises created`);
  console.log(`   • ${challenges.length} Challenges created`);
  console.log(`   • ${achievements.length} Achievements created`);
}

// Run the seed function
seedContentData()
  .then(() => {
    console.log('\n✅ All content data seeded successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Error seeding content data:', error);
    process.exit(1);
  });
