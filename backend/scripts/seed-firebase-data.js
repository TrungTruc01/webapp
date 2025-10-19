/**
 * Script seed dữ liệu mẫu vào Firebase Firestore
 * Chạy: node backend/scripts/seed-firebase-data.js
 */

const admin = require('firebase-admin');
const serviceAccount = require('../serviceAccountKey.json');

// Initialize Firebase Admin
if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
}

const db = admin.firestore();

// ==================== DATA TEMPLATES ====================

// 1. EXERCISES (Bài tập)
const exercises = [
  {
    name: 'Chạy bộ cơ bản',
    category: 'cardio',
    muscleGroup: 'Toàn thân',
    difficulty: 'beginner',
    duration: 30,
    calories: 250,
    description: 'Chạy bộ tại chỗ hoặc ngoài trời với tốc độ vừa phải',
    videoUrl: 'https://www.youtube.com/watch?v=sample1',
    imageUrl: 'https://picsum.photos/400/300?random=1',
    equipment: ['Giày chạy bộ'],
    instructions: [
      'Khởi động kỹ 5-10 phút',
      'Bắt đầu chạy với tốc độ vừa phải',
      'Giữ nhịp thở đều đặn',
      'Chạy liên tục 30 phút',
      'Hạ nhiệt và giãn cơ sau khi chạy'
    ],
    benefits: [
      'Tăng cường sức khỏe tim mạch',
      'Đốt cháy calo hiệu quả',
      'Giảm stress',
      'Cải thiện sức bền'
    ],
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  },
  {
    name: 'Hít đất chuẩn',
    category: 'strength',
    muscleGroup: 'Ngực, Vai, Tay',
    difficulty: 'intermediate',
    duration: 15,
    calories: 120,
    description: 'Bài tập sức mạnh cơ bản với trọng lượng cơ thể',
    videoUrl: 'https://www.youtube.com/watch?v=sample2',
    imageUrl: 'https://picsum.photos/400/300?random=2',
    equipment: [],
    instructions: [
      'Nằm sấp, hai tay đặt ngang vai',
      'Giữ thân thẳng như một đường thẳng',
      'Hạ người xuống cho đến khi ngực gần chạm sàn',
      'Đẩy người lên về vị trí ban đầu',
      'Lặp lại 10-15 lần, 3 hiệp'
    ],
    benefits: [
      'Tăng sức mạnh cơ ngực',
      'Rèn luyện cơ core',
      'Cải thiện tư thế',
      'Tăng độ bền sức mạnh'
    ],
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  },
  {
    name: 'Yoga Surya Namaskar',
    category: 'yoga',
    muscleGroup: 'Toàn thân',
    difficulty: 'beginner',
    duration: 20,
    calories: 80,
    description: 'Chuỗi động tác chào mặt trời - 12 tư thế liên hoàn',
    videoUrl: 'https://www.youtube.com/watch?v=sample3',
    imageUrl: 'https://picsum.photos/400/300?random=3',
    equipment: ['Thảm yoga'],
    instructions: [
      'Đứng thẳng, hai tay chắp trước ngực',
      'Nâng tay lên cao và uốn cong người về phía sau',
      'Cúi người xuống chạm tay đất',
      'Nhảy hoặc bước chân về phía sau vào tư thế plank',
      'Hạ người xuống sàn',
      'Nâng ngực lên tư thế con rắn',
      'Nâng mông lên tư thế chó úp mặt',
      'Nhảy hoặc bước về phía trước',
      'Cúi người về phía trước',
      'Đứng thẳng và nâng tay lên cao',
      'Trở về tư thế ban đầu',
      'Lặp lại 5-10 lần'
    ],
    benefits: [
      'Giãn cơ toàn thân',
      'Tăng tính linh hoạt',
      'Cải thiện tuần hoàn máu',
      'Giảm stress và lo âu'
    ],
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  },
  {
    name: 'HIIT Cardio Blast',
    category: 'cardio',
    muscleGroup: 'Toàn thân',
    difficulty: 'advanced',
    duration: 25,
    calories: 350,
    description: 'Tập luyện cường độ cao xen kẽ nghỉ ngơi',
    videoUrl: 'https://www.youtube.com/watch?v=sample4',
    imageUrl: 'https://picsum.photos/400/300?random=4',
    equipment: [],
    instructions: [
      'Khởi động kỹ 5 phút',
      'Burpees - 30 giây',
      'Nghỉ - 15 giây',
      'High knees - 30 giây',
      'Nghỉ - 15 giây',
      'Mountain climbers - 30 giây',
      'Nghỉ - 15 giây',
      'Lặp lại 5 vòng',
      'Hạ nhiệt 5 phút'
    ],
    benefits: [
      'Đốt cháy mỡ cực nhanh',
      'Tăng sức bền tim phổi',
      'Tiết kiệm thời gian',
      'Tăng trao đổi chất'
    ],
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  },
  {
    name: 'Kéo xà đơn',
    category: 'strength',
    muscleGroup: 'Lưng, Tay',
    difficulty: 'advanced',
    duration: 20,
    calories: 180,
    description: 'Bài tập sức mạnh cho lưng và tay',
    videoUrl: 'https://www.youtube.com/watch?v=sample5',
    imageUrl: 'https://picsum.photos/400/300?random=5',
    equipment: ['Xà đơn'],
    instructions: [
      'Nắm chặt xà đơn, tay rộng hơn vai',
      'Treo người thẳng xuống',
      'Kéo người lên cho đến khi cằm qua xà',
      'Hạ người từ từ về vị trí ban đầu',
      'Lặp lại 8-12 lần, 3 hiệp'
    ],
    benefits: [
      'Phát triển cơ lưng xô',
      'Tăng sức mạnh grip',
      'Rèn luyện cơ tay',
      'Tăng sức mạnh tổng thể'
    ],
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  }
];

// 2. CHALLENGES (Thử thách)
const challenges = [
  {
    name: '30 Ngày Chạy Bộ',
    description: 'Hoàn thành 100km trong 30 ngày',
    type: 'individual',
    category: 'running',
    goal: {
      type: 'distance',
      value: 100,
      unit: 'km'
    },
    reward: {
      points: 500,
      badge: '🏃‍♂️',
      description: 'Huy hiệu Vận động viên Kiên trì'
    },
    duration: {
      startDate: admin.firestore.Timestamp.fromDate(new Date('2025-01-01')),
      endDate: admin.firestore.Timestamp.fromDate(new Date('2025-01-31'))
    },
    participants: 0,
    completedBy: 0,
    status: 'upcoming',
    imageUrl: 'https://picsum.photos/800/400?random=10',
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  },
  {
    name: 'Thách thức 1000 Push-ups',
    description: 'Hoàn thành 1000 hít đất trong tháng này',
    type: 'individual',
    category: 'workout',
    goal: {
      type: 'count',
      value: 1000,
      unit: 'lần'
    },
    reward: {
      points: 300,
      badge: '💪',
      description: 'Huy hiệu Sức mạnh Thép'
    },
    duration: {
      startDate: admin.firestore.Timestamp.fromDate(new Date('2024-10-01')),
      endDate: admin.firestore.Timestamp.fromDate(new Date('2024-10-31'))
    },
    participants: 125,
    completedBy: 43,
    status: 'active',
    imageUrl: 'https://picsum.photos/800/400?random=11',
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  },
  {
    name: 'Đội Nhóm Marathon',
    description: 'Cùng nhau chạy 500km trong 2 tuần',
    type: 'group',
    category: 'running',
    goal: {
      type: 'distance',
      value: 500,
      unit: 'km'
    },
    reward: {
      points: 1000,
      badge: '🏅',
      description: 'Huy hiệu Tinh Thần Đồng Đội'
    },
    duration: {
      startDate: admin.firestore.Timestamp.fromDate(new Date('2024-10-15')),
      endDate: admin.firestore.Timestamp.fromDate(new Date('2024-10-29'))
    },
    participants: 250,
    completedBy: 0,
    status: 'active',
    imageUrl: 'https://picsum.photos/800/400?random=12',
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  }
];

// 3. ACHIEVEMENTS (Thành tích)
const achievements = [
  {
    name: 'Người Mới Bắt Đầu',
    description: 'Hoàn thành bài tập đầu tiên của bạn',
    category: 'workout',
    tier: 'bronze',
    iconUrl: 'https://img.icons8.com/fluency/96/olympic-medal.png',
    unlockCondition: 'Hoàn thành 1 bài tập bất kỳ',
    rewardPoints: 10,
    unlockedCount: 450,
    isActive: true,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  },
  {
    name: 'Chạy Vượt Trội',
    description: 'Chạy tổng cộng 100km - Thành tích vận động viên thực thụ',
    category: 'running',
    tier: 'silver',
    iconUrl: 'https://img.icons8.com/fluency/96/running.png',
    unlockCondition: 'Chạy tổng cộng 100km',
    rewardPoints: 200,
    unlockedCount: 89,
    isActive: true,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  },
  {
    name: 'Chuỗi Ngày Hoàn Hảo',
    description: 'Tập luyện liên tục 7 ngày không gián đoạn',
    category: 'streak',
    tier: 'gold',
    iconUrl: 'https://img.icons8.com/fluency/96/fire-element.png',
    unlockCondition: 'Tập luyện 7 ngày liên tục',
    rewardPoints: 300,
    unlockedCount: 234,
    isActive: true,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  },
  {
    name: 'Thiền Sư',
    description: 'Hoàn thành 50 phiên thiền - Đạt được sự tĩnh tâm hoàn hảo',
    category: 'meditation',
    tier: 'platinum',
    iconUrl: 'https://img.icons8.com/fluency/96/meditation.png',
    unlockCondition: 'Hoàn thành 50 phiên thiền',
    rewardPoints: 500,
    unlockedCount: 45,
    isActive: true,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  },
  {
    name: 'Huyền Thoại T-Zone',
    description: 'Đạt 10,000 điểm tích lũy - Bậc thầy của T-Zone',
    category: 'social',
    tier: 'diamond',
    iconUrl: 'https://img.icons8.com/fluency/96/crown.png',
    unlockCondition: 'Đạt 10,000 điểm tích lũy',
    rewardPoints: 1000,
    unlockedCount: 5,
    isActive: true,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  },
  {
    name: 'Chiến Binh Sức Mạnh',
    description: 'Hoàn thành 100 bài tập sức mạnh',
    category: 'workout',
    tier: 'gold',
    iconUrl: 'https://img.icons8.com/fluency/96/dumbbell.png',
    unlockCondition: 'Hoàn thành 100 bài tập sức mạnh',
    rewardPoints: 250,
    unlockedCount: 120,
    isActive: true,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  },
  {
    name: 'Chế Độ Ăn Lành Mạnh',
    description: 'Ghi nhận 30 ngày dinh dưỡng khoa học',
    category: 'nutrition',
    tier: 'silver',
    iconUrl: 'https://img.icons8.com/fluency/96/apple.png',
    unlockCondition: 'Ghi nhận dinh dưỡng 30 ngày liên tục',
    rewardPoints: 180,
    unlockedCount: 67,
    isActive: true,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  },
  {
    name: 'Kết Nối Cộng Đồng',
    description: 'Tham gia 5 thử thách nhóm',
    category: 'social',
    tier: 'bronze',
    iconUrl: 'https://img.icons8.com/fluency/96/crowd.png',
    unlockCondition: 'Tham gia 5 thử thách nhóm',
    rewardPoints: 100,
    unlockedCount: 310,
    isActive: true,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  },
  {
    name: 'Marathon Runner',
    description: 'Hoàn thành một cự ly marathon (42km)',
    category: 'running',
    tier: 'platinum',
    iconUrl: 'https://img.icons8.com/fluency/96/medal.png',
    unlockCondition: 'Chạy 42km trong một lần',
    rewardPoints: 600,
    unlockedCount: 23,
    isActive: true,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  }
];

// 4. GUIDES (Hướng dẫn)
const guides = [
  {
    title: 'Bắt đầu với T-Zone',
    description: 'Hướng dẫn sử dụng app cho người mới',
    category: 'getting-started',
    content: `# Chào mừng đến với T-Zone!

## Bước 1: Thiết lập hồ sơ
- Cập nhật thông tin cá nhân
- Đặt mục tiêu tập luyện
- Chọn cấp độ phù hợp

## Bước 2: Khám phá bài tập
- Browse thư viện bài tập
- Xem video hướng dẫn
- Thêm vào danh sách yêu thích

## Bước 3: Bắt đầu tập luyện
- Chọn bài tập phù hợp
- Theo dõi tiến độ
- Ghi nhận thành tích

Chúc bạn tập luyện vui vẻ! 💪`,
    videoUrl: 'https://www.youtube.com/watch?v=tutorial1',
    imageUrl: 'https://picsum.photos/600/400?random=20',
    tags: ['beginner', 'tutorial', 'getting-started'],
    order: 0,
    isPublished: true,
    views: 1250,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  },
  {
    title: 'Kỹ thuật chạy bộ đúng cách',
    description: 'Hướng dẫn chi tiết về tư thế và kỹ thuật chạy',
    category: 'workout',
    content: `# Kỹ thuật chạy bộ đúng cách

## Tư thế chạy
1. Đầu và cổ thẳng
2. Vai thả lỏng
3. Tay đung đưa tự nhiên
4. Thân hơi nghiêng về phía trước

## Bước chân
- Chạm đất bằng giữa bàn chân
- Bước nhẹ nhàng
- Không giậm mạnh

## Nhịp thở
- Hít vào qua mũi
- Thở ra qua miệng
- Giữ nhịp đều đặn

## Lưu ý quan trọng
⚠️ Khởi động trước khi chạy
⚠️ Giãn cơ sau khi chạy
⚠️ Uống đủ nước`,
    videoUrl: 'https://www.youtube.com/watch?v=tutorial2',
    imageUrl: 'https://picsum.photos/600/400?random=21',
    tags: ['running', 'technique', 'tutorial'],
    order: 1,
    isPublished: true,
    views: 890,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  },
  {
    title: 'Dinh dưỡng cho vận động viên',
    description: 'Chế độ ăn uống khoa học',
    category: 'nutrition',
    content: `# Dinh dưỡng cho vận động viên

## Trước khi tập (1-2 giờ)
- Carbohydrate phức hợp
- Protein nạc
- Ít chất béo

## Trong khi tập
- Nước lọc
- Nước điện giải (nếu tập >1h)

## Sau khi tập (30 phút - 1 giờ)
- Protein để phục hồi cơ
- Carb để nạp năng lượng
- Vitamin và khoáng chất

## Thực đơn mẫu
### Bữa sáng
- Yến mạch + chuối + sữa chua
- Trứng luộc
- Nước cam

### Bữa trưa
- Cơm gạo lứt
- Thịt gà nướng
- Rau xanh

### Bữa tối
- Cá hồi nướng
- Khoai lang
- Salad`,
    videoUrl: '',
    imageUrl: 'https://picsum.photos/600/400?random=22',
    tags: ['nutrition', 'diet', 'health'],
    order: 2,
    isPublished: true,
    views: 654,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  }
];

// 5. MEDIA LIBRARY
const mediaLibrary = [
  {
    title: 'Hướng dẫn Squat chuẩn',
    description: 'Video hướng dẫn chi tiết động tác squat',
    type: 'video',
    url: 'https://storage.googleapis.com/tzone/videos/squat-tutorial.mp4',
    thumbnailUrl: 'https://picsum.photos/400/225?random=30',
    fileSize: 15728640, // 15MB
    duration: 180, // 3 minutes
    category: 'Workout',
    tags: ['squat', 'legs', 'tutorial'],
    uploadedBy: 'admin',
    views: 2340,
    downloads: 156,
    isPublic: true,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  },
  {
    title: 'Mô hình 3D - Plank',
    description: 'Hoạt ảnh 3D minh họa động tác plank',
    type: '3d-model',
    url: 'https://storage.googleapis.com/tzone/3d-models/plank.glb',
    thumbnailUrl: 'https://picsum.photos/400/225?random=31',
    fileSize: 5242880, // 5MB
    category: 'Workout',
    tags: ['plank', 'core', '3d'],
    uploadedBy: 'admin',
    views: 890,
    downloads: 45,
    isPublic: true,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  },
  {
    title: 'Yoga Flow Animation',
    description: 'Hoạt ảnh chuỗi động tác yoga',
    type: 'animation',
    url: 'https://storage.googleapis.com/tzone/animations/yoga-flow.gif',
    thumbnailUrl: 'https://picsum.photos/400/225?random=32',
    fileSize: 8388608, // 8MB
    duration: 60,
    category: 'Yoga',
    tags: ['yoga', 'flow', 'animation'],
    uploadedBy: 'admin',
    views: 1560,
    downloads: 89,
    isPublic: true,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  }
];

// 6. RUN ACTIVITIES (Mock user activities)
const runActivities = [
  {
    userId: 'user123',
    username: 'Nguyễn Văn A',
    distance: 5.2,
    duration: 32,
    avgSpeed: 9.8,
    maxSpeed: 12.5,
    calories: 320,
    elevationGain: 45,
    weather: '☀️ Nắng',
    notes: 'Chạy sáng sớm, cảm giác rất tốt!',
    createdAt: admin.firestore.FieldValue.serverTimestamp()
  },
  {
    userId: 'user456',
    username: 'Trần Thị B',
    distance: 8.5,
    duration: 48,
    avgSpeed: 10.6,
    maxSpeed: 14.2,
    calories: 520,
    elevationGain: 120,
    weather: '⛅ Có mây',
    notes: 'Tập nhóm, rất vui',
    createdAt: admin.firestore.FieldValue.serverTimestamp()
  }
];

// 7. NOTIFICATIONS
const notifications = [
  {
    title: '🎉 Chào mừng đến với T-Zone!',
    message: 'Cảm ơn bạn đã tham gia cộng đồng luyện tập của chúng tôi. Hãy bắt đầu hành trình thay đổi bản thân ngay hôm nay!',
    type: 'announcement',
    target: 'all',
    link: '/guide',
    icon: '🎉',
    sentAt: admin.firestore.FieldValue.serverTimestamp(),
    sentBy: 'admin',
    readCount: 0,
    totalSent: 1000
  },
  {
    title: '⚠️ Bảo trì hệ thống',
    message: 'Hệ thống sẽ bảo trì từ 23:00 - 24:00 hôm nay. Vui lòng lưu dữ liệu trước khi bảo trì.',
    type: 'warning',
    target: 'all',
    link: '',
    icon: '⚠️',
    sentAt: admin.firestore.FieldValue.serverTimestamp(),
    sentBy: 'admin',
    readCount: 0,
    totalSent: 1000
  }
];

// 8. SUPPORT TICKETS
const supportTickets = [
  {
    userId: 'user123',
    username: 'Nguyễn Văn A',
    userEmail: 'nguyenvana@example.com',
    subject: 'Không thể đồng bộ dữ liệu',
    message: 'Em không thể đồng bộ dữ liệu tập luyện lên cloud. Xin admin hỗ trợ.',
    category: 'bug',
    priority: 'high',
    status: 'new',
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  },
  {
    userId: 'user456',
    username: 'Trần Thị B',
    userEmail: 'tranthib@example.com',
    subject: 'Yêu cầu thêm bài tập Pilates',
    message: 'Mong admin thêm thư viện bài tập Pilates vào app ạ.',
    category: 'feature',
    priority: 'medium',
    status: 'new',
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  }
];

// ==================== SEED FUNCTIONS ====================

async function seedCollection(collectionName, data) {
  console.log(`\n📝 Seeding ${collectionName}...`);
  const batch = db.batch();
  
  for (const item of data) {
    const docRef = db.collection(collectionName).doc();
    batch.set(docRef, item);
  }
  
  await batch.commit();
  console.log(`✅ Seeded ${data.length} items to ${collectionName}`);
}

async function seedAllData() {
  try {
    console.log('🚀 Starting Firebase seed process...\n');
    
    // Seed all collections
    await seedCollection('exercises', exercises);
    await seedCollection('challenges', challenges);
    await seedCollection('achievements', achievements);
    await seedCollection('guides', guides);
    await seedCollection('media_library', mediaLibrary);
    await seedCollection('run_activities', runActivities);
    await seedCollection('admin_notifications', notifications);
    await seedCollection('support_tickets', supportTickets);
    
    console.log('\n🎉 All data seeded successfully!');
    console.log('📊 Summary:');
    console.log(`   - Exercises: ${exercises.length}`);
    console.log(`   - Challenges: ${challenges.length}`);
    console.log(`   - Achievements: ${achievements.length}`);
    console.log(`   - Guides: ${guides.length}`);
    console.log(`   - Media Library: ${mediaLibrary.length}`);
    console.log(`   - Run Activities: ${runActivities.length}`);
    console.log(`   - Notifications: ${notifications.length}`);
    console.log(`   - Support Tickets: ${supportTickets.length}`);
    
  } catch (error) {
    console.error('❌ Error seeding data:', error);
    throw error;
  }
}

// ==================== CLEAR DATA (OPTIONAL) ====================

async function clearCollection(collectionName) {
  console.log(`\n🗑️  Clearing ${collectionName}...`);
  const snapshot = await db.collection(collectionName).get();
  const batch = db.batch();
  
  snapshot.docs.forEach(doc => {
    batch.delete(doc.ref);
  });
  
  await batch.commit();
  console.log(`✅ Cleared ${snapshot.size} items from ${collectionName}`);
}

async function clearAllData() {
  try {
    console.log('🗑️  Starting clear process...\n');
    
    const collections = [
      'exercises',
      'challenges',
      'achievements',
      'guides',
      'media_library',
      'run_activities',
      'admin_notifications',
      'support_tickets'
    ];
    
    for (const collection of collections) {
      await clearCollection(collection);
    }
    
    console.log('\n✅ All data cleared successfully!');
  } catch (error) {
    console.error('❌ Error clearing data:', error);
    throw error;
  }
}

// ==================== RUN SCRIPT ====================

const args = process.argv.slice(2);
const command = args[0];

if (command === 'clear') {
  clearAllData()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
} else if (command === 'seed') {
  seedAllData()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
} else if (command === 'reset') {
  clearAllData()
    .then(() => seedAllData())
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
} else {
  console.log(`
📚 Firebase Seed Script Usage:

Commands:
  node backend/scripts/seed-firebase-data.js seed    - Seed data vào Firebase
  node backend/scripts/seed-firebase-data.js clear   - Xóa toàn bộ data
  node backend/scripts/seed-firebase-data.js reset   - Xóa và seed lại

Example:
  node backend/scripts/seed-firebase-data.js seed
  `);
  process.exit(0);
}

