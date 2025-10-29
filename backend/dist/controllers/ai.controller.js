"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.handleChatMessage = handleChatMessage;
exports.getChatHistory = getChatHistory;
exports.clearChatHistory = clearChatHistory;
exports.listQuickActions = listQuickActions;
const utils_1 = require("../utils");
const db_1 = require("../config/db");
const env_1 = require("../config/env");
const node_fetch_1 = __importDefault(require("node-fetch"));
// Minimal provider wrapper using environment-configured endpoint/key later
async function callAIProvider(prompt, context) {
    const apiKey = env_1.env.ai.geminiApiKey;
    const model = env_1.env.ai.model;
    if (!apiKey) {
        // Fallback responses when no API key is configured
        const fallbackResponses = [
            "Xin chào! Tôi là AI Huấn Luyện cá nhân của T-Zone. Hiện tại tôi đang trong chế độ demo. Để có trả lời thông minh, vui lòng cấu hình GEMINI_API_KEY.",
            "Tôi có thể giúp bạn với các chủ đề về sức khỏe, tập luyện, dinh dưỡng và thiền định. Tuy nhiên, hiện tại tôi đang trong chế độ demo.",
            "Để có trải nghiệm AI tốt nhất, hãy cấu hình API key trong backend. Trong khi đó, tôi có thể cung cấp thông tin cơ bản về sức khỏe.",
            "Tôi là AI của T-Zone! Hiện tại tôi đang trong chế độ demo. Bạn có thể hỏi tôi về tập luyện, dinh dưỡng, hoặc thiền định.",
            "Xin chào! Tôi sẵn sàng hỗ trợ bạn với các vấn đề về sức khỏe. Hiện tại tôi đang trong chế độ demo, nhưng vẫn có thể cung cấp lời khuyên cơ bản."
        ];
        // Simple keyword-based responses
        const lowerPrompt = prompt.toLowerCase();
        if (lowerPrompt.includes('tập') || lowerPrompt.includes('luyện') || lowerPrompt.includes('gym')) {
            return "💪 Để tập luyện hiệu quả, hãy bắt đầu với các bài tập cơ bản như chống đẩy, squat, và plank. Tập đều đặn 30 phút mỗi ngày sẽ giúp bạn cải thiện sức khỏe đáng kể!";
        }
        if (lowerPrompt.includes('ăn') || lowerPrompt.includes('dinh dưỡng') || lowerPrompt.includes('thức ăn')) {
            return "🥗 Chế độ dinh dưỡng lành mạnh bao gồm nhiều rau xanh, protein nạc, và carbohydrate phức hợp. Uống đủ nước và hạn chế đường tinh luyện sẽ giúp bạn có năng lượng tốt hơn!";
        }
        if (lowerPrompt.includes('thiền') || lowerPrompt.includes('thư giãn') || lowerPrompt.includes('stress')) {
            return "🧘 Thiền định giúp giảm stress và cải thiện tinh thần. Hãy bắt đầu với 5-10 phút mỗi ngày, tập trung vào hơi thở và thả lỏng cơ thể.";
        }
        if (lowerPrompt.includes('sức khỏe') || lowerPrompt.includes('khỏe')) {
            return "🏥 Sức khỏe tốt cần sự kết hợp của tập luyện đều đặn, dinh dưỡng cân bằng, ngủ đủ giấc và quản lý stress. Hãy bắt đầu từ những thay đổi nhỏ!";
        }
        // Return random fallback response
        return fallbackResponses[Math.floor(Math.random() * fallbackResponses.length)];
    }
    // Gemini 1.5 via REST
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${apiKey}`;
    const system = 'Bạn là AI Huấn Luyện cá nhân của ứng dụng sức khỏe T-Zone. Trả lời ngắn gọn, hành động được, lịch sự, bằng tiếng Việt, với trọng tâm: luyện tập, dinh dưỡng, nghỉ ngơi, thiền. Nếu câu hỏi ngoài phạm vi, hãy hướng dẫn an toàn.';
    const body = {
        contents: [
            { role: 'user', parts: [{ text: `${system}\n\nNgữ cảnh: ${JSON.stringify({ historyLength: context?.historyLength || 0 })}\n\nCâu hỏi: ${prompt}` }] }
        ],
        generationConfig: { temperature: 0.6, topK: 40, topP: 0.95, maxOutputTokens: 512 }
    };
    try {
        const r = await (0, node_fetch_1.default)(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
        if (!r.ok) {
            return 'Hiện không thể kết nối AI. Vui lòng thử lại sau.';
        }
        const j = await r.json();
        const text = j?.candidates?.[0]?.content?.parts?.[0]?.text || '...';
        return text;
    }
    catch (error) {
        console.warn('Gemini API error:', error);
        return 'Xin lỗi, có lỗi xảy ra khi kết nối AI. Vui lòng thử lại sau.';
    }
}
function getUserDocId(req) {
    const uid = req.firebaseUser?.uid || null;
    if (!uid)
        return null;
    return uid;
}
async function handleChatMessage(req, res) {
    try {
        const uid = getUserDocId(req);
        if (!uid)
            return res.status(401).json({ success: false, message: 'Unauthorized' });
        const { message, command } = req.body || {};
        const input = (command && typeof command === 'string') ? command : String(message || '').trim();
        if (!input)
            return res.status(400).json({ success: false, message: 'Missing message' });
        const db = (0, utils_1.getAdminFirestore)();
        const chatRef = db.collection('ai_chat').doc(uid);
        const now = new Date();
        // Load last messages for minimal context
        const snap = await chatRef.get();
        const prev = (snap.exists ? (snap.data()?.messages || []) : []);
        // Save user message first
        const userMsg = { sender: 'user', text: input, type: 'text', timestamp: now.toISOString() };
        const aiText = await callAIProvider(input, { uid, historyLength: prev.length });
        const aiMsg = { sender: 'ai', text: aiText, type: 'text', timestamp: new Date().toISOString() };
        const messages = [...prev, userMsg, aiMsg].slice(-200); // cap history
        await chatRef.set({ userId: uid, messages, lastInteraction: now }, { merge: true });
        // Update MySQL summary
        try {
            await (0, db_1.query)(`CREATE TABLE IF NOT EXISTS ai_chat_summary (
          user_id VARCHAR(128) PRIMARY KEY,
          total_messages INT NOT NULL DEFAULT 0,
          last_activity DATETIME NULL,
          ai_response_rate DECIMAL(5,2) NOT NULL DEFAULT 100.00
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`);
            await (0, db_1.query)(`INSERT INTO ai_chat_summary (user_id, total_messages, last_activity)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE total_messages = VALUES(total_messages), last_activity = VALUES(last_activity)`, [uid, messages.length, new Date()]);
        }
        catch (e) {
            // swallow summary errors
        }
        return res.json({ success: true, data: { message: aiMsg, messages } });
    }
    catch (err) {
        return res.status(500).json({ success: false, message: 'AI chat failed', error: String(err) });
    }
}
async function getChatHistory(req, res) {
    try {
        const uid = getUserDocId(req);
        if (!uid)
            return res.status(401).json({ success: false, message: 'Unauthorized' });
        const db = (0, utils_1.getAdminFirestore)();
        const snap = await db.collection('ai_chat').doc(uid).get();
        const data = snap.exists ? snap.data() : { userId: uid, messages: [], lastInteraction: null };
        return res.json({ success: true, data });
    }
    catch (err) {
        return res.status(500).json({ success: false, message: 'Failed to load history', error: String(err) });
    }
}
async function clearChatHistory(req, res) {
    try {
        const uid = getUserDocId(req);
        if (!uid)
            return res.status(401).json({ success: false, message: 'Unauthorized' });
        const db = (0, utils_1.getAdminFirestore)();
        await db.collection('ai_chat').doc(uid).set({ userId: uid, messages: [], lastInteraction: null }, { merge: true });
        await (0, db_1.query)('UPDATE ai_chat_summary SET total_messages = 0 WHERE user_id = ?', [uid]).catch(() => { });
        return res.json({ success: true });
    }
    catch (err) {
        return res.status(500).json({ success: false, message: 'Failed to clear history', error: String(err) });
    }
}
async function listQuickActions(_req, res) {
    try {
        const db = (0, utils_1.getAdminFirestore)();
        // Thử đọc từ Firestore collection
        try {
            const col = await db.collection('ai_quick_actions').orderBy('order').get();
            if (!col.empty) {
                const actions = col.docs.map((d) => ({ id: d.id, ...d.data() }));
                return res.json({ success: true, data: actions });
            }
        }
        catch (firestoreError) {
            console.warn('Firestore ai_quick_actions collection not found or error:', firestoreError);
        }
        // Fallback: trả về quick actions mặc định
        const defaultActions = [
            {
                id: 'workout_plan',
                title: 'Tạo kế hoạch tập luyện',
                description: 'Hướng dẫn tạo kế hoạch tập luyện phù hợp',
                icon: '💪',
                order: 1,
                prompt: 'Tôi muốn tạo một kế hoạch tập luyện phù hợp với thể trạng hiện tại'
            },
            {
                id: 'nutrition_advice',
                title: 'Tư vấn dinh dưỡng',
                description: 'Lời khuyên về chế độ ăn uống lành mạnh',
                icon: '🥗',
                order: 2,
                prompt: 'Tôi cần tư vấn về chế độ dinh dưỡng để hỗ trợ tập luyện'
            },
            {
                id: 'meditation_guide',
                title: 'Hướng dẫn thiền định',
                description: 'Các kỹ thuật thiền định và thư giãn',
                icon: '🧘',
                order: 3,
                prompt: 'Tôi muốn học cách thiền định để giảm stress và cải thiện sức khỏe'
            },
            {
                id: 'fitness_tips',
                title: 'Mẹo tập luyện',
                description: 'Các mẹo và lời khuyên tập luyện hiệu quả',
                icon: '🏃',
                order: 4,
                prompt: 'Tôi muốn biết các mẹo tập luyện để đạt hiệu quả tốt nhất'
            },
            {
                id: 'health_check',
                title: 'Kiểm tra sức khỏe',
                description: 'Đánh giá tình trạng sức khỏe hiện tại',
                icon: '🏥',
                order: 5,
                prompt: 'Tôi muốn kiểm tra và đánh giá tình trạng sức khỏe hiện tại'
            },
            {
                id: 'motivation',
                title: 'Động lực tập luyện',
                description: 'Tìm cảm hứng và động lực để duy trì tập luyện',
                icon: '🔥',
                order: 6,
                prompt: 'Tôi cần động lực và cảm hứng để tiếp tục tập luyện'
            }
        ];
        return res.json({ success: true, data: defaultActions });
    }
    catch (err) {
        console.error('Error in listQuickActions:', err);
        return res.status(500).json({ success: false, message: 'Failed to load quick actions', error: String(err) });
    }
}
