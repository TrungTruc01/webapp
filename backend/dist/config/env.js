"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.env = void 0;
const dotenv_1 = __importDefault(require("dotenv"));
const zod_1 = require("zod");
// Load .env file, but environment variables take precedence
// This is important for Docker where env vars are set via docker-compose
dotenv_1.default.config();
// Debug: Log environment variables (without sensitive data)
// Always log in Docker/production to help debug connection issues
console.log('🔍 Environment variables loaded:');
console.log('  DB_HOST:', process.env.DB_HOST || 'NOT SET (will use default: 127.0.0.1)');
console.log('  DB_PORT:', process.env.DB_PORT || 'NOT SET (will use default: 3306)');
console.log('  DB_USER:', process.env.DB_USER || 'NOT SET (will use default: root)');
console.log('  DB_NAME:', process.env.DB_NAME || 'NOT SET (will use default: tzone_app)');
console.log('  DATABASE_URL:', process.env.DATABASE_URL ? 'SET' : 'NOT SET');
console.log('  NODE_ENV:', process.env.NODE_ENV || 'NOT SET');
const envSchema = zod_1.z.object({
    PORT: zod_1.z.string().default('5175'),
    NODE_ENV: zod_1.z.enum(['development', 'test', 'production']).default('development'),
    // Support both DATABASE_URL (for Render, etc.) and individual DB_* vars
    DATABASE_URL: zod_1.z.string().optional(),
    DB_HOST: zod_1.z.string().default('127.0.0.1'),
    DB_PORT: zod_1.z.string().default('3306'),
    DB_USER: zod_1.z.string().default('root'),
    DB_PASSWORD: zod_1.z.string().default(''),
    DB_NAME: zod_1.z.string().default('tzone_app'),
    // Extra support for Railway-style MySQL env vars
    MYSQLHOST: zod_1.z.string().optional(),
    MYSQLPORT: zod_1.z.string().optional(),
    MYSQLUSER: zod_1.z.string().optional(),
    MYSQLPASSWORD: zod_1.z.string().optional(),
    MYSQLDATABASE: zod_1.z.string().optional(),
    MYSQL_DATABASE: zod_1.z.string().optional(),
    MYSQL_URL: zod_1.z.string().optional(),
    MYSQL_PUBLIC_URL: zod_1.z.string().optional(),
    ALLOWED_ORIGINS: zod_1.z.string().optional(),
    ADMIN_EMAIL: zod_1.z.string().optional(),
    ADMIN_PASSWORD: zod_1.z.string().optional(),
    ADMIN_FULL_NAME: zod_1.z.string().optional(),
    ADMIN_USERNAME: zod_1.z.string().optional(),
    GEMINI_API_KEY: zod_1.z.string().optional(),
    AI_MODEL: zod_1.z.string().default('gemini-2.5-flash'),
    CLOUDINARY_URL: zod_1.z.string().optional(),
    CLOUDINARY_CLOUD_NAME: zod_1.z.string().optional(),
    CLOUDINARY_API_KEY: zod_1.z.string().optional(),
    CLOUDINARY_API_SECRET: zod_1.z.string().optional(),
    SUPABASE_URL: zod_1.z.string().optional(),
    SUPABASE_ANON_KEY: zod_1.z.string().optional(),
    SUPABASE_SERVICE_ROLE_KEY: zod_1.z.string().optional(),
});
const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
    // Only log critical validation summary to avoid leaking envs
    // Future maintainers: set ZOD_ERROR_VERBOSE=true if you need full detail locally
    // eslint-disable-next-line no-console
    console.error('Invalid environment variables');
    process.exit(1);
}
// Parse DATABASE_URL if provided (format: mysql://user:password@host:port/database)
const parseDatabaseUrl = (url) => {
    if (!url)
        return null;
    try {
        const dbUrl = new URL(url);
        return {
            host: dbUrl.hostname,
            port: parseInt(dbUrl.port || '3306', 10),
            user: dbUrl.username,
            password: dbUrl.password,
            database: dbUrl.pathname.replace('/', '')
        };
    }
    catch (e) {
        console.warn('Failed to parse DATABASE_URL, using individual DB_* variables');
        return null;
    }
};
// Try to build DB config from URL-style envs first (DATABASE_URL, then Railway URLs)
const dbFromUrl = parseDatabaseUrl(parsed.data.DATABASE_URL) ||
    parseDatabaseUrl(parsed.data.MYSQL_PUBLIC_URL) ||
    parseDatabaseUrl(parsed.data.MYSQL_URL);
// Fallback: use Railway-style individual MYSQL* vars if available
const dbFromMysqlVars = parsed.data.MYSQLHOST
    ? {
        host: parsed.data.MYSQLHOST,
        port: parseInt(parsed.data.MYSQLPORT || '3306', 10),
        user: parsed.data.MYSQLUSER || parsed.data.DB_USER,
        password: parsed.data.MYSQLPASSWORD || parsed.data.DB_PASSWORD,
        database: parsed.data.MYSQLDATABASE ||
            parsed.data.MYSQL_DATABASE ||
            parsed.data.DB_NAME,
    }
    : null;
// Final fallback: classic DB_* vars (local dev, docker, etc.)
const dbConfig = dbFromUrl || dbFromMysqlVars || {
    host: parsed.data.DB_HOST,
    port: parseInt(parsed.data.DB_PORT, 10),
    user: parsed.data.DB_USER,
    password: parsed.data.DB_PASSWORD,
    database: parsed.data.DB_NAME
};
exports.env = {
    port: parseInt(parsed.data.PORT, 10),
    nodeEnv: parsed.data.NODE_ENV,
    db: dbConfig,
    allowedOrigins: parsed.data.ALLOWED_ORIGINS,
    adminSeed: {
        email: parsed.data.ADMIN_EMAIL || '',
        password: parsed.data.ADMIN_PASSWORD || 'admin1',
        fullName: parsed.data.ADMIN_FULL_NAME || 'Administrator',
        username: parsed.data.ADMIN_USERNAME || 'admin'
    },
    ai: {
        geminiApiKey: parsed.data.GEMINI_API_KEY || 'AIzaSyBestYdyavV97-e3ZKWJmPrHHQgVva0fK0',
        model: parsed.data.AI_MODEL
    },
    cloudinary: (() => {
        // Parse CLOUDINARY_URL if provided: cloudinary://api_key:api_secret@cloud_name
        if (parsed.data.CLOUDINARY_URL) {
            try {
                const url = new URL(parsed.data.CLOUDINARY_URL);
                const apiKey = url.username;
                const apiSecret = url.password;
                const cloudName = url.hostname;
                return {
                    cloudName: cloudName || parsed.data.CLOUDINARY_CLOUD_NAME || 'dkzirn7jd',
                    apiKey: apiKey || parsed.data.CLOUDINARY_API_KEY || '213866779385455',
                    apiSecret: apiSecret || parsed.data.CLOUDINARY_API_SECRET || 'LDKstzFmC-S7C-wnPaEt7b8ApFo',
                };
            }
            catch (e) {
                console.warn('Failed to parse CLOUDINARY_URL, using individual env vars or defaults');
            }
        }
        return {
            cloudName: parsed.data.CLOUDINARY_CLOUD_NAME || 'dkzirn7jd',
            apiKey: parsed.data.CLOUDINARY_API_KEY || '213866779385455',
            apiSecret: parsed.data.CLOUDINARY_API_SECRET || 'LDKstzFmC-S7C-wnPaEt7b8ApFo',
        };
    })(),
    supabase: {
        url: parsed.data.SUPABASE_URL || 'https://tfeeshbcosiriqskclzh.supabase.co',
        anonKey: parsed.data.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRmZWVzYmhjb3Npcmlxc2tjbHpoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjMyOTYzMTgsImV4cCI6MjA3ODg3MjMxOH0.pUaJfA48kCiNgfK8vr_Tlo9jFwQH60QtfcFqoP2ns3Q',
        serviceRoleKey: parsed.data.SUPABASE_SERVICE_ROLE_KEY,
    },
};
