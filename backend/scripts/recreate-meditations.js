const mysql = require('mysql2/promise');
require('dotenv').config();

async function recreateMeditations() {
  let connection;
  
  try {
    // Create connection
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || '127.0.0.1',
      port: process.env.DB_PORT || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'tzone_app'
    });

    console.log('Connected to MySQL database');

    // Drop existing table
    await connection.execute('DROP TABLE IF EXISTS meditations');
    console.log('✅ Dropped existing meditations table');

    // Create new table with correct structure
    const createTableSQL = `
      CREATE TABLE meditations (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        description TEXT NOT NULL,
        duration INT NOT NULL COMMENT 'Duration in minutes',
        level ENUM('dễ', 'trung bình', 'khó') NOT NULL,
        type ENUM('thiền tập trung', 'thiền thư giãn', 'thiền hít thở', 'thiền chánh niệm', 'thiền yoga') NOT NULL,
        status ENUM('hiển thị', 'ẩn') NOT NULL DEFAULT 'hiển thị',
        audio_url VARCHAR(500) NULL COMMENT 'URL to audio file',
        image_url VARCHAR(500) NULL COMMENT 'URL to image file',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        
        INDEX idx_name (name),
        INDEX idx_type (type),
        INDEX idx_level (level),
        INDEX idx_status (status),
        INDEX idx_created_at (created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `;

    await connection.execute(createTableSQL);
    console.log('✅ Created new meditations table with correct structure');

    // Insert sample data
    const insertSQL = `
      INSERT INTO meditations (name, description, duration, level, type, status, audio_url, image_url) VALUES
      ('Thiền chánh niệm cơ bản', 'Bài thiền giúp bạn tập trung vào hơi thở và hiện tại', 10, 'dễ', 'thiền chánh niệm', 'hiển thị', '/audio/meditation1.mp3', '/images/meditation1.jpg'),
      ('Thiền thư giãn sâu', 'Thiền giúp thư giãn toàn bộ cơ thể và tâm trí', 20, 'trung bình', 'thiền thư giãn', 'hiển thị', '/audio/meditation2.mp3', '/images/meditation2.jpg'),
      ('Thiền hít thở nâng cao', 'Kỹ thuật hít thở giúp cân bằng năng lượng', 15, 'khó', 'thiền hít thở', 'ẩn', '/audio/meditation3.mp3', '/images/meditation3.jpg'),
      ('Thiền tập trung tâm trí', 'Rèn luyện khả năng tập trung và kiểm soát tâm trí', 25, 'trung bình', 'thiền tập trung', 'hiển thị', '/audio/meditation4.mp3', '/images/meditation4.jpg'),
      ('Thiền yoga buổi sáng', 'Kết hợp yoga và thiền cho năng lượng tích cực', 30, 'dễ', 'thiền yoga', 'hiển thị', '/audio/meditation5.mp3', '/images/meditation5.jpg')
    `;

    await connection.execute(insertSQL);
    console.log('✅ Sample data inserted successfully');

    // Verify the data
    const [rows] = await connection.execute('SELECT COUNT(*) as count FROM meditations');
    console.log(`✅ Table now has ${rows[0].count} records`);

  } catch (error) {
    console.error('❌ Error recreating meditations table:', error);
    throw error;
  } finally {
    if (connection) {
      await connection.end();
      console.log('Database connection closed');
    }
  }
}

// Run the script
if (require.main === module) {
  recreateMeditations()
    .then(() => {
      console.log('Script completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Script failed:', error);
      process.exit(1);
    });
}

module.exports = { recreateMeditations };
