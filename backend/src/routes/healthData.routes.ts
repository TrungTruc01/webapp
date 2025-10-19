import { Router } from 'express';
import { getHealthData } from '../controllers/healthData.controller';

const router = Router();

router.get('/:username', getHealthData);

export default router;
