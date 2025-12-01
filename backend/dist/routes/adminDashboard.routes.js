"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const firebaseAuth_1 = require("../middlewares/firebaseAuth");
const adminDashboard_controller_1 = require("../controllers/adminDashboard.controller");
const router = (0, express_1.Router)();
// Admin dashboard routes
router.get('/overview', firebaseAuth_1.verifyFirebaseAuth, adminDashboard_controller_1.getOverviewStats);
router.get('/content', firebaseAuth_1.verifyFirebaseAuth, adminDashboard_controller_1.getContentStats);
router.get('/trends', firebaseAuth_1.verifyFirebaseAuth, adminDashboard_controller_1.getTrainingTrends);
router.get('/weekly', firebaseAuth_1.verifyFirebaseAuth, adminDashboard_controller_1.getWeeklyMinutes);
router.get('/recent-activities', firebaseAuth_1.verifyFirebaseAuth, adminDashboard_controller_1.getRecentActivities);
router.get('/top-users', firebaseAuth_1.verifyFirebaseAuth, adminDashboard_controller_1.getTopUsers);
router.get('/dashboard', firebaseAuth_1.verifyFirebaseAuth, adminDashboard_controller_1.getAdminDashboard);
router.get('/reports-stats', firebaseAuth_1.verifyFirebaseAuth, adminDashboard_controller_1.getReportsStats);
router.get('/users', firebaseAuth_1.verifyFirebaseAuth, adminDashboard_controller_1.getUsers);
router.get('/nutrition', firebaseAuth_1.verifyFirebaseAuth, adminDashboard_controller_1.getNutrition);
router.get('/media', firebaseAuth_1.verifyFirebaseAuth, adminDashboard_controller_1.getMedia);
router.get('/challenges', firebaseAuth_1.verifyFirebaseAuth, adminDashboard_controller_1.getChallenges);
router.get('/achievements', firebaseAuth_1.verifyFirebaseAuth, adminDashboard_controller_1.getAchievements);
router.get('/activities', firebaseAuth_1.verifyFirebaseAuth, adminDashboard_controller_1.getActivities);
router.get('/test-activities', firebaseAuth_1.verifyFirebaseAuth, adminDashboard_controller_1.testActivities);
router.get('/guides', firebaseAuth_1.verifyFirebaseAuth, adminDashboard_controller_1.getGuides);
router.get('/notifications', firebaseAuth_1.verifyFirebaseAuth, adminDashboard_controller_1.getNotifications);
router.post('/notifications', firebaseAuth_1.verifyFirebaseAuth, adminDashboard_controller_1.createNotification);
router.delete('/notifications/:id', firebaseAuth_1.verifyFirebaseAuth, adminDashboard_controller_1.deleteNotification);
router.get('/support-tickets', firebaseAuth_1.verifyFirebaseAuth, adminDashboard_controller_1.getSupportTickets);
router.get('/settings', firebaseAuth_1.verifyFirebaseAuth, adminDashboard_controller_1.getAdminSettings);
router.put('/settings', firebaseAuth_1.verifyFirebaseAuth, adminDashboard_controller_1.updateAdminSettings);
// Admin management routes
router.post('/users', firebaseAuth_1.verifyFirebaseAuth, adminDashboard_controller_1.createUser);
router.put('/users/:userId', firebaseAuth_1.verifyFirebaseAuth, adminDashboard_controller_1.updateUser);
router.delete('/users/:userId', firebaseAuth_1.verifyFirebaseAuth, adminDashboard_controller_1.deleteUser);
router.post('/activities', firebaseAuth_1.verifyFirebaseAuth, adminDashboard_controller_1.createActivity);
router.put('/activities/:activityId', firebaseAuth_1.verifyFirebaseAuth, adminDashboard_controller_1.updateActivity);
router.delete('/activities/:activityId', firebaseAuth_1.verifyFirebaseAuth, adminDashboard_controller_1.deleteActivity);
// Nutrition CRUD routes
router.post('/nutrition', firebaseAuth_1.verifyFirebaseAuth, adminDashboard_controller_1.createNutrition);
router.put('/nutrition/:id', firebaseAuth_1.verifyFirebaseAuth, adminDashboard_controller_1.updateNutrition);
router.delete('/nutrition/:id', firebaseAuth_1.verifyFirebaseAuth, adminDashboard_controller_1.deleteNutrition);
// Media CRUD routes
router.post('/media', firebaseAuth_1.verifyFirebaseAuth, adminDashboard_controller_1.createMedia);
router.put('/media/:id', firebaseAuth_1.verifyFirebaseAuth, adminDashboard_controller_1.updateMedia);
router.delete('/media/:id', firebaseAuth_1.verifyFirebaseAuth, adminDashboard_controller_1.deleteMedia);
// Exercises CRUD routes
router.get('/exercises', firebaseAuth_1.verifyFirebaseAuth, adminDashboard_controller_1.getExercises);
router.post('/exercises', firebaseAuth_1.verifyFirebaseAuth, adminDashboard_controller_1.createExercise);
router.put('/exercises/:id', firebaseAuth_1.verifyFirebaseAuth, adminDashboard_controller_1.updateExercise);
router.delete('/exercises/:id', firebaseAuth_1.verifyFirebaseAuth, adminDashboard_controller_1.deleteExercise);
// Meditations CRUD routes
router.get('/meditations', firebaseAuth_1.verifyFirebaseAuth, adminDashboard_controller_1.getMeditations);
router.post('/meditations', firebaseAuth_1.verifyFirebaseAuth, adminDashboard_controller_1.createMeditation);
router.put('/meditations/:id', firebaseAuth_1.verifyFirebaseAuth, adminDashboard_controller_1.updateMeditation);
router.delete('/meditations/:id', firebaseAuth_1.verifyFirebaseAuth, adminDashboard_controller_1.deleteMeditation);
// Full sync (Firestore -> MySQL)
router.post('/full-sync', firebaseAuth_1.verifyFirebaseAuth, adminDashboard_controller_1.syncAllToMySQL);
// Achievements CRUD routes
router.post('/achievements', firebaseAuth_1.verifyFirebaseAuth, adminDashboard_controller_1.createAchievement);
router.put('/achievements/:id', firebaseAuth_1.verifyFirebaseAuth, adminDashboard_controller_1.updateAchievement);
router.delete('/achievements/:id', firebaseAuth_1.verifyFirebaseAuth, adminDashboard_controller_1.deleteAchievement);
// Challenges CRUD routes
router.post('/challenges', firebaseAuth_1.verifyFirebaseAuth, adminDashboard_controller_1.createChallenge);
router.put('/challenges/:id', firebaseAuth_1.verifyFirebaseAuth, adminDashboard_controller_1.updateChallenge);
router.delete('/challenges/:id', firebaseAuth_1.verifyFirebaseAuth, adminDashboard_controller_1.deleteChallenge);
exports.default = router;
