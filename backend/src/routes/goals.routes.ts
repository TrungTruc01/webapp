import { Router } from 'express';
import { getUserGoals } from '../controllers/goals.controller';

const router = Router();

router.get('/:username', getUserGoals);

export default router;
