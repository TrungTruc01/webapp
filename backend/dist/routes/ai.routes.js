"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const firebaseAuth_1 = require("../middlewares/firebaseAuth");
const ai_controller_1 = require("../controllers/ai.controller");
const router = express_1.default.Router();
// Chat with AI
router.post('/chat', firebaseAuth_1.verifyFirebaseAuth, (req, res) => (0, ai_controller_1.handleChatMessage)(req, res));
// Get chat history
router.get('/history', firebaseAuth_1.verifyFirebaseAuth, (req, res) => (0, ai_controller_1.getChatHistory)(req, res));
// Clear chat history
router.delete('/history', firebaseAuth_1.verifyFirebaseAuth, (req, res) => (0, ai_controller_1.clearChatHistory)(req, res));
// Quick actions configuration (public read)
router.get('/quick-actions', (req, res) => (0, ai_controller_1.listQuickActions)(req, res));
exports.default = router;
