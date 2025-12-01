import type { Request, Response } from 'express';
import admin from 'firebase-admin';
import bcrypt from 'bcryptjs';
import { query } from '../config/db';
import { getAdminFirestore, createUserDocumentId, ensureUniqueUserId } from '../utils';
import { getAdminApp } from '../utils';
import { UserInitService } from '../services/userInit.service';

export async function register(req: Request, res: Response) {
  const { full_name, email, password, gender, phone, accept, username: usernameRaw } = req.body ?? {};

  // Validation
  const errors: Record<string, string> = {};
  if (!full_name) errors.full_name = 'Vui lòng nhập họ tên';
  if (!email) errors.email = 'Vui lòng nhập email';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email))) errors.email = 'Email không hợp lệ';
  if (!password) errors.password = 'Vui lòng nhập mật khẩu';
  else if (String(password).length < 6) errors.password = 'Mật khẩu tối thiểu 6 ký tự';
  if (accept === false) errors.accept = 'Bạn cần đồng ý Điều khoản & Chính sách';
  
  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ message: 'Dữ liệu không hợp lệ', errors });
  }

  try {
    const passwordHash = await bcrypt.hash(String(password), 10);

    // Generate username from full_name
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

    const baseUsername = slugify(String(usernameRaw || full_name || ''));
    const username = await ensureUniqueUsername(baseUsername);

    // Insert into MySQL using tzone.sql schema
    const [result] = await query<import('mysql2/promise').ResultSetHeader>(
      'INSERT INTO users (username, full_name, email, phone, password, gender, accepted_terms) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [username, full_name, email, phone ?? null, passwordHash, gender ?? 'other', Boolean(accept)]
    );

    // Khởi tạo dữ liệu mặc định cho user mới
    try {
      await UserInitService.initializeNewUser({
        userId: result.insertId,
        username,
        fullName: full_name,
        email,
        phone: phone ?? null,
        gender: gender ?? 'other'
      });
      
      // Tạo thông báo chào mừng
      await UserInitService.createWelcomeNotification({
        userId: result.insertId,
        username,
        fullName: full_name,
        email,
        phone: phone ?? null,
        gender: gender ?? 'other'
      });
    } catch (initError) {
      console.warn('User initialization failed:', initError);
      // Không fail toàn bộ quá trình đăng ký nếu khởi tạo thất bại
    }

    return res.status(201).json({ 
      message: 'Đăng ký thành công', 
      userId: result.insertId, 
      username 
    });
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ message: 'Lỗi máy chủ', error: String(err) });
  }
}

export async function markUserAsEstablished(req: Request, res: Response) {
  try {
    const { username } = req.body;
    
    if (!username) {
      return res.status(400).json({ message: 'Username is required' });
    }
    
    await UserInitService.markUserAsEstablished(username);
    
    return res.json({ 
      message: 'User marked as established successfully',
      username 
    });
  } catch (error) {
    console.error('Mark user as established error:', error);
    return res.status(500).json({ message: 'Lỗi máy chủ', error: String(error) });
  }
}

export async function checkUserState(req: Request, res: Response) {
  try {
    const { username } = req.params;
    
    if (!username) {
      return res.status(400).json({ message: 'Username is required' });
    }
    
    const userState = await UserInitService.checkUserState(username);
    
    return res.json({ 
      message: 'User state retrieved successfully',
      username,
      ...userState
    });
  } catch (error) {
    console.error('Check user state error:', error);
    return res.status(500).json({ message: 'Lỗi máy chủ', error: String(error) });
  }
}

export async function updateUserActivity(req: Request, res: Response) {
  try {
    const { username, activityType } = req.body;
    
    if (!username || !activityType) {
      return res.status(400).json({ message: 'Username and activityType are required' });
    }
    
    await UserInitService.updateUserActivity(username, activityType);
    
    return res.json({ 
      message: 'User activity updated successfully',
      username,
      activityType
    });
  } catch (error) {
    console.error('Update user activity error:', error);
    return res.status(500).json({ message: 'Lỗi máy chủ', error: String(error) });
  }
}

export async function socialLogin(req: Request, res: Response) {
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

    // Check if user exists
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
    
    return res.status(404).json({ message: 'Tài khoản chưa tồn tại. Vui lòng đăng ký trước.' })
  } catch (err) {
    console.error('Social login error:', err);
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

    // Check if user already exists in MySQL
    const [existing] = await query<import('mysql2/promise').RowDataPacket[]>(
      'SELECT id, username FROM users WHERE email = ? LIMIT 1',
      [email]
    )
    if (existing.length > 0) {
      const u = existing[0]
      return res.json({ userId: u.id, username: u.username, email, fullName: full_name })
    }

    // Also check in Firestore to avoid duplicates
    try {
      const db = getAdminFirestore()
      const emailLower = email.toLowerCase().trim()
      
      // Try query Firestore users collection by email (requires index)
      try {
        const usersSnapshot = await db.collection('users')
          .where('email', '==', emailLower)
          .limit(1)
          .get()
        
        if (!usersSnapshot.empty) {
          const firestoreUser = usersSnapshot.docs[0].data()
          const firestoreUsername = firestoreUser.username || usersSnapshot.docs[0].id
          console.log(`⚠️ User with email ${email} already exists in Firestore: ${firestoreUsername}`)
          
          // Try to find in MySQL by username from Firestore
          const [existingByUsername] = await query<import('mysql2/promise').RowDataPacket[]>(
            'SELECT id, username FROM users WHERE username = ? LIMIT 1',
            [firestoreUsername]
          )
          
          if (existingByUsername.length > 0) {
            const u = existingByUsername[0]
            return res.json({ userId: u.id, username: u.username, email, fullName: full_name })
          }
          
          // User exists in Firestore but not in MySQL - return existing Firestore user info
          return res.json({ 
            userId: null, 
            username: firestoreUsername, 
            email, 
            fullName: firestoreUser.fullName || full_name,
            message: 'User exists in Firestore but not in MySQL'
          })
        }
      } catch (queryErr: any) {
        // If query fails (e.g., missing index), try alternative: check Firebase Authentication
        if (queryErr?.code === 9 || queryErr?.message?.includes('index')) {
          console.warn('⚠️ Firestore query requires index, trying Firebase Auth check instead')
          try {
            // Check if user exists in Firebase Authentication by email
            const auth = admin.auth()
            const userRecord = await auth.getUserByEmail(emailLower)
            if (userRecord) {
              console.log(`⚠️ User with email ${email} already exists in Firebase Auth: ${userRecord.uid}`)
              // User exists in Firebase Auth - don't create duplicate
              return res.status(409).json({ 
                message: 'Email đã được sử dụng trong Firebase Authentication',
                email,
                uid: userRecord.uid
              })
            }
          } catch (authErr: any) {
            if (authErr?.code === 'auth/user-not-found') {
              // User doesn't exist in Firebase Auth, continue with registration
              console.log('✅ Email not found in Firebase Auth, proceeding with registration')
            } else {
              throw authErr
            }
          }
        } else {
          throw queryErr
        }
      }
    } catch (firestoreErr) {
      console.warn('⚠️ Error checking Firestore/Firebase Auth for duplicate email:', firestoreErr)
      // Continue with registration if check fails (better to allow registration than block legitimate users)
    }

    // Generate username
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

    // Insert into MySQL
    const [result] = await query<import('mysql2/promise').ResultSetHeader>(
      'INSERT INTO users (username, full_name, email, phone, password, gender, accepted_terms) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [username, full_name || username, email, null, passwordHash, 'other', true]
    )

    // Write to Firestore
    try {
      const db = getAdminFirestore()
      // Generate user ID from username with "user_" prefix
      const baseUserId = createUserDocumentId(username || email.split('@')[0])
      const firestoreUserId = await ensureUniqueUserId(db, 'users', baseUserId)
      
      await db.collection('users').doc(firestoreUserId).set({
        username,
        fullName: full_name || username,
        email,
        phone: null,
        gender: 'other',
        acceptedTerms: true,
        role: 'user',
        preferences: {},
        progress: { stepsToday: 0, weeklyKm: 0, caloriesMonth: 0 },
        goals: { weeklyRunKm: 0, weeklyMeditationDays: 0, monthlyCalories: 0 },
        mysqlUserId: result.insertId,
        createdAt: admin.firestore.FieldValue.serverTimestamp()
      }, { merge: true })
    } catch (e) {
      console.warn('Firestore write (register-google) failed:', e)
    }

    return res.status(201).json({ userId: result.insertId, username, fullName: full_name || username, email })
  } catch (err) {
    console.error('Register with Google error:', err);
    return res.status(500).json({ message: 'Lỗi máy chủ', error: String(err) })
  }
}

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

    // Check if user already exists in MySQL
    const [existing] = await query<import('mysql2/promise').RowDataPacket[]>(
      'SELECT id, username FROM users WHERE email = ? LIMIT 1',
      [email]
    )
    if (existing.length > 0) {
      const u = existing[0]
      return res.json({ userId: u.id, username: u.username, email, fullName: full_name })
    }

    // Also check in Firestore to avoid duplicates
    try {
      const db = getAdminFirestore()
      const emailLower = email.toLowerCase().trim()
      
      // Try query Firestore users collection by email (requires index)
      try {
        const usersSnapshot = await db.collection('users')
          .where('email', '==', emailLower)
          .limit(1)
          .get()
        
        if (!usersSnapshot.empty) {
          const firestoreUser = usersSnapshot.docs[0].data()
          const firestoreUsername = firestoreUser.username || usersSnapshot.docs[0].id
          console.log(`⚠️ User with email ${email} already exists in Firestore: ${firestoreUsername}`)
          
          // Try to find in MySQL by username from Firestore
          const [existingByUsername] = await query<import('mysql2/promise').RowDataPacket[]>(
            'SELECT id, username FROM users WHERE username = ? LIMIT 1',
            [firestoreUsername]
          )
          
          if (existingByUsername.length > 0) {
            const u = existingByUsername[0]
            return res.json({ userId: u.id, username: u.username, email, fullName: full_name })
          }
          
          // User exists in Firestore but not in MySQL - return existing Firestore user info
          return res.json({ 
            userId: null, 
            username: firestoreUsername, 
            email, 
            fullName: firestoreUser.fullName || full_name,
            message: 'User exists in Firestore but not in MySQL'
          })
        }
      } catch (queryErr: any) {
        // If query fails (e.g., missing index), try alternative: check Firebase Authentication
        if (queryErr?.code === 9 || queryErr?.message?.includes('index')) {
          console.warn('⚠️ Firestore query requires index, trying Firebase Auth check instead')
          try {
            // Check if user exists in Firebase Authentication by email
            const auth = admin.auth()
            const userRecord = await auth.getUserByEmail(emailLower)
            if (userRecord) {
              console.log(`⚠️ User with email ${email} already exists in Firebase Auth: ${userRecord.uid}`)
              // User exists in Firebase Auth - don't create duplicate
              return res.status(409).json({ 
                message: 'Email đã được sử dụng trong Firebase Authentication',
                email,
                uid: userRecord.uid
              })
            }
          } catch (authErr: any) {
            if (authErr?.code === 'auth/user-not-found') {
              // User doesn't exist in Firebase Auth, continue with registration
              console.log('✅ Email not found in Firebase Auth, proceeding with registration')
            } else {
              throw authErr
            }
          }
        } else {
          throw queryErr
        }
      }
    } catch (firestoreErr) {
      console.warn('⚠️ Error checking Firestore/Firebase Auth for duplicate email:', firestoreErr)
      // Continue with registration if check fails (better to allow registration than block legitimate users)
    }

    // Generate username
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

    // Insert into MySQL
    const [result] = await query<import('mysql2/promise').ResultSetHeader>(
      'INSERT INTO users (username, full_name, email, phone, password, gender, accepted_terms) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [username, full_name || username, email, null, passwordHash, 'other', true]
    )

    // Write to Firestore
    try {
      const db = getAdminFirestore()
      // Generate user ID from username with "user_" prefix
      const baseUserId = createUserDocumentId(username || email.split('@')[0])
      const firestoreUserId = await ensureUniqueUserId(db, 'users', baseUserId)
      
      await db.collection('users').doc(firestoreUserId).set({
        username,
        fullName: full_name || username,
        email,
        phone: null,
        gender: 'other',
        acceptedTerms: true,
        role: 'user',
        preferences: {},
        progress: { stepsToday: 0, weeklyKm: 0, caloriesMonth: 0 },
        goals: { weeklyRunKm: 0, weeklyMeditationDays: 0, monthlyCalories: 0 },
        mysqlUserId: result.insertId,
        createdAt: admin.firestore.FieldValue.serverTimestamp()
      }, { merge: true })
    } catch (e) {
      console.warn('Firestore write (register-social) failed:', e)
    }

    return res.status(201).json({ userId: result.insertId, username, fullName: full_name || username, email })
  } catch (err) {
    console.error('Register with Social error:', err);
    return res.status(500).json({ message: 'Lỗi máy chủ', error: String(err) })
  }
}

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
    const { getAuth } = await import('firebase-admin/auth')
    const auth = getAuth(app)
    const customToken = await auth.createCustomToken(uid, { role: 'admin', email })
    return res.json({ token: customToken })
  } catch (err) {
    console.error('Admin login error:', err);
    return res.status(500).json({ message: 'Lỗi máy chủ', error: String(err) })
  }
}