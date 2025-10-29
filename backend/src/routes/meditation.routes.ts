import { Router } from 'express';
import { 
  getAllMeditations,
  getMeditationById,
  createMeditation,
  updateMeditation,
  deleteMeditation,
  toggleMeditationStatus,
  getMeditationsFromFirebase,
  syncAllMeditationsToFirebase
} from '../controllers/meditation.controller';

const router = Router();

/**
 * Meditation routes
 * Note: Add authentication middleware here to protect these routes
 */

// GET /meditations - Get all meditations with optional filters
router.get('/', getAllMeditations);

// GET /meditations/firebase - Get meditations from Firebase
router.get('/firebase', getMeditationsFromFirebase);

// GET /meditations/:id - Get meditation by ID
router.get('/:id', getMeditationById);

// POST /meditations - Create new meditation
router.post('/', createMeditation);

// PUT /meditations/:id - Update meditation
router.put('/:id', updateMeditation);

// DELETE /meditations/:id - Delete meditation
router.delete('/:id', deleteMeditation);

// PATCH /meditations/:id/toggle-status - Toggle meditation status
router.patch('/:id/toggle-status', toggleMeditationStatus);

// POST /meditations/firebase/sync-all - Force resync all meditations to Firebase
router.post('/firebase/sync-all', syncAllMeditationsToFirebase);

export default router;
