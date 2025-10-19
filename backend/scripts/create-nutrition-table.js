const mysql = require('mysql2/promise');

async function createNutritionTable() {
  let connection;
  
  try {
    // Create connection
    connection = await mysql.createConnection({
      host: '127.0.0.1',
      user: 'root',
      password: '',
      database: 'tzone_app'
    });

    console.log('Connected to MySQL database');

    // Create nutrition_foods table
    const createTableSQL = `
      CREATE TABLE IF NOT EXISTS nutrition_foods (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        category ENUM('protein', 'carb', 'fat', 'vegetable', 'fruit', 'dairy', 'grain') NOT NULL DEFAULT 'protein',
        calories INT NOT NULL DEFAULT 0,
        protein DECIMAL(5,2) NOT NULL DEFAULT 0,
        carbs DECIMAL(5,2) NOT NULL DEFAULT 0,
        fat DECIMAL(5,2) NOT NULL DEFAULT 0,
        fiber DECIMAL(5,2) DEFAULT 0,
        serving_size VARCHAR(100),
        description TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `;

    await connection.execute(createTableSQL);
    console.log('✅ Created nutrition_foods table');

    // Insert sample data
    const sampleData = [
      ['Ức gà', 'protein', 165, 31, 0, 3.6, 0, '100g', 'Nguồn protein chất lượng cao'],
      ['Cơm gạo lứt', 'carb', 216, 5, 45, 1.8, 3.5, '1 chén', 'Carb phức hợp tốt cho sức khỏe'],
      ['Bơ', 'fat', 160, 2, 9, 15, 7, '100g', 'Chất béo lành mạnh'],
      ['Táo', 'fruit', 95, 0.5, 25, 0.3, 4.4, '1 quả', 'Trái cây giàu chất xơ'],
      ['Sữa chua', 'dairy', 120, 10, 12, 3.5, 0, '1 hộp', 'Probiotic tốt cho tiêu hóa'],
      ['Bông cải xanh', 'vegetable', 55, 3.7, 11, 0.6, 2.6, '100g', 'Rau xanh giàu vitamin'],
      ['Khoai lang', 'carb', 86, 1.6, 20, 0.1, 3, '1 củ', 'Carb tốt, giàu beta-carotene'],
      ['Cá hồi', 'protein', 208, 20, 0, 13, 0, '100g', 'Omega-3 và protein chất lượng'],
      ['Trứng gà', 'protein', 78, 6, 0.6, 5.3, 0, '1 quả', 'Protein hoàn chỉnh'],
      ['Yến mạch', 'grain', 150, 5, 27, 3, 4, '40g', 'Ngũ cốc nguyên hạt']
    ];

    const insertSQL = `
      INSERT INTO nutrition_foods (name, category, calories, protein, carbs, fat, fiber, serving_size, description)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
      name = VALUES(name),
      category = VALUES(category),
      calories = VALUES(calories),
      protein = VALUES(protein),
      carbs = VALUES(carbs),
      fat = VALUES(fat),
      fiber = VALUES(fiber),
      serving_size = VALUES(serving_size),
      description = VALUES(description)
    `;

    for (const data of sampleData) {
      await connection.execute(insertSQL, data);
    }

    console.log('✅ Inserted sample nutrition data');

    // Verify data
    const [rows] = await connection.execute('SELECT COUNT(*) as count FROM nutrition_foods');
    console.log(`📊 Total nutrition foods: ${rows[0].count}`);

  } catch (error) {
    console.error('❌ Error:', error.message);
    throw error;
  } finally {
    if (connection) {
      await connection.end();
      console.log('🔌 Database connection closed');
    }
  }
}

// Run the script
createNutritionTable()
  .then(() => {
    console.log('🎉 Nutrition table setup completed successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('💥 Setup failed:', error);
    process.exit(1);
  });
