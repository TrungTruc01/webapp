import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env';
import bcrypt from 'bcryptjs';
import { query } from './config/db';
import { getAdminFirestore, getAdminApp } from './utils';
import { pingDatabase } from './config/db';
import routes from './routes';
import { errorHandler } from './middlewares/errorHandler';

const app = express();

// Configure CORS first, before other middleware
app.use(cors({ 
  origin: [
    'http://localhost:5173',
    'http://localhost:5175',
    'http://localhost:5176', // Frontend port
    'http://localhost:3000',
    'https://tzone-0273.web.app',
    'https://tzone-0273.firebaseapp.com'
  ],
  methods: ['GET','POST','PUT','PATCH','DELETE','OPTIONS'],
  allowedHeaders: ['Content-Type','Authorization'],
  credentials: true
}));

// Temporarily disable Helmet to test CORS
// app.use(helmet({
//   crossOriginEmbedderPolicy: false,
//   contentSecurityPolicy: false
// }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
// Explicitly handle preflight
app.options('*', cors({
  origin: [
    'http://localhost:5173',
    'http://localhost:5175',
    'http://localhost:5176', // Frontend port
    'http://localhost:3000',
    'https://tzone-0273.web.app',
    'https://tzone-0273.firebaseapp.com'
  ],
  methods: ['GET','POST','PUT','PATCH','DELETE','OPTIONS'],
  allowedHeaders: ['Content-Type','Authorization'],
  credentials: true
}));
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
  try {
    await pingDatabase();
    // eslint-disable-next-line no-console
    console.log('MySQL connection OK');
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
        const auth = app.auth();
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
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('MySQL connection FAILED:', err);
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

