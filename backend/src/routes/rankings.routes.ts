import { Router } from 'express';
import { getRankings } from '../controllers/rankings.controller';

const router = Router();

// Rankings routes
router.get('/', getRankings);

export default router;
