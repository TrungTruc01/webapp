"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const meditation_controller_1 = require("../controllers/meditation.controller");
const router = (0, express_1.Router)();
/**
 * Meditation routes
 * Note: Add authentication middleware here to protect these routes
 */
// GET /meditations - Get all meditations with optional filters
router.get('/', meditation_controller_1.getAllMeditations);
// GET /meditations/firebase - Get meditations from Firebase
router.get('/firebase', meditation_controller_1.getMeditationsFromFirebase);
// GET /meditations/:id - Get meditation by ID
router.get('/:id', meditation_controller_1.getMeditationById);
// POST /meditations - Create new meditation
router.post('/', meditation_controller_1.createMeditation);
// PUT /meditations/:id - Update meditation
router.put('/:id', meditation_controller_1.updateMeditation);
// DELETE /meditations/:id - Delete meditation
router.delete('/:id', meditation_controller_1.deleteMeditation);
// PATCH /meditations/:id/toggle-status - Toggle meditation status
router.patch('/:id/toggle-status', meditation_controller_1.toggleMeditationStatus);
// POST /meditations/firebase/sync-all - Force resync all meditations to Firebase
router.post('/firebase/sync-all', meditation_controller_1.syncAllMeditationsToFirebase);
exports.default = router;
