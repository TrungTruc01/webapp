"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const adminDashboard_controller_1 = require("../controllers/adminDashboard.controller");
const router = (0, express_1.Router)();
// Admin dashboard routes
router.get('/overview', adminDashboard_controller_1.getOverviewStats);
router.get('/content', adminDashboard_controller_1.getContentStats);
router.get('/trends', adminDashboard_controller_1.getTrainingTrends);
router.get('/weekly', adminDashboard_controller_1.getWeeklyMinutes);
router.get('/recent-activities', adminDashboard_controller_1.getRecentActivities);
router.get('/top-users', adminDashboard_controller_1.getTopUsers);
router.get('/dashboard', adminDashboard_controller_1.getAdminDashboard);
router.get('/reports-stats', adminDashboard_controller_1.getReportsStats);
router.get('/users', adminDashboard_controller_1.getUsers);
router.get('/nutrition', adminDashboard_controller_1.getNutrition);
router.get('/media', adminDashboard_controller_1.getMedia);
router.get('/challenges', adminDashboard_controller_1.getChallenges);
router.get('/achievements', adminDashboard_controller_1.getAchievements);
router.get('/activities', adminDashboard_controller_1.getActivities);
router.get('/test-activities', adminDashboard_controller_1.testActivities);
router.get('/guides', adminDashboard_controller_1.getGuides);
router.get('/notifications', adminDashboard_controller_1.getNotifications);
router.post('/notifications', adminDashboard_controller_1.createNotification);
router.delete('/notifications/:id', adminDashboard_controller_1.deleteNotification);
router.get('/support-tickets', adminDashboard_controller_1.getSupportTickets);
router.get('/settings', adminDashboard_controller_1.getAdminSettings);
router.put('/settings', adminDashboard_controller_1.updateAdminSettings);
// Admin management routes
router.post('/users', adminDashboard_controller_1.createUser);
router.put('/users/:userId', adminDashboard_controller_1.updateUser);
router.delete('/users/:userId', adminDashboard_controller_1.deleteUser);
router.post('/activities', adminDashboard_controller_1.createActivity);
router.put('/activities/:activityId', adminDashboard_controller_1.updateActivity);
router.delete('/activities/:activityId', adminDashboard_controller_1.deleteActivity);
// Nutrition CRUD routes
router.post('/nutrition', adminDashboard_controller_1.createNutrition);
router.put('/nutrition/:id', adminDashboard_controller_1.updateNutrition);
router.delete('/nutrition/:id', adminDashboard_controller_1.deleteNutrition);
// Media CRUD routes
router.post('/media', adminDashboard_controller_1.createMedia);
router.put('/media/:id', adminDashboard_controller_1.updateMedia);
router.delete('/media/:id', adminDashboard_controller_1.deleteMedia);
exports.default = router;
