"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getSmartwatchData = void 0;
const db_1 = require("../config/db");
const getSmartwatchData = async (req, res) => {
    try {
        const { username } = req.params;
        // Get user ID from username
        const [userRows] = await (0, db_1.query)('SELECT id FROM users WHERE username = ?', [username]);
        if (userRows.length === 0) {
            return res.status(404).json({ message: 'User not found' });
        }
        const userId = userRows[0].id;
        // For now, return default smartwatch data since we don't have a smartwatch table yet
        // This ensures the component works without errors
        const smartwatchData = {
            devices: [
                {
                    id: 1,
                    name: 'Apple Watch Series 9',
                    model: 'A2972',
                    battery: 85,
                    lastSync: new Date().toISOString(),
                    isConnected: true,
                    syncStatus: 'success',
                    type: 'smartwatch',
                    features: ['heart_rate', 'steps', 'sleep', 'gps']
                }
            ],
            permissions: {
                bluetooth: true,
                location: true,
                backgroundLocation: false,
                notifications: true,
                health: true
            },
            syncSettings: {
                autoSync: true,
                hrLiveSync: true,
                stepsSync: true,
                sleepDataSync: true,
                gpsSync: false
            }
        };
        res.json(smartwatchData);
    }
    catch (error) {
        console.error('Error fetching smartwatch data:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.getSmartwatchData = getSmartwatchData;
