import type { Request, Response } from 'express';
import { getAdminFirestore } from '../utils';

/**
 * Set admin role for a user
 * Admin only endpoint
 */
export async function setUserRole(req: Request, res: Response) {
  try {
    const { username, role } = req.body;
    
    if (!username) {
      return res.status(400).json({ message: 'Username is required' });
    }
    
    if (!role || !['user', 'admin'].includes(role)) {
      return res.status(400).json({ message: 'Invalid role. Must be: user or admin' });
    }

    const db = getAdminFirestore();
    const userRef = db.collection('users').doc(username);
    const doc = await userRef.get();

    if (!doc.exists) {
      return res.status(404).json({ message: `User not found: ${username}` });
    }

    await userRef.update({ role });

    return res.json({ 
      message: `Role updated successfully`,
      username,
      role,
      email: doc.data()?.email
    });
  } catch (err) {
    return res.status(500).json({ message: 'Server error', error: String(err) });
  }
}

/**
 * Get user info including role
 * Admin only endpoint
 */
export async function getUserInfo(req: Request, res: Response) {
  try {
    const { username } = req.params;
    
    if (!username) {
      return res.status(400).json({ message: 'Username is required' });
    }

    const db = getAdminFirestore();
    const userRef = db.collection('users').doc(username);
    const doc = await userRef.get();

    if (!doc.exists) {
      return res.status(404).json({ message: `User not found: ${username}` });
    }

    const data = doc.data();
    return res.json({
      username,
      email: data?.email,
      fullName: data?.fullName,
      role: data?.role || 'user',
      phone: data?.phone,
      gender: data?.gender,
      createdAt: data?.createdAt
    });
  } catch (err) {
    return res.status(500).json({ message: 'Server error', error: String(err) });
  }
}

