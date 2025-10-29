"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAllMeditations = getAllMeditations;
exports.getMeditationById = getMeditationById;
exports.createMeditation = createMeditation;
exports.updateMeditation = updateMeditation;
exports.deleteMeditation = deleteMeditation;
exports.getMeditationsFromFirebase = getMeditationsFromFirebase;
exports.toggleMeditationStatus = toggleMeditationStatus;
exports.syncAllMeditationsToFirebase = syncAllMeditationsToFirebase;
const db_1 = require("../config/db");
const firebaseMeditation_service_1 = require("../services/firebaseMeditation.service");
/**
 * Get all meditations
 */
async function getAllMeditations(req, res) {
    try {
        const { search, type, level, sortBy = 'name', sortOrder = 'asc' } = req.query;
        let sql = `
      SELECT 
        id, name, description, duration, level, type, status, 
        audio_url as audioUrl, image_url as imageUrl, created_at as createdAt
      FROM meditations 
      WHERE 1=1
    `;
        const params = [];
        // Add search filter
        if (search) {
            sql += ` AND (name LIKE ? OR description LIKE ?)`;
            params.push(`%${search}%`, `%${search}%`);
        }
        // Add type filter
        if (type) {
            sql += ` AND type = ?`;
            params.push(type);
        }
        // Add level filter
        if (level) {
            sql += ` AND level = ?`;
            params.push(level);
        }
        // Add sorting
        const validSortFields = ['name', 'duration', 'created_at'];
        const sortField = validSortFields.includes(sortBy) ? sortBy : 'name';
        const order = sortOrder === 'desc' ? 'DESC' : 'ASC';
        sql += ` ORDER BY ${sortField} ${order}`;
        const [rows] = await (0, db_1.query)(sql, params);
        // Sync to Firebase in background
        try {
            await firebaseMeditation_service_1.firebaseMeditationService.syncAllFromMySQL(rows);
        }
        catch (error) {
            console.error('Warning: Failed to sync to Firebase:', error);
        }
        return res.json({
            success: true,
            data: rows,
            total: rows.length
        });
    }
    catch (err) {
        console.error('Error fetching meditations:', err);
        return res.status(500).json({
            success: false,
            message: 'Failed to fetch meditations',
            error: String(err)
        });
    }
}
/**
 * Get meditation by ID
 */
async function getMeditationById(req, res) {
    try {
        const { id } = req.params;
        const [rows] = await (0, db_1.query)(`SELECT 
        id, name, description, duration, level, type, status, 
        audio_url as audioUrl, image_url as imageUrl, created_at as createdAt
      FROM meditations WHERE id = ?`, [id]);
        if (!rows || rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Meditation not found'
            });
        }
        return res.json({
            success: true,
            data: rows[0]
        });
    }
    catch (err) {
        console.error('Error fetching meditation:', err);
        return res.status(500).json({
            success: false,
            message: 'Failed to fetch meditation',
            error: String(err)
        });
    }
}
/**
 * Create new meditation
 */
async function createMeditation(req, res) {
    try {
        const { name, description, duration, level, type, status = 'hiển thị', audioUrl, imageUrl } = req.body;
        // Validate required fields
        if (!name || !description || !duration || !level || !type) {
            return res.status(400).json({
                success: false,
                message: 'Missing required fields: name, description, duration, level, type'
            });
        }
        // Validate level
        const validLevels = ['dễ', 'trung bình', 'khó'];
        if (!validLevels.includes(level)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid level. Must be: dễ, trung bình, khó'
            });
        }
        // Validate type
        const validTypes = ['thiền tập trung', 'thiền thư giãn', 'thiền hít thở', 'thiền chánh niệm', 'thiền yoga'];
        if (!validTypes.includes(type)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid type. Must be one of: thiền tập trung, thiền thư giãn, thiền hít thở, thiền chánh niệm, thiền yoga'
            });
        }
        // Validate status
        const validStatuses = ['hiển thị', 'ẩn'];
        if (!validStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid status. Must be: hiển thị, ẩn'
            });
        }
        const [result] = await (0, db_1.query)(`INSERT INTO meditations 
       (name, description, duration, level, type, status, audio_url, image_url, created_at) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())`, [name, description, duration, level, type, status, audioUrl || null, imageUrl || null]);
        const insertId = result.insertId;
        // Fetch the created meditation
        const [rows] = await (0, db_1.query)(`SELECT 
        id, name, description, duration, level, type, status, 
        audio_url as audioUrl, image_url as imageUrl, created_at as createdAt
      FROM meditations WHERE id = ?`, [insertId]);
        // Sync to Firebase
        let firebaseSynced = false;
        try {
            await firebaseMeditation_service_1.firebaseMeditationService.syncToFirebase(rows[0]);
            firebaseSynced = true;
        }
        catch (error) {
            console.error('Warning: Failed to sync new meditation to Firebase:', error);
            // Fallback: attempt batch resync of all meditations so collection is at least consistent
            try {
                const [allRows] = await (0, db_1.query)(`SELECT 
          id, name, description, duration, level, type, status, 
          audio_url as audioUrl, image_url as imageUrl, created_at as createdAt
        FROM meditations`);
                await firebaseMeditation_service_1.firebaseMeditationService.syncAllFromMySQL(allRows);
            }
            catch (e) {
                console.error('Warning: Fallback batch sync also failed:', e);
            }
        }
        return res.status(201).json({
            success: true,
            message: 'Meditation created successfully',
            data: rows[0],
            firebaseSynced
        });
    }
    catch (err) {
        console.error('Error creating meditation:', err);
        return res.status(500).json({
            success: false,
            message: 'Failed to create meditation',
            error: String(err)
        });
    }
}
/**
 * Update meditation
 */
async function updateMeditation(req, res) {
    try {
        const { id } = req.params;
        const { name, description, duration, level, type, status, audioUrl, imageUrl } = req.body;
        // Check if meditation exists
        const [existingRows] = await (0, db_1.query)('SELECT id FROM meditations WHERE id = ?', [id]);
        if (!existingRows || existingRows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Meditation not found'
            });
        }
        // Validate level if provided
        if (level) {
            const validLevels = ['dễ', 'trung bình', 'khó'];
            if (!validLevels.includes(level)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid level. Must be: dễ, trung bình, khó'
                });
            }
        }
        // Validate type if provided
        if (type) {
            const validTypes = ['thiền tập trung', 'thiền thư giãn', 'thiền hít thở', 'thiền chánh niệm', 'thiền yoga'];
            if (!validTypes.includes(type)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid type. Must be one of: thiền tập trung, thiền thư giãn, thiền hít thở, thiền chánh niệm, thiền yoga'
                });
            }
        }
        // Validate status if provided
        if (status) {
            const validStatuses = ['hiển thị', 'ẩn'];
            if (!validStatuses.includes(status)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid status. Must be: hiển thị, ẩn'
                });
            }
        }
        // Build dynamic update query
        const updateFields = [];
        const params = [];
        if (name !== undefined) {
            updateFields.push('name = ?');
            params.push(name);
        }
        if (description !== undefined) {
            updateFields.push('description = ?');
            params.push(description);
        }
        if (duration !== undefined) {
            updateFields.push('duration = ?');
            params.push(duration);
        }
        if (level !== undefined) {
            updateFields.push('level = ?');
            params.push(level);
        }
        if (type !== undefined) {
            updateFields.push('type = ?');
            params.push(type);
        }
        if (status !== undefined) {
            updateFields.push('status = ?');
            params.push(status);
        }
        if (audioUrl !== undefined) {
            updateFields.push('audio_url = ?');
            params.push(audioUrl);
        }
        if (imageUrl !== undefined) {
            updateFields.push('image_url = ?');
            params.push(imageUrl);
        }
        if (updateFields.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'No fields to update'
            });
        }
        updateFields.push('updated_at = NOW()');
        params.push(id);
        await (0, db_1.query)(`UPDATE meditations SET ${updateFields.join(', ')} WHERE id = ?`, params);
        // Fetch the updated meditation
        const [rows] = await (0, db_1.query)(`SELECT 
        id, name, description, duration, level, type, status, 
        audio_url as audioUrl, image_url as imageUrl, created_at as createdAt
      FROM meditations WHERE id = ?`, [id]);
        // Sync to Firebase
        try {
            await firebaseMeditation_service_1.firebaseMeditationService.syncToFirebase(rows[0]);
        }
        catch (error) {
            console.error('Warning: Failed to sync updated meditation to Firebase:', error);
        }
        return res.json({
            success: true,
            message: 'Meditation updated successfully',
            data: rows[0]
        });
    }
    catch (err) {
        console.error('Error updating meditation:', err);
        return res.status(500).json({
            success: false,
            message: 'Failed to update meditation',
            error: String(err)
        });
    }
}
/**
 * Delete meditation
 */
async function deleteMeditation(req, res) {
    try {
        const { id } = req.params;
        // Check if meditation exists
        const [existingRows] = await (0, db_1.query)('SELECT id FROM meditations WHERE id = ?', [id]);
        if (!existingRows || existingRows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Meditation not found'
            });
        }
        await (0, db_1.query)('DELETE FROM meditations WHERE id = ?', [id]);
        // Delete from Firebase
        try {
            await firebaseMeditation_service_1.firebaseMeditationService.deleteFromFirebase(parseInt(id));
        }
        catch (error) {
            console.error('Warning: Failed to delete meditation from Firebase:', error);
        }
        return res.json({
            success: true,
            message: 'Meditation deleted successfully'
        });
    }
    catch (err) {
        console.error('Error deleting meditation:', err);
        return res.status(500).json({
            success: false,
            message: 'Failed to delete meditation',
            error: String(err)
        });
    }
}
/**
 * Get meditations from Firebase (real-time)
 */
async function getMeditationsFromFirebase(req, res) {
    try {
        const meditations = await firebaseMeditation_service_1.firebaseMeditationService.getAllFromFirebase();
        return res.json({
            success: true,
            data: meditations,
            total: meditations.length,
            source: 'firebase'
        });
    }
    catch (err) {
        console.error('Error fetching meditations from Firebase:', err);
        return res.status(500).json({
            success: false,
            message: 'Failed to fetch meditations from Firebase',
            error: String(err)
        });
    }
}
/**
 * Toggle meditation status
 */
async function toggleMeditationStatus(req, res) {
    try {
        const { id } = req.params;
        // Get current status
        const [rows] = await (0, db_1.query)('SELECT status FROM meditations WHERE id = ?', [id]);
        if (!rows || rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Meditation not found'
            });
        }
        const currentStatus = rows[0].status;
        const newStatus = currentStatus === 'hiển thị' ? 'ẩn' : 'hiển thị';
        await (0, db_1.query)('UPDATE meditations SET status = ?, updated_at = NOW() WHERE id = ?', [newStatus, id]);
        // Sync to Firebase
        try {
            const [rows] = await (0, db_1.query)(`SELECT 
          id, name, description, duration, level, type, status, 
          audio_url as audioUrl, image_url as imageUrl, created_at as createdAt
        FROM meditations WHERE id = ?`, [id]);
            await firebaseMeditation_service_1.firebaseMeditationService.syncToFirebase(rows[0]);
        }
        catch (error) {
            console.error('Warning: Failed to sync status change to Firebase:', error);
        }
        return res.json({
            success: true,
            message: `Meditation status updated to ${newStatus}`,
            data: { status: newStatus }
        });
    }
    catch (err) {
        console.error('Error toggling meditation status:', err);
        return res.status(500).json({
            success: false,
            message: 'Failed to toggle meditation status',
            error: String(err)
        });
    }
}
/**
 * Admin: Force resync all meditations from MySQL to Firebase
 */
async function syncAllMeditationsToFirebase(_req, res) {
    try {
        const [rows] = await (0, db_1.query)(`SELECT 
        id, name, description, duration, level, type, status, 
        audio_url as audioUrl, image_url as imageUrl, created_at as createdAt
      FROM meditations`);
        await firebaseMeditation_service_1.firebaseMeditationService.syncAllFromMySQL(rows);
        return res.json({ success: true, message: `Synced ${Array.isArray(rows) ? rows.length : 0} meditations to Firebase` });
    }
    catch (err) {
        console.error('Error syncing all meditations to Firebase:', err);
        return res.status(500).json({
            success: false,
            message: 'Failed to sync meditations to Firebase',
            error: String(err)
        });
    }
}
