import { Router, Request, Response } from 'express';
import { diagnosticQuery } from '../config/db';
import authRoutes from './auth.routes';
import usersRoutes from './users.routes';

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
router.use('/users', usersRoutes);

export default router;

