import { Router, Request, Response } from 'express';
import { diagnosticQuery } from '../config/db';
import authRoutes from './auth.routes';

const router = Router();

router.get('/', (_req: Request, res: Response) => {
  res.json({ message: 'Welcome to T-Zone API' });
});

router.get('/db/diagnostics', async (_req: Request, res: Response) => {
  try {
    const info = await diagnosticQuery();
    res.json({ status: 'ok', info });
  } catch (err) {
    res.status(500).json({ status: 'error', error: String(err) });
  }
});

router.use('/auth', authRoutes);

export default router;

