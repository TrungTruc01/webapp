import { Request, Response } from 'express';
import { query } from '../config/db';

export const getUserGoals = async (req: Request, res: Response) => {
  try {
    const { username } = req.params;
    
    // Get user ID from username
    const [userRows] = await query<import('mysql2/promise').RowDataPacket[]>(
      'SELECT id FROM users WHERE username = ?',
      [username]
    );

    if (userRows.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    const userId = userRows[0].id;

    // For now, return default goals since user_goals table might not exist
    // This ensures new users get default values
    const defaultGoals = {
      daily_steps_goal: 10000,
      weekly_minutes_goal: 300,
      monthly_minutes_goal: 900,
      running_goal_minutes: 150,
      meditation_goal_minutes: 100,
      workout_goal_minutes: 100
    };
    
    res.json(defaultGoals);

  } catch (error) {
    console.error('Error fetching user goals:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
