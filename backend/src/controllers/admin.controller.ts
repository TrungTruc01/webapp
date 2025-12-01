import type { Request, Response } from 'express';
import { getAdminFirestore } from '../utils';
import { query } from '../config/db';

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

/**
 * ===== MySQL (Railway) admin helpers - only INSERT/UPDATE/DELETE/SELECT =====
 * Các hàm dưới đây làm việc trực tiếp với bảng `users` trong MySQL (Railway),
 * dùng cho giao diện admin / mobile muốn quản lý tài khoản qua backend.
 */

// Create new user (MySQL only)
export async function createUserMySQL(req: Request, res: Response) {
  try {
    const {
      id,
      username,
      fullName,
      email,
      phone,
      password,
      gender = 'other',
      role = 'user',
    } = req.body;

    if (!id || !username || !fullName || !email || !password) {
      return res.status(400).json({
        message: 'Missing required fields: id, username, fullName, email, password',
      });
    }

    const [result] = await query(
      `INSERT INTO users (
        id, username, full_name, email, phone, password, gender, role
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, username, fullName, email, phone || null, password, gender, role]
    );

    return res.status(201).json({
      message: 'User created in MySQL successfully',
      insertId: (result as any).insertId ?? id,
    });
  } catch (err) {
    return res
      .status(500)
      .json({ message: 'MySQL create user error', error: String(err) });
  }
}

// Update existing user (MySQL only)
export async function updateUserMySQL(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const { username, fullName, email, phone, gender, role, isActive } = req.body;

    if (!id) {
      return res.status(400).json({ message: 'User id is required' });
    }

    const fields: string[] = [];
    const params: any[] = [];

    if (username !== undefined) {
      fields.push('username = ?');
      params.push(username);
    }
    if (fullName !== undefined) {
      fields.push('full_name = ?');
      params.push(fullName);
    }
    if (email !== undefined) {
      fields.push('email = ?');
      params.push(email);
    }
    if (phone !== undefined) {
      fields.push('phone = ?');
      params.push(phone);
    }
    if (gender !== undefined) {
      fields.push('gender = ?');
      params.push(gender);
    }
    if (role !== undefined) {
      fields.push('role = ?');
      params.push(role);
    }
    if (isActive !== undefined) {
      fields.push('is_active = ?');
      params.push(!!isActive);
    }

    if (fields.length === 0) {
      return res.status(400).json({ message: 'No fields to update' });
    }

    params.push(id);

    const [result] = await query(
      `UPDATE users SET ${fields.join(', ')} WHERE id = ?`,
      params
    );

    return res.json({
      message: 'User updated in MySQL successfully',
      affectedRows: (result as any).affectedRows,
    });
  } catch (err) {
    return res
      .status(500)
      .json({ message: 'MySQL update user error', error: String(err) });
  }
}

// Delete user (MySQL only)
export async function deleteUserMySQL(req: Request, res: Response) {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({ message: 'User id is required' });
    }

    const [result] = await query('DELETE FROM users WHERE id = ?', [id]);

    return res.json({
      message: 'User deleted from MySQL successfully',
      affectedRows: (result as any).affectedRows,
    });
  } catch (err) {
    return res
      .status(500)
      .json({ message: 'MySQL delete user error', error: String(err) });
  }
}

// Set role using MySQL `users.role` column (no Firestore)
export async function setUserRoleMySQL(req: Request, res: Response) {
  try {
    const { id, role } = req.body;

    if (!id) {
      return res.status(400).json({ message: 'User id is required' });
    }

    if (!role || !['user', 'admin'].includes(role)) {
      return res
        .status(400)
        .json({ message: 'Invalid role. Must be: user or admin' });
    }

    const [result] = await query(
      'UPDATE users SET role = ? WHERE id = ?',
      [role, id]
    );

    return res.json({
      message: 'User role updated in MySQL successfully',
      affectedRows: (result as any).affectedRows,
    });
  } catch (err) {
    return res
      .status(500)
      .json({ message: 'MySQL set role error', error: String(err) });
  }
}

