/**
 * Script để seed dữ liệu thực phẩm vào Firestore
 * Chạy script: npx tsx src/scripts/seedFoodDatabase.ts
 */

import { getFirebase } from '../lib/firebase'
import { collection, addDoc, getDocs, query } from 'firebase/firestore'

// Database thực phẩm Việt Nam - với thông tin dinh dưỡng đầy đủ
const VIETNAMESE_FOODS = [
  // BREAKFAST - SÁng
  {
    name: 'Phở bò',
    calories: 450,
    protein: 25,
    carbs: 65,
    fat: 10,
    fiber: 3,
    servingSize: '1',
    servingUnit: 'tô',
    category: 'breakfast',
    isCommon: true,
    description: 'Phở bò truyền thống với thịt bò và bánh phở'
  },
  {
    name: 'Bánh mì trứng',
    calories: 350,
    protein: 15,
    carbs: 45,
    fat: 12,
    fiber: 2,
    servingSize: '1',
    servingUnit: 'cái',
    category: 'breakfast',
    isCommon: true,
    description: 'Bánh mì với trứng ốp la'
  },
  {
    name: 'Xôi gà',
    calories: 380,
    protein: 20,
    carbs: 55,
    fat: 10,
    fiber: 2,
    servingSize: '1',
    servingUnit: 'phần',
    category: 'breakfast',
    isCommon: true,
    description: 'Xôi nếp với thịt gà xé'
  },
  {
    name: 'Bún bò Huế',
    calories: 480,
    protein: 28,
    carbs: 60,
    fat: 15,
    fiber: 3,
    servingSize: '1',
    servingUnit: 'tô',
    category: 'breakfast',
    isCommon: true,
    description: 'Bún bò Huế cay với giò heo'
  },
  {
    name: 'Sữa tươi',
    calories: 120,
    protein: 8,
    carbs: 12,
    fat: 5,
    fiber: 0,
    servingSize: '250',
    servingUnit: 'ml',
    category: 'drink',
    isCommon: true,
    description: 'Sữa tươi không đường'
  },
  {
    name: 'Cà phê sữa đá',
    calories: 150,
    protein: 3,
    carbs: 25,
    fat: 4,
    fiber: 0,
    servingSize: '1',
    servingUnit: 'ly',
    category: 'drink',
    isCommon: true,
    description: 'Cà phê pha phin với sữa đặc'
  },

  // LUNCH - TRƯA
  {
    name: 'Cơm gà nướng',
    calories: 550,
    protein: 35,
    carbs: 65,
    fat: 15,
    fiber: 2,
    servingSize: '1',
    servingUnit: 'phần',
    category: 'lunch',
    isCommon: true,
    description: 'Cơm trắng với gà nướng mật ong'
  },
  {
    name: 'Cơm tấm sườn',
    calories: 600,
    protein: 30,
    carbs: 70,
    fat: 20,
    fiber: 2,
    servingSize: '1',
    servingUnit: 'phần',
    category: 'lunch',
    isCommon: true,
    description: 'Cơm tấm với sườn nướng'
  },
  {
    name: 'Bún chả',
    calories: 480,
    protein: 25,
    carbs: 55,
    fat: 18,
    fiber: 3,
    servingSize: '1',
    servingUnit: 'phần',
    category: 'lunch',
    isCommon: true,
    description: 'Bún với chả nướng và nước mắm'
  },
  {
    name: 'Rau xào',
    calories: 80,
    protein: 3,
    carbs: 10,
    fat: 4,
    fiber: 4,
    servingSize: '1',
    servingUnit: 'đĩa',
    category: 'lunch',
    isCommon: true,
    description: 'Rau củ xào tỏi'
  },
  {
    name: 'Canh chua cá',
    calories: 120,
    protein: 15,
    carbs: 8,
    fat: 3,
    fiber: 2,
    servingSize: '1',
    servingUnit: 'bát',
    category: 'lunch',
    isCommon: true,
    description: 'Canh chua với cá lóc'
  },
  {
    name: 'Mì xào giòn',
    calories: 520,
    protein: 20,
    carbs: 65,
    fat: 22,
    fiber: 3,
    servingSize: '1',
    servingUnit: 'đĩa',
    category: 'lunch',
    isCommon: true,
    description: 'Mì giòn xào thập cẩm'
  },

  // DINNER - TỐI
  {
    name: 'Cá hồi nướng',
    calories: 320,
    protein: 35,
    carbs: 0,
    fat: 20,
    fiber: 0,
    servingSize: '150',
    servingUnit: 'gram',
    category: 'dinner',
    isCommon: true,
    description: 'Cá hồi nướng bơ tỏi'
  },
  {
    name: 'Salad rau củ',
    calories: 80,
    protein: 2,
    carbs: 12,
    fat: 3,
    fiber: 5,
    servingSize: '1',
    servingUnit: 'đĩa',
    category: 'dinner',
    isCommon: true,
    description: 'Salad rau xanh với dầu olive'
  },
  {
    name: 'Súp gà nấm',
    calories: 180,
    protein: 18,
    carbs: 12,
    fat: 8,
    fiber: 2,
    servingSize: '1',
    servingUnit: 'bát',
    category: 'dinner',
    isCommon: true,
    description: 'Súp gà với nấm rơm'
  },
  {
    name: 'Đậu hũ xào',
    calories: 200,
    protein: 15,
    carbs: 10,
    fat: 12,
    fiber: 3,
    servingSize: '1',
    servingUnit: 'đĩa',
    category: 'dinner',
    isCommon: true,
    description: 'Đậu hũ xào nấm và rau'
  },
  {
    name: 'Thịt bò xào bông cải',
    calories: 280,
    protein: 28,
    carbs: 15,
    fat: 14,
    fiber: 4,
    servingSize: '1',
    servingUnit: 'đĩa',
    category: 'dinner',
    isCommon: true,
    description: 'Thịt bò xào với bông cải xanh'
  },

  // SNACKS - NHẶT
  {
    name: 'Táo',
    calories: 95,
    protein: 0.5,
    carbs: 25,
    fat: 0.3,
    fiber: 4,
    servingSize: '1',
    servingUnit: 'quả',
    category: 'snack',
    isCommon: true,
    description: 'Táo tươi medium size'
  },
  {
    name: 'Chuối',
    calories: 105,
    protein: 1.3,
    carbs: 27,
    fat: 0.4,
    fiber: 3,
    servingSize: '1',
    servingUnit: 'quả',
    category: 'snack',
    isCommon: true,
    description: 'Chuối chín medium size'
  },
  {
    name: 'Hạt hạnh nhân',
    calories: 170,
    protein: 6,
    carbs: 6,
    fat: 15,
    fiber: 4,
    servingSize: '30',
    servingUnit: 'gram',
    category: 'snack',
    isCommon: true,
    description: 'Hạt hạnh nhân rang'
  },
  {
    name: 'Sữa chua Hy Lạp',
    calories: 100,
    protein: 10,
    carbs: 8,
    fat: 3.5,
    fiber: 0,
    servingSize: '150',
    servingUnit: 'gram',
    category: 'snack',
    isCommon: true,
    description: 'Sữa chua không đường'
  },
  {
    name: 'Protein bar',
    calories: 200,
    protein: 20,
    carbs: 25,
    fat: 8,
    fiber: 3,
    servingSize: '1',
    servingUnit: 'thanh',
    category: 'snack',
    isCommon: true,
    description: 'Thanh protein cho người tập'
  },
  {
    name: 'Trứng luộc',
    calories: 70,
    protein: 6,
    carbs: 0.6,
    fat: 5,
    fiber: 0,
    servingSize: '1',
    servingUnit: 'quả',
    category: 'snack',
    isCommon: true,
    description: 'Trứng gà luộc chín'
  },

  // MORE VIETNAMESE DISHES
  {
    name: 'Cơm rang',
    calories: 400,
    protein: 12,
    carbs: 60,
    fat: 14,
    fiber: 2,
    servingSize: '1',
    servingUnit: 'đĩa',
    category: 'lunch',
    isCommon: true,
    description: 'Cơm rang thập cẩm'
  },
  {
    name: 'Gỏi cuốn',
    calories: 150,
    protein: 8,
    carbs: 22,
    fat: 3,
    fiber: 2,
    servingSize: '2',
    servingUnit: 'cuốn',
    category: 'snack',
    isCommon: true,
    description: 'Gỏi cuốn tôm thịt'
  },
  {
    name: 'Chả giò',
    calories: 220,
    protein: 10,
    carbs: 18,
    fat: 14,
    fiber: 1,
    servingSize: '3',
    servingUnit: 'cái',
    category: 'snack',
    isCommon: true,
    description: 'Chả giò rán giòn'
  },
  {
    name: 'Bánh xèo',
    calories: 350,
    protein: 15,
    carbs: 40,
    fat: 16,
    fiber: 3,
    servingSize: '1',
    servingUnit: 'cái',
    category: 'lunch',
    isCommon: true,
    description: 'Bánh xèo miền Trung'
  },
  {
    name: 'Hủ tiếu Nam Vang',
    calories: 420,
    protein: 22,
    carbs: 58,
    fat: 12,
    fiber: 2,
    servingSize: '1',
    servingUnit: 'tô',
    category: 'breakfast',
    isCommon: true,
    description: 'Hủ tiếu với tôm thịt'
  },
  {
    name: 'Bò kho',
    calories: 380,
    protein: 30,
    carbs: 25,
    fat: 18,
    fiber: 3,
    servingSize: '1',
    servingUnit: 'bát',
    category: 'lunch',
    isCommon: true,
    description: 'Bò kho với bánh mì'
  },
  {
    name: 'Bún riêu',
    calories: 400,
    protein: 20,
    carbs: 52,
    fat: 14,
    fiber: 3,
    servingSize: '1',
    servingUnit: 'tô',
    category: 'lunch',
    isCommon: true,
    description: 'Bún riêu cua'
  },
  {
    name: 'Nước cam ép',
    calories: 110,
    protein: 1.5,
    carbs: 26,
    fat: 0.5,
    fiber: 0.5,
    servingSize: '250',
    servingUnit: 'ml',
    category: 'drink',
    isCommon: true,
    description: 'Nước cam tươi ép'
  },
  {
    name: 'Trà xanh',
    calories: 0,
    protein: 0,
    carbs: 0,
    fat: 0,
    fiber: 0,
    servingSize: '250',
    servingUnit: 'ml',
    category: 'drink',
    isCommon: true,
    description: 'Trà xanh không đường'
  },
  {
    name: 'Sinh tố bơ',
    calories: 280,
    protein: 5,
    carbs: 35,
    fat: 15,
    fiber: 7,
    servingSize: '1',
    servingUnit: 'ly',
    category: 'drink',
    isCommon: true,
    description: 'Sinh tố bơ với sữa đặc'
  }
]

async function seedFoodDatabase() {
  try {
    const { db } = getFirebase()
    const foodCollection = collection(db, 'food_database')

    console.log('🌱 Starting food database seed...')

    // Check if database already has data
    const existingDocs = await getDocs(query(foodCollection))
    if (existingDocs.size > 0) {
      console.log(`⚠️  Database already has ${existingDocs.size} items. Skipping seed.`)
      console.log('   If you want to reseed, please clear the collection first.')
      return
    }

    // Add each food item
    let count = 0
    for (const food of VIETNAMESE_FOODS) {
      await addDoc(foodCollection, {
        ...food,
        createdAt: new Date(),
        updatedAt: new Date()
      })
      count++
      console.log(`  ✓ Added: ${food.name} (${count}/${VIETNAMESE_FOODS.length})`)
    }

    console.log(`\n✅ Successfully seeded ${count} food items!`)
    console.log('🍽️  Food database is ready to use.')
  } catch (error) {
    console.error('❌ Error seeding food database:', error)
    throw error
  }
}

// Run the seed function
seedFoodDatabase()
  .then(() => {
    console.log('\n✨ Seed completed successfully!')
    // process.exit(0)
  })
  .catch((error) => {
    console.error('\n💥 Seed failed:', error)
    // process.exit(1)
  })

