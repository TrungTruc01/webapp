import { Router } from 'express';
import { 
  getWeeklyMeditationStats,
  getLongestStreaks,
  getMeditationSuggestions,
  getOverallStats
} from '../controllers/meditationStats.controller';

const router = Router();

/**
 * Meditation statistics routes
 */

// GET /meditation-stats/weekly - Get weekly meditation statistics
router.get('/weekly', getWeeklyMeditationStats);

// GET /meditation-stats/streaks - Get users with longest streaks
router.get('/streaks', getLongestStreaks);

// GET /meditation-stats/suggestions - Get meditation suggestions
router.get('/suggestions', getMeditationSuggestions);

// GET /meditation-stats/overall - Get overall statistics
router.get('/overall', getOverallStats);

export default router;
