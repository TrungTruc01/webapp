import express from 'express';
import { verifyFirebaseAuth, FirebaseUserRequest } from '../middlewares/firebaseAuth';
import { handleChatMessage, getChatHistory, clearChatHistory, listQuickActions } from '../controllers/ai.controller';

const router = express.Router();

// Chat with AI
router.post('/chat', verifyFirebaseAuth, (req: FirebaseUserRequest, res) => handleChatMessage(req, res));

// Get chat history
router.get('/history', verifyFirebaseAuth, (req: FirebaseUserRequest, res) => getChatHistory(req, res));

// Clear chat history
router.delete('/history', verifyFirebaseAuth, (req: FirebaseUserRequest, res) => clearChatHistory(req, res));

// Quick actions configuration (public read)
router.get('/quick-actions', (req, res) => listQuickActions(req, res));

export default router;


