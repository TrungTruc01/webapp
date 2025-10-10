import mysql from 'mysql2/promise';
import { env } from './env';

// Narrowed result union compatible with mysql2 typings
export type QueryResult =
  | mysql.RowDataPacket[]
  | mysql.RowDataPacket[][]
  | mysql.OkPacket
  | mysql.OkPacket[]
  | mysql.ResultSetHeader;

export const pool = mysql.createPool({
  host: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  database: env.db.database,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  timezone: 'Z'
});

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

