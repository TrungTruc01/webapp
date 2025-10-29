"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteRunningSession = exports.updateRunningSession = exports.getRunningSessionById = exports.getRunningSessions = exports.saveRunningSession = void 0;
const db_1 = require("../config/db");
const saveRunningSession = async (req, res) => {
    try {
        const { userId, startTime, endTime, duration, distance, pace, calories, route, notes } = req.body;
        // Validate required fields
        if (!userId || !startTime || !endTime) {
            return res.status(400).json({
                success: false,
                error: 'Missing required fields: userId, startTime, endTime'
            });
        }
        const { firestore } = (0, db_1.getFirebase)();
        // Create running session document
        const sessionData = {
            userId,
            startTime: new Date(startTime),
            endTime: new Date(endTime),
            duration: parseInt(duration) || 0,
            distance: parseFloat(distance) || 0,
            pace: pace || '0:00',
            calories: parseInt(calories) || 0,
            route: route || {
                coordinates: [],
                startLocation: { lat: 0, lng: 0 },
                endLocation: { lat: 0, lng: 0 }
            },
            notes: notes || '',
            createdAt: new Date(),
            updatedAt: new Date()
        };
        // Save to Firestore
        const docRef = await firestore.collection('running_sessions').add(sessionData);
        res.status(201).json({
            success: true,
            data: {
                id: docRef.id,
                ...sessionData
            }
        });
    }
    catch (error) {
        console.error('Error saving running session:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to save running session'
        });
    }
};
exports.saveRunningSession = saveRunningSession;
const getRunningSessions = async (req, res) => {
    try {
        const { userId, limit = 10, offset = 0 } = req.query;
        if (!userId) {
            return res.status(400).json({
                success: false,
                error: 'userId is required'
            });
        }
        const { firestore } = (0, db_1.getFirebase)();
        // Query running sessions for the user
        let query = firestore
            .collection('running_sessions')
            .where('userId', '==', userId)
            .orderBy('createdAt', 'desc')
            .limit(parseInt(limit))
            .offset(parseInt(offset));
        const snapshot = await query.get();
        const sessions = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
        res.json({
            success: true,
            data: sessions
        });
    }
    catch (error) {
        console.error('Error fetching running sessions:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch running sessions'
        });
    }
};
exports.getRunningSessions = getRunningSessions;
const getRunningSessionById = async (req, res) => {
    try {
        const { id } = req.params;
        const { firestore } = (0, db_1.getFirebase)();
        const doc = await firestore.collection('running_sessions').doc(id).get();
        if (!doc.exists) {
            return res.status(404).json({
                success: false,
                error: 'Running session not found'
            });
        }
        res.json({
            success: true,
            data: {
                id: doc.id,
                ...doc.data()
            }
        });
    }
    catch (error) {
        console.error('Error fetching running session:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch running session'
        });
    }
};
exports.getRunningSessionById = getRunningSessionById;
const updateRunningSession = async (req, res) => {
    try {
        const { id } = req.params;
        const updateData = {
            ...req.body,
            updatedAt: new Date()
        };
        const { firestore } = (0, db_1.getFirebase)();
        await firestore.collection('running_sessions').doc(id).update(updateData);
        res.json({
            success: true,
            data: { id, ...updateData }
        });
    }
    catch (error) {
        console.error('Error updating running session:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to update running session'
        });
    }
};
exports.updateRunningSession = updateRunningSession;
const deleteRunningSession = async (req, res) => {
    try {
        const { id } = req.params;
        const { firestore } = (0, db_1.getFirebase)();
        await firestore.collection('running_sessions').doc(id).delete();
        res.json({
            success: true,
            message: 'Running session deleted successfully'
        });
    }
    catch (error) {
        console.error('Error deleting running session:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to delete running session'
        });
    }
};
exports.deleteRunningSession = deleteRunningSession;
