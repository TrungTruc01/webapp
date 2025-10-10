import type { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { query } from '../config/db';

export async function register(req: Request, res: Response) {
  const { full_name, email, password, gender, phone, accept } = req.body ?? {};

  if (!full_name || !email || !password) {
    return res.status(400).json({ message: 'Vui lòng nhập đủ họ tên, email, mật khẩu.' });
  }
  if (phone && !/^\d{1,10}$/.test(String(phone))) {
    return res.status(400).json({ message: 'Số điện thoại chỉ gồm số và tối đa 10 chữ số.' });
  }

  try {
    const passwordHash = await bcrypt.hash(String(password), 10);

    // Check existing user
    const [existing] = await query<import('mysql2/promise').RowDataPacket[]>(
      'SELECT id FROM users WHERE email = ? LIMIT 1',
      [email]
    );
    if (existing.length > 0) {
      return res.status(409).json({ message: 'Email đã được sử dụng.' });
    }

    // Detect if optional columns exist to avoid failing on older schemas
    const [cols] = await query<import('mysql2/promise').RowDataPacket[]>(
      "SHOW COLUMNS FROM users WHERE Field IN ('phone','accepted_terms')"
    );
    const hasPhone = cols.some((c) => c.Field === 'phone');
    const hasAccepted = cols.some((c) => c.Field === 'accepted_terms');

    let sql = '';
    const params: any[] = [];
    if (hasPhone && hasAccepted) {
      sql = 'INSERT INTO users (full_name, email, phone, password, gender, accepted_terms) VALUES (?, ?, ?, ?, ?, ?)';
      params.push(full_name, email, phone ?? null, passwordHash, gender ?? 'other', Boolean(accept));
    } else if (hasPhone && !hasAccepted) {
      sql = 'INSERT INTO users (full_name, email, phone, password, gender) VALUES (?, ?, ?, ?, ?)';
      params.push(full_name, email, phone ?? null, passwordHash, gender ?? 'other');
    } else if (!hasPhone && hasAccepted) {
      sql = 'INSERT INTO users (full_name, email, password, gender, accepted_terms) VALUES (?, ?, ?, ?, ?)';
      params.push(full_name, email, passwordHash, gender ?? 'other', Boolean(accept));
    } else {
      sql = 'INSERT INTO users (full_name, email, password, gender) VALUES (?, ?, ?, ?)';
      params.push(full_name, email, passwordHash, gender ?? 'other');
    }

    const [result] = await query<import('mysql2/promise').ResultSetHeader>(sql, params);

    return res.status(201).json({ message: 'Đăng ký thành công', userId: result.insertId });
  } catch (err) {
    return res.status(500).json({ message: 'Lỗi máy chủ', error: String(err) });
  }
}

