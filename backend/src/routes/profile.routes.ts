import { Router } from 'express';
import { getProfileData } from '../controllers/profile.controller';

const router = Router();

router.get('/:username', getProfileData);

export default router;
