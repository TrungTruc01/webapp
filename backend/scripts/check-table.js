const mysql = require('mysql2/promise');
require('dotenv').config();

async function checkTable() {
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

    // Check if table exists
    const [tables] = await connection.execute("SHOW TABLES LIKE 'meditations'");
    console.log('Tables found:', tables);

    if (tables.length > 0) {
      // Describe table structure
      const [columns] = await connection.execute('DESCRIBE meditations');
      console.log('Table structure:');
      columns.forEach(col => {
        console.log(`- ${col.Field}: ${col.Type} ${col.Null === 'NO' ? 'NOT NULL' : 'NULL'} ${col.Key ? `(${col.Key})` : ''}`);
      });
    } else {
      console.log('Table does not exist');
    }

  } catch (error) {
    console.error('❌ Error checking table:', error);
  } finally {
    if (connection) {
      await connection.end();
      console.log('Database connection closed');
    }
  }
}

checkTable();
