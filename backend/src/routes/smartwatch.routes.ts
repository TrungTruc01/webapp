import { Router } from 'express';
import { getSmartwatchData } from '../controllers/smartwatch.controller';

const router = Router();

router.get('/:username', getSmartwatchData);

export default router;
