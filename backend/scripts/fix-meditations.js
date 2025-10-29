const mysql = require('mysql2/promise');
require('dotenv').config();

async function fixMeditations() {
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

    // Check current structure
    const [columns] = await connection.execute('DESCRIBE meditations');
    console.log('Current table structure:');
    columns.forEach(col => {
      console.log(`- ${col.Field}: ${col.Type}`);
    });

    // Add missing columns one by one
    const addColumns = [
      "ALTER TABLE meditations ADD COLUMN level ENUM('dễ', 'trung bình', 'khó') NOT NULL DEFAULT 'dễ'",
      "ALTER TABLE meditations ADD COLUMN type ENUM('thiền tập trung', 'thiền thư giãn', 'thiền hít thở', 'thiền chánh niệm', 'thiền yoga') NOT NULL DEFAULT 'thiền chánh niệm'",
      "ALTER TABLE meditations ADD COLUMN status ENUM('hiển thị', 'ẩn') NOT NULL DEFAULT 'hiển thị'",
      "ALTER TABLE meditations ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP"
    ];

    for (const statement of addColumns) {
      try {
        await connection.execute(statement);
        console.log('✅ Added column');
      } catch (error) {
        if (error.code === 'ER_DUP_FIELDNAME') {
          console.log('⚠️  Column already exists, skipping...');
        } else {
          console.log('⚠️  Error:', error.message);
        }
      }
    }

    // Check if we need to rename columns
    const hasName = columns.some(col => col.Field === 'name');
    const hasDuration = columns.some(col => col.Field === 'duration');

    if (!hasName) {
      try {
        await connection.execute('ALTER TABLE meditations CHANGE title name VARCHAR(255) NOT NULL');
        console.log('✅ Renamed title to name');
      } catch (error) {
        console.log('⚠️  Error renaming title:', error.message);
      }
    }

    if (!hasDuration) {
      try {
        await connection.execute('ALTER TABLE meditations CHANGE duration_minutes duration INT NOT NULL');
        console.log('✅ Renamed duration_minutes to duration');
      } catch (error) {
        console.log('⚠️  Error renaming duration:', error.message);
      }
    }

    // Add indexes
    const indexes = [
      'CREATE INDEX idx_name ON meditations (name)',
      'CREATE INDEX idx_type ON meditations (type)',
      'CREATE INDEX idx_level ON meditations (level)',
      'CREATE INDEX idx_status ON meditations (status)'
    ];

    for (const statement of indexes) {
      try {
        await connection.execute(statement);
        console.log('✅ Created index');
      } catch (error) {
        if (error.code === 'ER_DUP_KEYNAME') {
          console.log('⚠️  Index already exists, skipping...');
        } else {
          console.log('⚠️  Error creating index:', error.message);
        }
      }
    }

    // Insert sample data if table is empty
    const [rows] = await connection.execute('SELECT COUNT(*) as count FROM meditations');
    const count = rows[0].count;

    if (count === 0) {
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
    } else {
      console.log(`✅ Table already has ${count} records`);
    }

    // Verify final structure
    const [finalColumns] = await connection.execute('DESCRIBE meditations');
    console.log('\n📋 Final table structure:');
    finalColumns.forEach(col => {
      console.log(`- ${col.Field}: ${col.Type} ${col.Null === 'NO' ? 'NOT NULL' : 'NULL'}`);
    });

  } catch (error) {
    console.error('❌ Error fixing meditations table:', error);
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
  fixMeditations()
    .then(() => {
      console.log('Script completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Script failed:', error);
      process.exit(1);
    });
}

module.exports = { fixMeditations };
