"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const meditationStats_controller_1 = require("../controllers/meditationStats.controller");
const router = (0, express_1.Router)();
/**
 * Meditation statistics routes
 */
// GET /meditation-stats/weekly - Get weekly meditation statistics
router.get('/weekly', meditationStats_controller_1.getWeeklyMeditationStats);
// GET /meditation-stats/streaks - Get users with longest streaks
router.get('/streaks', meditationStats_controller_1.getLongestStreaks);
// GET /meditation-stats/suggestions - Get meditation suggestions
router.get('/suggestions', meditationStats_controller_1.getMeditationSuggestions);
// GET /meditation-stats/overall - Get overall statistics
router.get('/overall', meditationStats_controller_1.getOverallStats);
exports.default = router;
