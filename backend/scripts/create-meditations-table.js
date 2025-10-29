const mysql = require('mysql2/promise');
require('dotenv').config();

async function createMeditationsTable() {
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

    // Read and execute SQL file
    const fs = require('fs');
    const path = require('path');
    const sqlFile = path.join(__dirname, 'create-meditations-table.sql');
    const sql = fs.readFileSync(sqlFile, 'utf8');

    // Split SQL into individual statements
    const statements = sql.split(';').filter(stmt => stmt.trim().length > 0);

    for (const statement of statements) {
      if (statement.trim()) {
        await connection.execute(statement);
        console.log('Executed SQL statement');
      }
    }

    console.log('✅ Meditations table created successfully with sample data');

  } catch (error) {
    console.error('❌ Error creating meditations table:', error);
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
  createMeditationsTable()
    .then(() => {
      console.log('Script completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Script failed:', error);
      process.exit(1);
    });
}

module.exports = { createMeditationsTable };
