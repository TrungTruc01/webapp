import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env';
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
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('MySQL connection FAILED:', err);
  }
});

export default server;

