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

app.use(helmet());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cors({ origin: env.corsOrigin || true }));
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
        'SELECT id FROM users WHERE email = ? LIMIT 1',
        [email]
      );
      if (existing.length === 0) {
        const pwdHash = await bcrypt.hash(password, 10);
        // Ensure username unique
        let finalUsername = username;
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
        try {
          const db = getAdminFirestore();
          await db.collection('users').doc(finalUsername).set({
            username: finalUsername,
            fullName,
            email,
            gender: 'other',
            role: 'admin',
            preferences: {}
          }, { merge: true });
        } catch {}

        // Ensure Firebase Authentication user exists with the provided credentials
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
        console.log('Seeded default admin account:', email);
      }
    }
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('MySQL connection FAILED:', err);
  }
});

export default server;

