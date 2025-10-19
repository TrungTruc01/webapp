import { Router, Request, Response } from 'express';
import { diagnosticQuery } from '../config/db';
import authRoutes from './auth.routes';
import usersRoutes from './users.routes';
import adminRoutes from './admin.routes';
import syncRoutes from './sync.routes';
import userDataRoutes from './userData.routes';
import reportsRoutes from './reports.routes';
import rankingsRoutes from './rankings.routes';
import challengesRoutes from './challenges.routes';
import goalsRoutes from './goals.routes';
import healthDataRoutes from './healthData.routes';
import profileRoutes from './profile.routes';
import smartwatchRoutes from './smartwatch.routes';
import adminDashboardRoutes from './adminDashboard.routes';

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
router.use('/admin', adminRoutes);
router.use('/sync', syncRoutes);
router.use('/', userDataRoutes);
router.use('/reports', reportsRoutes);
router.use('/rankings', rankingsRoutes);
router.use('/challenges', challengesRoutes);
router.use('/goals', goalsRoutes);
router.use('/health', healthDataRoutes);
router.use('/profile', profileRoutes);
router.use('/smartwatch', smartwatchRoutes);
router.use('/admin-dashboard', adminDashboardRoutes);

export default router;

