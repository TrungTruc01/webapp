import { Router } from 'express';
import { getReportsData } from '../controllers/reports.controller';

const router = Router();

// Reports routes
router.get('/:username', getReportsData);

export default router;
