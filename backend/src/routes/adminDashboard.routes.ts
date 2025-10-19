import { Router } from 'express';
import { 
  getOverviewStats, 
  getContentStats, 
  getTrainingTrends, 
  getWeeklyMinutes, 
  getRecentActivities, 
  getTopUsers, 
  getAdminDashboard,
  getReportsStats,
  getUsers,
  getNutrition,
  getMedia,
  getChallenges,
  getAchievements,
  getActivities,
  testActivities,
  getGuides,
  getNotifications,
  createNotification,
  deleteNotification,
  getSupportTickets,
  getAdminSettings,
  updateAdminSettings,
  createNutrition,
  updateNutrition,
  deleteNutrition,
  createMedia,
  updateMedia,
  deleteMedia,
  createUser,
  updateUser,
  deleteUser,
  createActivity,
  updateActivity,
  deleteActivity
} from '../controllers/adminDashboard.controller';

const router = Router();

// Admin dashboard routes
router.get('/overview', getOverviewStats);
router.get('/content', getContentStats);
router.get('/trends', getTrainingTrends);
router.get('/weekly', getWeeklyMinutes);
router.get('/recent-activities', getRecentActivities);
router.get('/top-users', getTopUsers);
router.get('/dashboard', getAdminDashboard);
router.get('/reports-stats', getReportsStats);
router.get('/users', getUsers);
router.get('/nutrition', getNutrition);
router.get('/media', getMedia);
router.get('/challenges', getChallenges);
router.get('/achievements', getAchievements);
router.get('/activities', getActivities);
router.get('/test-activities', testActivities);
router.get('/guides', getGuides);
router.get('/notifications', getNotifications);
router.post('/notifications', createNotification);
router.delete('/notifications/:id', deleteNotification);
router.get('/support-tickets', getSupportTickets);
router.get('/settings', getAdminSettings);
router.put('/settings', updateAdminSettings);

// Admin management routes
router.post('/users', createUser);
router.put('/users/:userId', updateUser);
router.delete('/users/:userId', deleteUser);
router.post('/activities', createActivity);
router.put('/activities/:activityId', updateActivity);
router.delete('/activities/:activityId', deleteActivity);

// Nutrition CRUD routes
router.post('/nutrition', createNutrition);
router.put('/nutrition/:id', updateNutrition);
router.delete('/nutrition/:id', deleteNutrition);

// Media CRUD routes
router.post('/media', createMedia);
router.put('/media/:id', updateMedia);
router.delete('/media/:id', deleteMedia);

export default router;
