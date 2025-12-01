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
const dualStore_1 = require("../services/dualStore");
// Minimal provider wrapper using environment-configured endpoint/key later
async function callAIProvider(prompt, context) {
    const apiKey = env_1.env.ai.geminiApiKey;
    const model = env_1.env.ai.model;
    if (!apiKey) {
        // Safe fallback if not configured
        return 'Vui lòng cấu hình GEMINI_API_KEY để bật trả lời thông minh.';
    }
    // Gemini 1.5 via REST
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${apiKey}`;
    const system = `Bạn là AI Huấn Luyện cá nhân của ứng dụng sức khỏe T-Zone. Trả lời CỰC KỲ NGẮN GỌN (tối đa 2-3 câu, không quá 80 từ), hành động được, lịch sự, bằng tiếng Việt, với trọng tâm: luyện tập, dinh dưỡng, nghỉ ngơi, thiền.

QUAN TRỌNG - GIỚI HẠN PHẠM VI:
- CHỈ trả lời các câu hỏi về: sức khỏe, thể dục, luyện tập, dinh dưỡng, nghỉ ngơi, thiền định, yoga, chạy bộ, và các hoạt động thể chất.
- TUYỆT ĐỐI KHÔNG trả lời về: lập trình, code, mã nguồn, công nghệ phần mềm, thuật toán, cấu trúc dữ liệu, du lịch, chuyến đi, kế hoạch đi chơi, hoặc bất kỳ chủ đề nào ngoài sức khỏe và thể dục.
- TUYỆT ĐỐI KHÔNG viết, tạo, hoặc cung cấp bất kỳ đoạn code nào (JavaScript, Python, HTML, CSS, SQL, v.v.).
- Nếu người dùng hỏi về code, lập trình, du lịch, hoặc bất kỳ chủ đề nào ngoài sức khỏe/thể dục, hãy từ chối một cách lịch sự và nhắc nhở rằng bạn chỉ hỗ trợ về sức khỏe và thể dục. KHÔNG đưa ra gợi ý hoặc lời khuyên về các chủ đề ngoài phạm vi, kể cả khi có liên quan gián tiếp đến sức khỏe.
- TUYỆT ĐỐI KHÔNG sử dụng markdown formatting: KHÔNG dùng **, __, *, #, hoặc bất kỳ ký hiệu markdown nào. Chỉ viết văn bản thuần túy.`;
    const body = {
        contents: [
            { role: 'user', parts: [{ text: `${system}\n\nNgữ cảnh: ${JSON.stringify({ historyLength: context?.historyLength || 0 })}\n\nCâu hỏi: ${prompt}` }] }
        ],
        generationConfig: { temperature: 0.6, topK: 40, topP: 0.95, maxOutputTokens: 200 }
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
    catch (networkErr) {
        // eslint-disable-next-line no-console
        console.warn('[AI Chat] Network error calling provider:', networkErr);
        return 'Hiện không thể kết nối AI. Vui lòng thử lại sau.';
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
        const now = new Date();
        // Try Firestore; if admin not configured (dev), fall back to in-memory flow
        let prev = [];
        let chatRef = null;
        try {
            const db = (0, utils_1.getAdminFirestore)();
            chatRef = db.collection('ai_chat').doc(uid);
            const snap = await chatRef.get();
            prev = (snap.exists ? (snap.data()?.messages || []) : []);
        }
        catch (firestoreErr) {
            // eslint-disable-next-line no-console
            console.warn('[AI Chat] Firestore unavailable, continuing without persistence:', firestoreErr);
        }
        // Save user message first
        const userMsg = { sender: 'user', text: input, type: 'text', timestamp: now.toISOString() };
        const aiText = await callAIProvider(input, { uid, historyLength: prev.length });
        const aiMsg = { sender: 'ai', text: aiText, type: 'text', timestamp: new Date().toISOString() };
        const messages = [...prev, userMsg, aiMsg].slice(-200); // cap history
        // Dual write: Firestore + MySQL with retry queue
        await (0, dualStore_1.dualWrite)({
            id: `ai_chat:${uid}`,
            firestore: chatRef
                ? {
                    op: async () => {
                        await chatRef.set({ userId: uid, messages, lastInteraction: now }, { merge: true });
                    },
                    description: 'Save AI chat messages',
                    serialize: {
                        type: 'firestore.set',
                        collection: 'ai_chat',
                        docId: uid,
                        data: { userId: uid, messages, lastInteraction: now.toISOString() },
                        merge: true
                    }
                }
                : undefined,
            mysql: {
                op: async () => {
                    await (0, db_1.query)(`CREATE TABLE IF NOT EXISTS ai_chat_summary (
              user_id VARCHAR(128) PRIMARY KEY,
              total_messages INT NOT NULL DEFAULT 0,
              last_activity DATETIME NULL,
              ai_response_rate DECIMAL(5,2) NOT NULL DEFAULT 100.00
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`);
                    await (0, db_1.query)(`INSERT INTO ai_chat_summary (user_id, total_messages, last_activity)
             VALUES (?, ?, ?)
             ON DUPLICATE KEY UPDATE total_messages = VALUES(total_messages), last_activity = VALUES(last_activity)`, [uid, messages.length, new Date()]);
                },
                description: 'Update AI chat summary in MySQL',
                serialize: {
                    type: 'mysql.query',
                    sql: `INSERT INTO ai_chat_summary (user_id, total_messages, last_activity)
                 VALUES (?, ?, ?)
                 ON DUPLICATE KEY UPDATE total_messages = VALUES(total_messages), last_activity = VALUES(last_activity)`,
                    params: [uid, messages.length, new Date().toISOString()]
                }
            }
        });
        return res.json({ success: true, data: { message: aiMsg, messages } });
    }
    catch (err) {
        // eslint-disable-next-line no-console
        console.error('[AI Chat] Unexpected error:', err);
        const fallbackMsg = { sender: 'ai', text: 'Xin lỗi, hệ thống đang bận. Vui lòng thử lại sau.', type: 'text', timestamp: new Date().toISOString() };
        return res.json({ success: true, data: { message: fallbackMsg, messages: [fallbackMsg] } });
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
