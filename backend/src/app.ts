import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import compression from 'compression';
import { env } from './config/env';
import bcrypt from 'bcryptjs';
import { query } from './config/db';
import { getAdminFirestore, getAdminApp } from './utils';
import { pingDatabase } from './config/db';
import routes from './routes';
import { errorHandler } from './middlewares/errorHandler';

const app = express();

// Trust proxy - Important for rate limiting when behind reverse proxy (Railway, Render, etc.)
app.set('trust proxy', 1);

// Configure CORS first, before other middleware
// Parse ALLOWED_ORIGINS: support single origin or comma-separated origins
const getCorsOrigins = () => {
  const defaultOrigins = [
    'http://localhost:5173',
    'http://localhost:5175',
    'http://localhost:5176', // Frontend port
    'http://localhost:3000',
    'https://tzone-0273.web.app',
    'https://tzone-0273.firebaseapp.com'
  ];
  
  if (env.allowedOrigins) {
    // Parse comma-separated origins or use single origin
    const customOrigins = env.allowedOrigins.split(',').map(origin => origin.trim()).filter(Boolean);
    // Merge with defaults, avoiding duplicates
    const allOrigins = [...new Set([...defaultOrigins, ...customOrigins])];
    return allOrigins;
  }
  
  return defaultOrigins;
};

const corsOrigins = getCorsOrigins();

app.use(cors({ 
  origin: corsOrigins,
  methods: ['GET','POST','PUT','PATCH','DELETE','OPTIONS'],
  allowedHeaders: ['Content-Type','Authorization'],
  credentials: true
}));

// Security middleware - Helmet with proper configuration
app.use(helmet({
  crossOriginEmbedderPolicy: false,
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", 'data:', 'https:', 'blob:'],
      connectSrc: ["'self'", ...corsOrigins],
      fontSrc: ["'self'", 'data:'],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'", 'https:'],
      frameSrc: ["'none'"],
    },
  },
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  }
}));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
// Explicitly handle preflight
app.options('*', cors({
  origin: corsOrigins,
  methods: ['GET','POST','PUT','PATCH','DELETE','OPTIONS'],
  allowedHeaders: ['Content-Type','Authorization'],
  credentials: true
}));

// Compression middleware - compress all responses
app.use(compression({
  filter: (req, res) => {
    if (req.headers['x-no-compression']) {
      return false;
    }
    return compression.filter(req, res);
  },
  level: 6 // Balance between compression ratio and speed
}));

// Rate limiting to prevent abuse
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: env.nodeEnv === 'production' ? 100 : 1000, // Limit each IP to 100 requests per windowMs in production
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
});

// Apply rate limiting to all routes
app.use('/api/', limiter);

// Stricter rate limiting for authentication routes
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // Limit each IP to 10 login attempts per windowMs
  message: 'Too many login attempts, please try again later.',
  skipSuccessfulRequests: true, // Don't count successful requests
});

app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);

app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));

app.get('/', (_req, res) => {
  res.json({ message: 'T-Zone API', docs: '/api' });
});

app.get('/health', async (_req, res) => {
  try {
    await pingDatabase();
    res.json({ status: 'ok' });
  } catch {
    res.status(500).json({ status: 'db_unreachable' });
  }
});

app.use('/api', routes);

// 404 handler
app.use((_req, res) => {
  res.status(404).json({ error: 'Not Found' });
});

// Centralized error handler
app.use(errorHandler);

// Handle port conflicts gracefully
const server = app.listen(env.port, async () => {
  // eslint-disable-next-line no-console
  console.log(`T-Zone API listening on http://localhost:${env.port}`);
  // eslint-disable-next-line no-console
  console.log(`Environment: ${env.nodeEnv}`);
  // eslint-disable-next-line no-console
  console.log(`Database config: host=${env.db.host}, port=${env.db.port}, database=${env.db.database}, user=${env.db.user}`);
  // eslint-disable-next-line no-console
  console.log(`🔍 Raw DB_HOST from process.env: ${process.env.DB_HOST || 'NOT SET (using default)'}`);
  try {
    await pingDatabase();
    // eslint-disable-next-line no-console
    console.log('✅ MySQL connection OK');
    // Seed default admin if configured
    const { email, password, fullName, username } = env.adminSeed;
    if (email && password) {
      const [existing] = await query<import('mysql2/promise').RowDataPacket[]>(
        'SELECT id, username FROM users WHERE email = ? LIMIT 1',
        [email]
      );
      let finalUsername = username;
      if (existing.length === 0) {
        const pwdHash = await bcrypt.hash(password, 10);
        // Ensure username unique
        let suffix = 0;
        while (true) {
          const [rows] = await query<import('mysql2/promise').RowDataPacket[]>(
            'SELECT 1 FROM users WHERE username = ? LIMIT 1',
            [finalUsername]
          );
          if (rows.length === 0) break;
          suffix += 1;
          finalUsername = `${username}_${suffix}`;
        }
        const [result] = await query<import('mysql2/promise').ResultSetHeader>(
          'INSERT INTO users (username, full_name, email, password, gender) VALUES (?, ?, ?, ?, ?)',
          [finalUsername, fullName, email, pwdHash, 'other']
        );
      } else {
        // Reuse existing username if available
        finalUsername = String(existing[0].username || username);
      }

      // Upsert Firestore admin doc regardless of existence in MySQL
      try {
        const db = getAdminFirestore();
        await db.collection('admin').doc(finalUsername).set({
          username: finalUsername,
          fullName,
          email,
          role: 'admin'
        }, { merge: true });
      } catch {}

      // Ensure Firebase Authentication user exists; if exists, update password
      try {
        const app = getAdminApp();
        // Use firebase-admin v13 auth API
        const { getAuth } = await import('firebase-admin/auth');
        const auth = getAuth(app);
        try {
          const user = await auth.getUserByEmail(email);
          await auth.updateUser(user.uid, { password, displayName: fullName });
        } catch {
          await auth.createUser({ email, password, displayName: fullName });
        }
      } catch {}
      // eslint-disable-next-line no-console
      console.log('Seeded/updated default admin account:', email);
    }
  } catch (err: any) {
    // eslint-disable-next-line no-console
    console.error('❌ MySQL connection FAILED:', err.message);
    // eslint-disable-next-line no-console
    console.error('Connection details:', {
      host: env.db.host,
      port: env.db.port,
      database: env.db.database,
      user: env.db.user,
      hasPassword: !!env.db.password
    });
    if (err.code === 'ECONNREFUSED') {
      // eslint-disable-next-line no-console
      console.error('💡 Tip: Make sure DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, and DB_NAME are set correctly');
      if (env.db.host === '127.0.0.1' || env.db.host === 'localhost') {
        // eslint-disable-next-line no-console
        console.error('💡 Docker detected: If running in Docker, use:');
        // eslint-disable-next-line no-console
        console.error('   - DB_HOST=db (if using docker-compose)');
        // eslint-disable-next-line no-console
        console.error('   - DB_HOST=host.docker.internal (if MySQL is on host machine)');
      } else {
        // eslint-disable-next-line no-console
        console.error('💡 For Render/Cloud: Check your database service connection string');
      }
    }
  }
});

// Handle port conflicts
server.on('error', (err: any) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`Port ${env.port} is already in use. Please stop the existing process or use a different port.`);
    console.error('To stop existing process, run: netstat -ano | findstr :' + env.port);
    process.exit(1);
  } else {
    console.error('Server error:', err);
    process.exit(1);
  }
});

export default server;

