import mysql from 'mysql2/promise';
import { env } from './env';

// Narrowed result union compatible with mysql2 typings
export type QueryResult =
  | mysql.RowDataPacket[]
  | mysql.RowDataPacket[][]
  | mysql.OkPacket
  | mysql.OkPacket[]
  | mysql.ResultSetHeader;

// Build connection config with SSL support for production (Render, etc.)
const getConnectionConfig = () => {
  const baseConfig: mysql.PoolOptions = {
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    database: env.db.database,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    timezone: 'Z',
    // Add connection timeout for cloud databases
    connectTimeout: 10000,
    // Enable SSL for production environments (Render, etc.)
    ssl: env.nodeEnv === 'production' ? {
      rejectUnauthorized: false // Render MySQL uses self-signed certificates
    } : undefined
  };

  return baseConfig;
};

export const pool = mysql.createPool(getConnectionConfig());

export async function query<T extends QueryResult = mysql.RowDataPacket[]>(
  sql: string,
  params?: any[]
): Promise<[T, mysql.FieldPacket[]]> {
  return pool.query<T>(sql, params);
}

export async function pingDatabase(): Promise<void> {
  const connection = await pool.getConnection();
  try {
    await connection.ping();
  } finally {
    connection.release();
  }
}

export async function diagnosticQuery() {
  const [rows] = await query<mysql.RowDataPacket[]>(
    'SELECT 1 AS ok, CURRENT_USER() AS user, VERSION() AS version'
  );
  return rows[0];
}

