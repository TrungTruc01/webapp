import { Router, Request, Response } from 'express';
import { getAdminApp, getAdminFirestore } from '../utils';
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
import meditationRoutes from './meditation.routes';
import meditationStatsRoutes from './meditationStats.routes';
import surveyRoutes from './survey.routes';
import aiRoutes from './ai.routes';
import cloudinaryRoutes from './cloudinary.routes';
import youtubeRoutes from './youtube.routes';
// Removed notifications routes due to Docker build issues
// import notificationsRoutes from './notifications.routes';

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

// Firebase diagnostics: verify admin init and test write access
router.get('/firebase/diagnostics', async (_req: Request, res: Response) => {
  try {
    const app = getAdminApp();
    const db = getAdminFirestore();
    await db.collection('diagnostics').doc('ping').set({
      pingedAt: new Date().toISOString()
    }, { merge: true });
    res.json({ status: 'ok', projectId: (app.options as any)?.projectId || null });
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
router.use('/meditations', meditationRoutes);
router.use('/meditation-stats', meditationStatsRoutes);
router.use('/survey', surveyRoutes);
router.use('/ai', aiRoutes);
router.use('/cloudinary', cloudinaryRoutes);
router.use('/youtube', youtubeRoutes);
// Removed notifications routes due to Docker build issues
// router.use('/notifications', notificationsRoutes);

export default router;

