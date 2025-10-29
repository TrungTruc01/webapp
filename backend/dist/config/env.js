"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.env = void 0;
const dotenv_1 = __importDefault(require("dotenv"));
const zod_1 = require("zod");
dotenv_1.default.config();
const envSchema = zod_1.z.object({
    PORT: zod_1.z.string().default('5175'),
    NODE_ENV: zod_1.z.enum(['development', 'test', 'production']).default('development'),
    DB_HOST: zod_1.z.string().default('127.0.0.1'),
    DB_PORT: zod_1.z.string().default('3306'),
    DB_USER: zod_1.z.string().default('root'),
    DB_PASSWORD: zod_1.z.string().default(''),
    DB_NAME: zod_1.z.string().default('tzone_app'),
    CORS_ORIGIN: zod_1.z.string().default('http://localhost:5175'),
    ADMIN_EMAIL: zod_1.z.string().optional(),
    ADMIN_PASSWORD: zod_1.z.string().optional(),
    ADMIN_FULL_NAME: zod_1.z.string().optional(),
    ADMIN_USERNAME: zod_1.z.string().optional(),
    GEMINI_API_KEY: zod_1.z.string().optional(),
    AI_MODEL: zod_1.z.string().default('gemini-2.5-flash')
});
const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
    // Only log critical validation summary to avoid leaking envs
    // Future maintainers: set ZOD_ERROR_VERBOSE=true if you need full detail locally
    // eslint-disable-next-line no-console
    console.error('Invalid environment variables');
    process.exit(1);
}
exports.env = {
    port: parseInt(parsed.data.PORT, 10),
    nodeEnv: parsed.data.NODE_ENV,
    db: {
        host: parsed.data.DB_HOST,
        port: parseInt(parsed.data.DB_PORT, 10),
        user: parsed.data.DB_USER,
        password: parsed.data.DB_PASSWORD,
        database: parsed.data.DB_NAME
    },
    corsOrigin: parsed.data.CORS_ORIGIN,
    adminSeed: {
        email: parsed.data.ADMIN_EMAIL || '',
        password: parsed.data.ADMIN_PASSWORD || 'admin1',
        fullName: parsed.data.ADMIN_FULL_NAME || 'Administrator',
        username: parsed.data.ADMIN_USERNAME || 'admin'
    },
    ai: {
        geminiApiKey: parsed.data.GEMINI_API_KEY || 'AIzaSyBestYdyavV97-e3ZKWJmPrHHQgVva0fK0',
        model: parsed.data.AI_MODEL
    }
};
