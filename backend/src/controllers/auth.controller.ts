import type { Request, Response } from 'express';
import admin from 'firebase-admin';
import bcrypt from 'bcryptjs';
import { query } from '../config/db';
import { getAdminFirestore } from '../utils';
import { getAdminApp } from '../utils';

export async function register(req: Request, res: Response) {
  const { full_name, email, password, gender, phone, accept, username: usernameRaw } = req.body ?? {};

  // Aggregate field errors to report chi tiết
  const errors: Record<string, string> = {};
  if (!full_name) errors.full_name = 'Vui lòng nhập họ tên';
  // Username định dạng 3-30 ký tự: chữ, số, _ (nếu người dùng nhập)
  if (usernameRaw && !/^[a-zA-Z0-9_]{3,30}$/.test(String(usernameRaw))) {
    errors.username = 'Tên người dùng chỉ gồm chữ, số, _, 3-30 ký tự';
  }
  // Email đơn giản
  if (!email) errors.email = 'Vui lòng nhập email';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email))) errors.email = 'Email không hợp lệ';
  // Chính sách mật khẩu: tối thiểu 6 ký tự, có hoa, thường, số, ký tự đặc biệt
  const strongPwd = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^\w\s]).{6,}$/;
  if (!password) errors.password = 'Vui lòng nhập mật khẩu';
  else if (!strongPwd.test(String(password))) errors.password = 'Mật khẩu tối thiểu 6 ký tự, có hoa, thường, số và ký tự đặc biệt';
  if (phone && !/^\d{1,10}$/.test(String(phone))) errors.phone = 'Số điện thoại chỉ gồm số và tối đa 10 chữ số';
  if (accept === false) errors.accept = 'Bạn cần đồng ý Điều khoản & Chính sách';
  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ message: 'Dữ liệu không hợp lệ', errors });
  }

  try {
    const passwordHash = await bcrypt.hash(String(password), 10);

    // Generate slug-style username from full_name
    function slugify(input: string): string {
      return input
        .normalize('NFD')
        .replace(/\p{Diacritic}/gu, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .replace(/_{2,}/g, '_')
        .slice(0, 30);
    }

    async function ensureUniqueUsername(base: string): Promise<string> {
      let candidate = base || 'user';
      let suffix = 0;
      // Check until unique or up to reasonable tries
      // eslint-disable-next-line no-constant-condition
      while (true) {
        const toCheck = suffix === 0 ? candidate : `${candidate}_${suffix}`;
        const [rows] = await query<import('mysql2/promise').RowDataPacket[]>(
          'SELECT 1 FROM users WHERE username = ? LIMIT 1',
          [toCheck]
        );
        if (rows.length === 0) return toCheck;
        suffix += 1;
      }
    }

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
      "SHOW COLUMNS FROM users WHERE Field IN ('phone','accepted_terms','username')"
    );
    const hasPhone = cols.some((c) => c.Field === 'phone');
    const hasAccepted = cols.some((c) => c.Field === 'accepted_terms');
    const hasUsername = cols.some((c) => c.Field === 'username');

    const baseUsername = slugify(String(usernameRaw || full_name || ''));
    const username = await ensureUniqueUsername(baseUsername);

    let sql = '';
    const params: any[] = [];
    if (hasUsername && hasPhone && hasAccepted) {
      sql = 'INSERT INTO users (username, full_name, email, phone, password, gender, accepted_terms) VALUES (?, ?, ?, ?, ?, ?, ?)';
      params.push(username, full_name, email, phone ?? null, passwordHash, gender ?? 'other', Boolean(accept));
    } else if (hasUsername && hasPhone && !hasAccepted) {
      sql = 'INSERT INTO users (username, full_name, email, phone, password, gender) VALUES (?, ?, ?, ?, ?, ?)';
      params.push(username, full_name, email, phone ?? null, passwordHash, gender ?? 'other');
    } else if (hasUsername && !hasPhone && hasAccepted) {
      sql = 'INSERT INTO users (username, full_name, email, password, gender, accepted_terms) VALUES (?, ?, ?, ?, ?, ?)';
      params.push(username, full_name, email, passwordHash, gender ?? 'other', Boolean(accept));
    } else if (hasUsername && !hasPhone && !hasAccepted) {
      sql = 'INSERT INTO users (username, full_name, email, password, gender) VALUES (?, ?, ?, ?, ?)';
      params.push(username, full_name, email, passwordHash, gender ?? 'other');
    } else if (!hasUsername && hasPhone && hasAccepted) {
      sql = 'INSERT INTO users (full_name, email, phone, password, gender, accepted_terms) VALUES (?, ?, ?, ?, ?, ?)';
      params.push(full_name, email, phone ?? null, passwordHash, gender ?? 'other', Boolean(accept));
    } else if (!hasUsername && hasPhone && !hasAccepted) {
      sql = 'INSERT INTO users (full_name, email, phone, password, gender) VALUES (?, ?, ?, ?, ?)';
      params.push(full_name, email, phone ?? null, passwordHash, gender ?? 'other');
    } else if (!hasUsername && !hasPhone && hasAccepted) {
      sql = 'INSERT INTO users (full_name, email, password, gender, accepted_terms) VALUES (?, ?, ?, ?, ?)';
      params.push(full_name, email, passwordHash, gender ?? 'other', Boolean(accept));
    } else {
      sql = 'INSERT INTO users (full_name, email, password, gender) VALUES (?, ?, ?, ?)';
      params.push(full_name, email, passwordHash, gender ?? 'other');
    }

    const [result] = await query<import('mysql2/promise').ResultSetHeader>(sql, params);

    // Write to Firestore via admin: initialize default, zeroed profile for new user
    try {
      const db = getAdminFirestore();
      await db.collection('users').doc(username).set(
        {
          username,
          fullName: full_name,
          email,
          phone: phone ?? null,
          gender: gender ?? 'other',
          acceptedTerms: Boolean(accept),
          // app defaults
          preferences: {},
          progress: {
            stepsToday: 0,
            weeklyKm: 0,
            caloriesMonth: 0
          },
          goals: {
            weeklyRunKm: 0,
            weeklyMeditationDays: 0,
            monthlyCalories: 0
          },
          // security note: store only password hash reference if needed for admin ops
          passwordHash: passwordHash,
          mysqlUserId: result.insertId,
          createdAt: admin.firestore.FieldValue.serverTimestamp()
        },
        { merge: true }
      );
    } catch (e) {
      // Do not fail registration if Firestore write fails
      // eslint-disable-next-line no-console
      console.warn('Firestore admin write failed:', e);
    }

    return res.status(201).json({ message: 'Đăng ký thành công', userId: result.insertId, username });
  } catch (err) {
    return res.status(500).json({ message: 'Lỗi máy chủ', error: String(err) });
  }
}

export async function socialLogin(req: Request, res: Response) {
  try {
    // Ensure Firebase Admin initialized
    try { getAdminFirestore() } catch { /* will throw later if unusable */ }
    // Extract uid/email from verified token
    const authHeader = req.headers.authorization || ''
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : undefined
    if (!token) return res.status(401).json({ message: 'Thiếu token xác thực' })
    const decoded = await admin.auth().verifyIdToken(token)
    const email = decoded.email || ''
    if (!email) return res.status(400).json({ message: 'Không lấy được email từ token' })
    // Try get displayName from token or Admin
    let full_name = (decoded as any).name || ''
    if (!full_name) {
      try { full_name = (await admin.auth().getUser(decoded.uid)).displayName || '' } catch {}
    }

    // If user already exists, return existing username
    const [existing] = await query<import('mysql2/promise').RowDataPacket[]>(
      'SELECT id, username, full_name, email, phone, gender FROM users WHERE email = ? LIMIT 1',
      [email]
    )
    if (existing.length > 0) {
      const u = existing[0]
      return res.json({
        userId: u.id,
        username: u.username,
        fullName: u.full_name,
        email: u.email,
        phone: u.phone,
        gender: u.gender || 'other'
      })
    }
    // Enforce registration: do not auto-create on social login
    return res.status(404).json({ message: 'Tài khoản chưa tồn tại. Vui lòng đăng ký trước.' })
  } catch (err) {
    return res.status(500).json({ message: 'Lỗi máy chủ', error: String(err) })
  }
}

export async function registerWithGoogle(req: Request, res: Response) {
  try {
    const authHeader = req.headers.authorization || ''
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : undefined
    if (!token) return res.status(401).json({ message: 'Thiếu token xác thực' })
    const decoded = await admin.auth().verifyIdToken(token)
    const email = decoded.email || ''
    if (!email) return res.status(400).json({ message: 'Không lấy được email từ token' })
    let full_name = (decoded as any).name || ''
    if (!full_name) {
      try { full_name = (await admin.auth().getUser(decoded.uid)).displayName || '' } catch {}
    }

    // If user already exists, just return existing
    const [existing] = await query<import('mysql2/promise').RowDataPacket[]>(
      'SELECT id, username FROM users WHERE email = ? LIMIT 1',
      [email]
    )
    if (existing.length > 0) {
      const u = existing[0]
      return res.json({ userId: u.id, username: u.username, email, fullName: full_name })
    }

    function slugify(input: string): string {
      return String(input || '')
        .normalize('NFD')
        .replace(/\p{Diacritic}/gu, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .replace(/_{2,}/g, '_')
        .slice(0, 30) || 'user'
    }
    async function ensureUniqueUsername(base: string): Promise<string> {
      let candidate = base || 'user'
      let suffix = 0
      // eslint-disable-next-line no-constant-condition
      while (true) {
        const toCheck = suffix === 0 ? candidate : `${candidate}_${suffix}`
        const [rows] = await query<import('mysql2/promise').RowDataPacket[]>(
          'SELECT 1 FROM users WHERE username = ? LIMIT 1',
          [toCheck]
        )
        if (rows.length === 0) return toCheck
        suffix += 1
      }
    }
    const baseUsername = slugify(full_name || email.split('@')[0])
    const username = await ensureUniqueUsername(baseUsername)
    const passwordHash = await bcrypt.hash('social_login', 10)

    const [cols] = await query<import('mysql2/promise').RowDataPacket[]>(
      "SHOW COLUMNS FROM users WHERE Field IN ('phone','accepted_terms','username')"
    )
    const hasPhone = cols.some((c) => c.Field === 'phone')
    const hasAccepted = cols.some((c) => c.Field === 'accepted_terms')
    const hasUsername = cols.some((c) => c.Field === 'username')

    let sql = ''
    const params: any[] = []
    if (hasUsername && hasPhone && hasAccepted) {
      sql = 'INSERT INTO users (username, full_name, email, phone, password, gender, accepted_terms) VALUES (?, ?, ?, ?, ?, ?, ?)'
      params.push(username, full_name || username, email, null, passwordHash, 'other', true)
    } else if (hasUsername && hasPhone && !hasAccepted) {
      sql = 'INSERT INTO users (username, full_name, email, phone, password, gender) VALUES (?, ?, ?, ?, ?, ?)'
      params.push(username, full_name || username, email, null, passwordHash, 'other')
    } else if (hasUsername && !hasPhone && hasAccepted) {
      sql = 'INSERT INTO users (username, full_name, email, password, gender, accepted_terms) VALUES (?, ?, ?, ?, ?, ?)'
      params.push(username, full_name || username, email, passwordHash, 'other', true)
    } else if (hasUsername && !hasPhone && !hasAccepted) {
      sql = 'INSERT INTO users (username, full_name, email, password, gender) VALUES (?, ?, ?, ?, ?)'
      params.push(username, full_name || username, email, passwordHash, 'other')
    } else {
      sql = 'INSERT INTO users (full_name, email, password, gender) VALUES (?, ?, ?, ?)'
      params.push(full_name || username, email, passwordHash, 'other')
    }

    const [result] = await query<import('mysql2/promise').ResultSetHeader>(sql, params)

    try {
      const db = getAdminFirestore()
      await db.collection('users').doc(username).set({
        username,
        fullName: full_name || username,
        email,
        phone: null,
        gender: 'other',
        acceptedTerms: true,
        preferences: {},
        progress: { stepsToday: 0, weeklyKm: 0, caloriesMonth: 0 },
        goals: { weeklyRunKm: 0, weeklyMeditationDays: 0, monthlyCalories: 0 },
        mysqlUserId: result.insertId,
        createdAt: admin.firestore.FieldValue.serverTimestamp()
      }, { merge: true })
    } catch (e) {
      // eslint-disable-next-line no-console
      console.warn('Firestore admin write (register-google) failed:', e)
    }

    return res.status(201).json({ userId: result.insertId, username, fullName: full_name || username, email })
  } catch (err) {
    return res.status(500).json({ message: 'Lỗi máy chủ', error: String(err) })
  }
}

// Generic social registration using Firebase ID token (works for Google, Facebook, etc.)
export async function registerWithSocial(req: Request, res: Response) {
  try {
    const authHeader = req.headers.authorization || ''
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : undefined
    if (!token) return res.status(401).json({ message: 'Thiếu token xác thực' })
    const decoded = await admin.auth().verifyIdToken(token)
    const email = decoded.email || ''
    if (!email) return res.status(400).json({ message: 'Không lấy được email từ token' })
    let full_name = (decoded as any).name || ''
    if (!full_name) {
      try { full_name = (await admin.auth().getUser(decoded.uid)).displayName || '' } catch {}
    }

    const [existing] = await query<import('mysql2/promise').RowDataPacket[]>(
      'SELECT id, username FROM users WHERE email = ? LIMIT 1',
      [email]
    )
    if (existing.length > 0) {
      const u = existing[0]
      return res.json({ userId: u.id, username: u.username, email, fullName: full_name })
    }

    function slugify(input: string): string {
      return String(input || '')
        .normalize('NFD')
        .replace(/\p{Diacritic}/gu, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .replace(/_{2,}/g, '_')
        .slice(0, 30) || 'user'
    }
    async function ensureUniqueUsername(base: string): Promise<string> {
      let candidate = base || 'user'
      let suffix = 0
      // eslint-disable-next-line no-constant-condition
      while (true) {
        const toCheck = suffix === 0 ? candidate : `${candidate}_${suffix}`
        const [rows] = await query<import('mysql2/promise').RowDataPacket[]>(
          'SELECT 1 FROM users WHERE username = ? LIMIT 1',
          [toCheck]
        )
        if (rows.length === 0) return toCheck
        suffix += 1
      }
    }
    const baseUsername = slugify(full_name || email.split('@')[0])
    const username = await ensureUniqueUsername(baseUsername)
    const passwordHash = await bcrypt.hash('social_login', 10)

    const [cols] = await query<import('mysql2/promise').RowDataPacket[]>(
      "SHOW COLUMNS FROM users WHERE Field IN ('phone','accepted_terms','username')"
    )
    const hasPhone = cols.some((c) => c.Field === 'phone')
    const hasAccepted = cols.some((c) => c.Field === 'accepted_terms')
    const hasUsername = cols.some((c) => c.Field === 'username')

    let sql = ''
    const params: any[] = []
    if (hasUsername && hasPhone && hasAccepted) {
      sql = 'INSERT INTO users (username, full_name, email, phone, password, gender, accepted_terms) VALUES (?, ?, ?, ?, ?, ?, ?)'
      params.push(username, full_name || username, email, null, passwordHash, 'other', true)
    } else if (hasUsername && hasPhone && !hasAccepted) {
      sql = 'INSERT INTO users (username, full_name, email, phone, password, gender) VALUES (?, ?, ?, ?, ?, ?)'
      params.push(username, full_name || username, email, null, passwordHash, 'other')
    } else if (hasUsername && !hasPhone && hasAccepted) {
      sql = 'INSERT INTO users (username, full_name, email, password, gender, accepted_terms) VALUES (?, ?, ?, ?, ?, ?)'
      params.push(username, full_name || username, email, passwordHash, 'other', true)
    } else if (hasUsername && !hasPhone && !hasAccepted) {
      sql = 'INSERT INTO users (username, full_name, email, password, gender) VALUES (?, ?, ?, ?, ?)'
      params.push(username, full_name || username, email, passwordHash, 'other')
    } else {
      sql = 'INSERT INTO users (full_name, email, password, gender) VALUES (?, ?, ?, ?)'
      params.push(full_name || username, email, passwordHash, 'other')
    }

    const [result] = await query<import('mysql2/promise').ResultSetHeader>(sql, params)

    try {
      const db = getAdminFirestore()
      await db.collection('users').doc(username).set({
        username,
        fullName: full_name || username,
        email,
        phone: null,
        gender: 'other',
        acceptedTerms: true,
        preferences: {},
        progress: { stepsToday: 0, weeklyKm: 0, caloriesMonth: 0 },
        goals: { weeklyRunKm: 0, weeklyMeditationDays: 0, monthlyCalories: 0 },
        mysqlUserId: result.insertId,
        createdAt: admin.firestore.FieldValue.serverTimestamp()
      }, { merge: true })
    } catch (e) {
      // eslint-disable-next-line no-console
      console.warn('Firestore admin write (register-social) failed:', e)
    }

    return res.status(201).json({ userId: result.insertId, username, fullName: full_name || username, email })
  } catch (err) {
    return res.status(500).json({ message: 'Lỗi máy chủ', error: String(err) })
  }
}
// Admin login without Firebase client Recaptcha: verify MySQL hash and issue Firebase custom token
export async function adminPasswordLogin(req: Request, res: Response) {
  try {
    const { email, password } = req.body || {}
    if (!email || !password) return res.status(400).json({ message: 'Thiếu email hoặc mật khẩu' })
    const [rows] = await query<import('mysql2/promise').RowDataPacket[]>(
      'SELECT id, username, password FROM users WHERE email = ? LIMIT 1',
      [email]
    )
    if (rows.length === 0) return res.status(401).json({ message: 'Email hoặc mật khẩu không đúng' })
    const user = rows[0]
    const ok = await bcrypt.compare(String(password), String(user.password || ''))
    if (!ok) return res.status(401).json({ message: 'Email hoặc mật khẩu không đúng' })
    const uid = `admin:${user.id}`
    const app = getAdminApp()
    const auth = app.auth()
    const customToken = await auth.createCustomToken(uid, { role: 'admin', email })
    return res.json({ token: customToken })
  } catch (err) {
    return res.status(500).json({ message: 'Lỗi máy chủ', error: String(err) })
  }
}


