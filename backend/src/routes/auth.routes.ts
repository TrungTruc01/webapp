import { Router } from 'express';
import { register } from '../controllers/auth.controller';

const router = Router();

router.post('/register', register);

// Guide users hitting the URL directly in browser (GET)
router.get('/register', (_req, res) => {
  res.status(405).json({ message: 'Vui lòng gọi POST /api/auth/register với JSON body.' });
});

export default router;

