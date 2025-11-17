"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.pool = void 0;
exports.query = query;
exports.pingDatabase = pingDatabase;
exports.diagnosticQuery = diagnosticQuery;
const promise_1 = __importDefault(require("mysql2/promise"));
const env_1 = require("./env");
// Build connection config with SSL support for production (Render, etc.)
const getConnectionConfig = () => {
    const baseConfig = {
        host: env_1.env.db.host,
        port: env_1.env.db.port,
        user: env_1.env.db.user,
        password: env_1.env.db.password,
        database: env_1.env.db.database,
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0,
        timezone: 'Z',
        // Add connection timeout for cloud databases
        connectTimeout: 10000,
        // Enable SSL for production environments (Render, etc.)
        ssl: env_1.env.nodeEnv === 'production' ? {
            rejectUnauthorized: false // Render MySQL uses self-signed certificates
        } : undefined
    };
    return baseConfig;
};
exports.pool = promise_1.default.createPool(getConnectionConfig());
async function query(sql, params) {
    return exports.pool.query(sql, params);
}
async function pingDatabase() {
    const connection = await exports.pool.getConnection();
    try {
        await connection.ping();
    }
    finally {
        connection.release();
    }
}
async function diagnosticQuery() {
    const [rows] = await query('SELECT 1 AS ok, CURRENT_USER() AS user, VERSION() AS version');
    return rows[0];
}
