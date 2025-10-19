import { Router } from 'express';
import { getUserData, getUserSteps, getSmartwatchData } from '../controllers/userData.controller';

const router = Router();

// Get user data
router.get('/user-data/:username', getUserData);

// Get user steps
router.get('/user-steps/:username', getUserSteps);

// Get smartwatch data
router.get('/smartwatch/:username', getSmartwatchData);

export default router;
