import { Router } from 'express';
import { getChallenges, getUserChallenges } from '../controllers/challenges.controller';

const router = Router();

// Challenges routes
router.get('/', getChallenges);
router.get('/user-challenges/:username', getUserChallenges);

export default router;
