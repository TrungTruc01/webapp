import { Router } from 'express';
import { verifyFirebaseAuth, FirebaseUserRequest } from '../middlewares/firebaseAuth';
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
  deleteActivity,
  createAchievement,
  updateAchievement,
  deleteAchievement,
  createChallenge,
  updateChallenge,
  deleteChallenge,
  getExercises,
  createExercise,
  updateExercise,
  deleteExercise,
  getMeditations,
  createMeditation,
  updateMeditation,
  deleteMeditation,
  syncAllToMySQL
} from '../controllers/adminDashboard.controller';

const router = Router();

// Admin dashboard routes
router.get('/overview', verifyFirebaseAuth, getOverviewStats);
router.get('/content', verifyFirebaseAuth, getContentStats);
router.get('/trends', verifyFirebaseAuth, getTrainingTrends);
router.get('/weekly', verifyFirebaseAuth, getWeeklyMinutes);
router.get('/recent-activities', verifyFirebaseAuth, getRecentActivities);
router.get('/top-users', verifyFirebaseAuth, getTopUsers);
router.get('/dashboard', verifyFirebaseAuth, getAdminDashboard);
router.get('/reports-stats', verifyFirebaseAuth, getReportsStats);
router.get('/users', verifyFirebaseAuth, getUsers);
router.get('/nutrition', verifyFirebaseAuth, getNutrition);
router.get('/media', verifyFirebaseAuth, getMedia);
router.get('/challenges', verifyFirebaseAuth, getChallenges);
router.get('/achievements', verifyFirebaseAuth, getAchievements);
router.get('/activities', verifyFirebaseAuth, getActivities);
router.get('/test-activities', verifyFirebaseAuth, testActivities);
router.get('/guides', verifyFirebaseAuth, getGuides);
router.get('/notifications', verifyFirebaseAuth, getNotifications);
router.post('/notifications', verifyFirebaseAuth, createNotification);
router.delete('/notifications/:id', verifyFirebaseAuth, deleteNotification);
router.get('/support-tickets', verifyFirebaseAuth, getSupportTickets);
router.get('/settings', verifyFirebaseAuth, getAdminSettings);
router.put('/settings', verifyFirebaseAuth, updateAdminSettings);

// Admin management routes
router.post('/users', verifyFirebaseAuth, createUser);
router.put('/users/:userId', verifyFirebaseAuth, updateUser);
router.delete('/users/:userId', verifyFirebaseAuth, deleteUser);
router.post('/activities', verifyFirebaseAuth, createActivity);
router.put('/activities/:activityId', verifyFirebaseAuth, updateActivity);
router.delete('/activities/:activityId', verifyFirebaseAuth, deleteActivity);

// Nutrition CRUD routes
router.post('/nutrition', verifyFirebaseAuth, createNutrition);
router.put('/nutrition/:id', verifyFirebaseAuth, updateNutrition);
router.delete('/nutrition/:id', verifyFirebaseAuth, deleteNutrition);

// Media CRUD routes
router.post('/media', verifyFirebaseAuth, createMedia);
router.put('/media/:id', verifyFirebaseAuth, updateMedia);
router.delete('/media/:id', verifyFirebaseAuth, deleteMedia);

// Exercises CRUD routes
router.get('/exercises', verifyFirebaseAuth, getExercises);
router.post('/exercises', verifyFirebaseAuth, createExercise);
router.put('/exercises/:id', verifyFirebaseAuth, updateExercise);
router.delete('/exercises/:id', verifyFirebaseAuth, deleteExercise);

// Meditations CRUD routes
router.get('/meditations', verifyFirebaseAuth, getMeditations);
router.post('/meditations', verifyFirebaseAuth, createMeditation);
router.put('/meditations/:id', verifyFirebaseAuth, updateMeditation);
router.delete('/meditations/:id', verifyFirebaseAuth, deleteMeditation);

// Full sync (Firestore -> MySQL)
router.post('/full-sync', verifyFirebaseAuth, syncAllToMySQL);

// Achievements CRUD routes
router.post('/achievements', verifyFirebaseAuth, createAchievement);
router.put('/achievements/:id', verifyFirebaseAuth, updateAchievement);
router.delete('/achievements/:id', verifyFirebaseAuth, deleteAchievement);

// Challenges CRUD routes
router.post('/challenges', verifyFirebaseAuth, createChallenge);
router.put('/challenges/:id', verifyFirebaseAuth, updateChallenge);
router.delete('/challenges/:id', verifyFirebaseAuth, deleteChallenge);

export default router;
