import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  PORT: z.string().default('5175'),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  DB_HOST: z.string().default('127.0.0.1'),
  DB_PORT: z.string().default('3306'),
  DB_USER: z.string().default('root'),
  DB_PASSWORD: z.string().default(''),
  DB_NAME: z.string().default('tzone_app'),
  CORS_ORIGIN: z.string().default('http://localhost:5175'),
  ADMIN_EMAIL: z.string().optional(),
  ADMIN_PASSWORD: z.string().optional(),
  ADMIN_FULL_NAME: z.string().optional(),
  ADMIN_USERNAME: z.string().optional(),
  GEMINI_API_KEY: z.string().optional(),
  AI_MODEL: z.string().default('gemini-2.5-flash'),
  CLOUDINARY_URL: z.string().optional(),
  CLOUDINARY_CLOUD_NAME: z.string().optional(),
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  // Only log critical validation summary to avoid leaking envs
  // Future maintainers: set ZOD_ERROR_VERBOSE=true if you need full detail locally
  // eslint-disable-next-line no-console
  console.error('Invalid environment variables');
  process.exit(1);
}

export const env = {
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
      } catch (e) {
        console.warn('Failed to parse CLOUDINARY_URL, using individual env vars or defaults');
      }
    }
    return {
      cloudName: parsed.data.CLOUDINARY_CLOUD_NAME || 'dkzirn7jd',
      apiKey: parsed.data.CLOUDINARY_API_KEY || '213866779385455',
      apiSecret: parsed.data.CLOUDINARY_API_SECRET || 'LDKstzFmC-S7C-wnPaEt7b8ApFo',
    };
  })(),
};

export type AppEnv = typeof env;

