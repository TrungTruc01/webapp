import { Request, Response } from 'express';
import { query } from '../config/db';
import { getAdminFirestore, getAdminApp, createUserDocumentId, ensureUniqueUserId } from '../utils';
import { dualWrite } from '../services/dualStore';

// Thống kê tổng quan
export const getOverviewStats = async (req: Request, res: Response) => {
  try {
    // Tổng người dùng
    const [totalUsersRows] = await query<import('mysql2/promise').RowDataPacket[]>(
      'SELECT COUNT(*) as total FROM users'
    );
    const totalUsers = totalUsersRows[0].total;

    // Người dùng đang hoạt động (có hoạt động trong 7 ngày qua)
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const weekAgoStr = weekAgo.toISOString().split('T')[0];
    
    const [activeUsersRows] = await query<import('mysql2/promise').RowDataPacket[]>(
      `SELECT COUNT(DISTINCT user_id) as active FROM user_reports 
       WHERE report_date >= ?`,
      [weekAgoStr]
    );
    const activeUsers = activeUsersRows[0].active;

    // Người dùng mới hôm nay
    const today = new Date().toISOString().split('T')[0];
    const [newUsersRows] = await query<import('mysql2/promise').RowDataPacket[]>(
      `SELECT COUNT(*) as new_today FROM users 
       WHERE DATE(created_at) = ?`,
      [today]
    );
    const newUsersToday = newUsersRows[0].new_today;

    // Tính xu hướng so với tuần trước
    const twoWeeksAgo = new Date();
    twoWeeksAgo.setDate(twoWeeksAgo.getDate() - 14);
    const twoWeeksAgoStr = twoWeeksAgo.toISOString().split('T')[0];
    
    // Tổng người dùng tuần trước
    const [totalUsersLastWeekRows] = await query<import('mysql2/promise').RowDataPacket[]>(
      `SELECT COUNT(*) as total FROM users 
       WHERE DATE(created_at) <= ?`,
      [weekAgoStr]
    );
    const totalUsersLastWeek = totalUsersLastWeekRows[0].total;

    // Người dùng hoạt động tuần trước
    const [activeUsersLastWeekRows] = await query<import('mysql2/promise').RowDataPacket[]>(
      `SELECT COUNT(DISTINCT user_id) as active FROM user_reports 
       WHERE report_date >= ? AND report_date < ?`,
      [twoWeeksAgoStr, weekAgoStr]
    );
    const activeUsersLastWeek = activeUsersLastWeekRows[0].active;

    // Người dùng mới tuần trước
    const [newUsersLastWeekRows] = await query<import('mysql2/promise').RowDataPacket[]>(
      `SELECT COUNT(*) as new_last_week FROM users 
       WHERE DATE(created_at) >= ? AND DATE(created_at) < ?`,
      [twoWeeksAgoStr, weekAgoStr]
    );
    const newUsersLastWeek = newUsersLastWeekRows[0].new_last_week;

    // Yêu cầu hỗ trợ chưa xử lý
    const [supportRequestsRows] = await query<import('mysql2/promise').RowDataPacket[]>(
      `SELECT COUNT(*) as pending FROM support_requests 
       WHERE status IN ('new', 'in_progress')`
    );
    const supportRequests = supportRequestsRows[0].pending;

    // Tính phần trăm thay đổi
    const totalUsersTrend = totalUsersLastWeek > 0 ? 
      Math.round(((totalUsers - totalUsersLastWeek) / totalUsersLastWeek) * 100) : 0;
    
    const activeUsersTrend = activeUsersLastWeek > 0 ? 
      Math.round(((activeUsers - activeUsersLastWeek) / activeUsersLastWeek) * 100) : 0;
    
    const newUsersTrend = newUsersLastWeek > 0 ? 
      Math.round(((newUsersToday - newUsersLastWeek) / newUsersLastWeek) * 100) : 0;

    res.json({
      totalUsers,
      activeUsers,
      activeUsersPercentage: totalUsers > 0 ? Math.round((activeUsers / totalUsers) * 100) : 0,
      newUsersToday,
      supportRequests,
      trends: {
        totalUsersTrend,
        activeUsersTrend,
        newUsersTrend,
        supportRequestsTrend: -8.1 // Mock data
      }
    });

  } catch (error) {
    console.error('Error fetching overview stats:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Thống kê nội dung
export const getContentStats = async (req: Request, res: Response) => {
  try {
    // Tạm thời return default values vì các bảng chưa tồn tại
    // Có thể tạo các bảng này sau
    const exercises = 0;
    const challenges = 0;
    const achievements = 0;

    res.json({
      exercises,
      challenges,
      achievements
    });

  } catch (error) {
    console.error('Error fetching content stats:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// ===== Achievements CRUD (MySQL primary with Firestore sync) =====

export const createAchievement = async (req: Request, res: Response) => {
  try {
    const {
      title,
      description,
      tier = 'bronze',
      category = 'running',
      rewardPoints = 0,
      requirements = [],
      icon = '🏆',
      isActive = true,
      unlockedCount = 0,
      progressKey,
    } = req.body || {};

    if (!title || !description) {
      return res.status(400).json({ error: 'title và description là bắt buộc' });
    }

    const safeRequirements = Array.isArray(requirements)
      ? requirements.map((r: any) => String(r))
      : [];

    async function doInsert() {
      const [result] = await query<import('mysql2/promise').ResultSetHeader>(
        `INSERT INTO achievements (
          title,
          description,
          tier,
          category,
          reward_points,
          requirements,
          icon,
          unlocked_count,
          is_active,
          created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
        [
          String(title),
          String(description),
          String(tier),
          String(category),
          Number(rewardPoints ?? 0),
          JSON.stringify(safeRequirements),
          String(icon),
          Number(unlockedCount ?? 0),
          isActive ? 1 : 0,
        ]
      );
      return result.insertId;
    }

    let insertedId: number;
    try {
      insertedId = await doInsert();
    } catch (e: any) {
      if (e?.code === 'ER_NO_SUCH_TABLE') {
        await query(
          `CREATE TABLE IF NOT EXISTS achievements (
            id INT AUTO_INCREMENT PRIMARY KEY,
            title VARCHAR(255) NOT NULL,
            description TEXT NOT NULL,
            tier VARCHAR(50) NOT NULL DEFAULT 'bronze',
            category VARCHAR(100) NOT NULL DEFAULT 'running',
            reward_points INT NOT NULL DEFAULT 0,
            requirements JSON,
            icon VARCHAR(50) DEFAULT '🏆',
            unlocked_count INT NOT NULL DEFAULT 0,
            is_active TINYINT(1) NOT NULL DEFAULT 1,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
          ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`
        );
        insertedId = await doInsert();
      } else {
        console.error('createAchievement insert error:', e);
        throw e;
      }
    }

    const db = getAdminFirestore();
    await dualWrite({
      id: `achievement:${insertedId}`,
      firestore: {
        op: async () => {
          await db
            .collection('achievements')
            .doc(String(insertedId))
            .set({
              title,
              description,
              tier,
              category,
              rewardPoints: Number(rewardPoints ?? 0),
              requirements: safeRequirements,
              icon,
              unlockedCount: Number(unlockedCount ?? 0),
              isActive: !!isActive,
              progressKey: progressKey || null,
              createdAt: new Date(),
              updatedAt: new Date(),
            });
        },
        description: 'Create achievement in Firestore',
        serialize: {
          type: 'firestore.set',
          collection: 'achievements',
          docId: String(insertedId),
          data: {
            title,
            description,
            tier,
            category,
            rewardPoints,
            requirements: safeRequirements,
            icon,
            unlockedCount,
            isActive,
            progressKey: progressKey || null,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
          merge: true,
        },
      },
      mysql: {
        op: async () => {},
        description: 'Achievement already inserted in MySQL',
        serialize: {
          type: 'mysql.query',
          sql: '/* inserted */',
          params: [],
        },
      },
    });

    res.json({
      ok: true,
      achievement: {
        id: String(insertedId),
        title,
        description,
        tier,
        category,
        rewardPoints,
        requirements: safeRequirements,
        icon,
        unlockedCount,
        isActive,
        progressKey: progressKey || null,
      },
    });
  } catch (error) {
    console.error('Error creating achievement:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const updateAchievement = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const updateData = req.body || {};

    if (!id) {
      return res.status(400).json({ error: 'Thiếu id thành tích' });
    }

    const fields: string[] = [];
    const values: any[] = [];
    const allowed = [
      'title',
      'description',
      'tier',
      'category',
      'rewardPoints',
      'requirements',
      'icon',
      'unlockedCount',
      'isActive',
    ];

    for (const key of allowed) {
      if (key in updateData) {
        if (key === 'requirements') {
          const safeReq = Array.isArray(updateData[key])
            ? updateData[key].map((r: any) => String(r))
            : [];
          fields.push('requirements = ?');
          values.push(JSON.stringify(safeReq));
        } else if (key === 'rewardPoints') {
          fields.push('reward_points = ?');
          values.push(Number(updateData[key] ?? 0));
        } else if (key === 'unlockedCount') {
          fields.push('unlocked_count = ?');
          values.push(Number(updateData[key] ?? 0));
        } else if (key === 'isActive') {
          fields.push('is_active = ?');
          values.push(updateData[key] ? 1 : 0);
        } else {
          fields.push(`${key} = ?`);
          values.push(updateData[key]);
        }
      }
    }

    if (fields.length === 0 && !('progressKey' in updateData)) {
      return res.json({ ok: true, achievement: { id } });
    }

    values.push(id);

    await dualWrite({
      id: `achievement:${id}`,
      firestore: {
        op: async () => {
          const db = getAdminFirestore();
          const payload: any = {
            ...updateData,
            rewardPoints:
              updateData.rewardPoints !== undefined
                ? Number(updateData.rewardPoints ?? 0)
                : undefined,
            unlockedCount:
              updateData.unlockedCount !== undefined
                ? Number(updateData.unlockedCount ?? 0)
                : undefined,
            isActive:
              updateData.isActive !== undefined
                ? !!updateData.isActive
                : undefined,
            updatedAt: new Date(),
          };
          await db
            .collection('achievements')
            .doc(String(id))
            .set(payload, { merge: true });
        },
        description: 'Update achievement in Firestore',
        serialize: {
          type: 'firestore.set',
          collection: 'achievements',
          docId: String(id),
          data: {
            ...updateData,
            updatedAt: new Date().toISOString(),
          },
          merge: true,
        },
      },
      mysql: {
        op: async () => {
          if (fields.length === 0) return;
          await query(
            `UPDATE achievements SET ${fields.join(
              ', '
            )}, created_at = created_at WHERE id = ?`,
            values
          );
        },
        description: 'Update achievement in MySQL',
        serialize: {
          type: 'mysql.query',
          sql:
            fields.length === 0
              ? '/* no-op */'
              : `UPDATE achievements SET ${fields.join(
                  ', '
                )}, created_at = created_at WHERE id = ?`,
          params: values,
        },
      },
    });

    res.json({ ok: true, achievement: { id, ...updateData } });
  } catch (error) {
    console.error('Error updating achievement:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const deleteAchievement = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({ error: 'Thiếu id thành tích' });
    }

    await dualWrite({
      id: `achievement:${id}`,
      firestore: {
        op: async () => {
          const db = getAdminFirestore();
          await db.collection('achievements').doc(String(id)).delete();
        },
        description: 'Delete achievement in Firestore',
        serialize: {
          type: 'firestore.set',
          collection: 'achievements',
          docId: String(id),
          data: {},
          merge: true,
        },
      },
      mysql: {
        op: async () => {
          await query('DELETE FROM achievements WHERE id = ?', [id]);
        },
        description: 'Delete achievement in MySQL',
        serialize: {
          type: 'mysql.query',
          sql: 'DELETE FROM achievements WHERE id = ?',
          params: [id],
        },
      },
    });

    res.json({ ok: true, deletedId: id });
  } catch (error) {
    console.error('Error deleting achievement:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Xu hướng luyện tập (12 tháng gần nhất)
export const getTrainingTrends = async (req: Request, res: Response) => {
  try {
    const [trendsRows] = await query<import('mysql2/promise').RowDataPacket[]>(
      `SELECT 
        DATE_FORMAT(report_date, '%Y-%m') as month,
        SUM(total_duration) as total_minutes,
        COUNT(DISTINCT user_id) as active_users
       FROM user_reports 
       WHERE report_date >= DATE_SUB(CURDATE(), INTERVAL 12 MONTH)
       GROUP BY DATE_FORMAT(report_date, '%Y-%m')
       ORDER BY month ASC`
    );

    const trends = trendsRows.map(row => ({
      month: row.month,
      totalMinutes: row.total_minutes || 0,
      activeUsers: row.active_users || 0
    }));

    res.json(trends);

  } catch (error) {
    console.error('Error fetching training trends:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// ===== Challenges CRUD (MySQL primary with Firestore sync) =====

export const createChallenge = async (req: Request, res: Response) => {
  try {
    const {
      title,
      description,
      category = 'running',
      difficulty = 'easy',
      duration = 7,
      rewardPoints = 0,
      requirements = [],
      isActive = true,
      startDate,
      endDate,
      participants = 0,
      completionRate = 0,
      targetValue,
      targetUnit,
    } = req.body || {};

    if (!title || !description) {
      return res.status(400).json({ error: 'title và description là bắt buộc' });
    }

    const safeRequirements = Array.isArray(requirements)
      ? requirements.map((r: any) => String(r))
      : [];

    async function doInsert() {
      const [result] = await query<import('mysql2/promise').ResultSetHeader>(
        `INSERT INTO challenges (
          title,
          description,
          category,
          difficulty,
          duration,
          reward_points,
          requirements,
          is_active,
          start_date,
          end_date,
          participants,
          completion_rate
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          String(title),
          String(description),
          String(category),
          String(difficulty),
          Number(duration ?? 7),
          Number(rewardPoints ?? 0),
          JSON.stringify(safeRequirements),
          isActive ? 1 : 0,
          startDate ? new Date(startDate) : new Date(),
          endDate ? new Date(endDate) : new Date(),
          Number(participants ?? 0),
          Number(completionRate ?? 0),
        ]
      );
      return result.insertId;
    }

    let insertedId: number;
    try {
      insertedId = await doInsert();
    } catch (e: any) {
      if (e?.code === 'ER_NO_SUCH_TABLE') {
        await query(
          `CREATE TABLE IF NOT EXISTS challenges (
            id INT AUTO_INCREMENT PRIMARY KEY,
            title VARCHAR(255) NOT NULL,
            description TEXT NOT NULL,
            category VARCHAR(100) NOT NULL DEFAULT 'running',
            difficulty VARCHAR(50) NOT NULL DEFAULT 'easy',
            duration INT NOT NULL DEFAULT 7,
            reward_points INT NOT NULL DEFAULT 0,
            requirements JSON,
            is_active TINYINT(1) NOT NULL DEFAULT 1,
            start_date DATE,
            end_date DATE,
            participants INT NOT NULL DEFAULT 0,
            completion_rate INT NOT NULL DEFAULT 0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
          ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`
        );
        insertedId = await doInsert();
      } else {
        console.error('createChallenge insert error:', e);
        throw e;
      }
    }

    const db = getAdminFirestore();
    await dualWrite({
      id: `challenge:${insertedId}`,
      firestore: {
        op: async () => {
          await db
            .collection('challenges')
            .doc(String(insertedId))
            .set({
              title,
              description,
              category,
              difficulty,
              duration: Number(duration ?? 7),
              rewardPoints: Number(rewardPoints ?? 0),
              requirements: safeRequirements,
              isActive: !!isActive,
              startDate: startDate ? new Date(startDate) : new Date(),
              endDate: endDate ? new Date(endDate) : new Date(),
              participants: Number(participants ?? 0),
              completionRate: Number(completionRate ?? 0),
              targetValue:
                targetValue !== undefined ? Number(targetValue) : undefined,
              targetUnit: targetUnit || undefined,
              createdAt: new Date(),
              updatedAt: new Date(),
            });
        },
        description: 'Create challenge in Firestore',
        serialize: {
          type: 'firestore.set',
          collection: 'challenges',
          docId: String(insertedId),
          data: {
            title,
            description,
            category,
            difficulty,
            duration,
            rewardPoints,
            requirements: safeRequirements,
            isActive,
            startDate: (startDate
              ? new Date(startDate)
              : new Date()
            ).toISOString(),
            endDate: (endDate ? new Date(endDate) : new Date()).toISOString(),
            participants,
            completionRate,
            targetValue,
            targetUnit,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
          merge: true,
        },
      },
      mysql: {
        op: async () => {},
        description: 'Challenge already inserted in MySQL',
        serialize: {
          type: 'mysql.query',
          sql: '/* inserted */',
          params: [],
        },
      },
    });

    res.json({
      ok: true,
      challenge: {
        id: String(insertedId),
        title,
        description,
        category,
        difficulty,
        duration,
        rewardPoints,
        requirements: safeRequirements,
        isActive,
        startDate,
        endDate,
        participants,
        completionRate,
        targetValue,
        targetUnit,
      },
    });
  } catch (error) {
    console.error('Error creating challenge:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const updateChallenge = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const updateData = req.body || {};

    if (!id) {
      return res.status(400).json({ error: 'Thiếu id thử thách' });
    }

    const fields: string[] = [];
    const values: any[] = [];
    const allowed = [
      'title',
      'description',
      'category',
      'difficulty',
      'duration',
      'rewardPoints',
      'requirements',
      'isActive',
      'startDate',
      'endDate',
      'participants',
      'completionRate',
    ];

    for (const key of allowed) {
      if (key in updateData) {
        if (key === 'requirements') {
          const safeReq = Array.isArray(updateData[key])
            ? updateData[key].map((r: any) => String(r))
            : [];
          fields.push('requirements = ?');
          values.push(JSON.stringify(safeReq));
        } else if (key === 'rewardPoints') {
          fields.push('reward_points = ?');
          values.push(Number(updateData[key] ?? 0));
        } else if (key === 'duration') {
          fields.push('duration = ?');
          values.push(Number(updateData[key] ?? 0));
        } else if (key === 'participants') {
          fields.push('participants = ?');
          values.push(Number(updateData[key] ?? 0));
        } else if (key === 'completionRate') {
          fields.push('completion_rate = ?');
          values.push(Number(updateData[key] ?? 0));
        } else if (key === 'isActive') {
          fields.push('is_active = ?');
          values.push(updateData[key] ? 1 : 0);
        } else if (key === 'startDate') {
          fields.push('start_date = ?');
          values.push(new Date(updateData[key]));
        } else if (key === 'endDate') {
          fields.push('end_date = ?');
          values.push(new Date(updateData[key]));
        } else {
          fields.push(`${key} = ?`);
          values.push(updateData[key]);
        }
      }
    }

    if (fields.length === 0) {
      return res.json({ ok: true, challenge: { id } });
    }

    values.push(id);

    await dualWrite({
      id: `challenge:${id}`,
      firestore: {
        op: async () => {
          const db = getAdminFirestore();
          const payload: any = {
            ...updateData,
            duration:
              updateData.duration !== undefined
                ? Number(updateData.duration ?? 0)
                : undefined,
            rewardPoints:
              updateData.rewardPoints !== undefined
                ? Number(updateData.rewardPoints ?? 0)
                : undefined,
            participants:
              updateData.participants !== undefined
                ? Number(updateData.participants ?? 0)
                : undefined,
            completionRate:
              updateData.completionRate !== undefined
                ? Number(updateData.completionRate ?? 0)
                : undefined,
            isActive:
              updateData.isActive !== undefined
                ? !!updateData.isActive
                : undefined,
            updatedAt: new Date(),
          };
          await db
            .collection('challenges')
            .doc(String(id))
            .set(payload, { merge: true });
        },
        description: 'Update challenge in Firestore',
        serialize: {
          type: 'firestore.set',
          collection: 'challenges',
          docId: String(id),
          data: {
            ...updateData,
            updatedAt: new Date().toISOString(),
          },
          merge: true,
        },
      },
      mysql: {
        op: async () => {
          await query(
            `UPDATE challenges SET ${fields.join(
              ', '
            )}, created_at = created_at WHERE id = ?`,
            values
          );
        },
        description: 'Update challenge in MySQL',
        serialize: {
          type: 'mysql.query',
          sql: `UPDATE challenges SET ${fields.join(
            ', '
          )}, created_at = created_at WHERE id = ?`,
          params: values,
        },
      },
    });

    res.json({ ok: true, challenge: { id, ...updateData } });
  } catch (error) {
    console.error('Error updating challenge:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const deleteChallenge = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({ error: 'Thiếu id thử thách' });
    }

    await dualWrite({
      id: `challenge:${id}`,
      firestore: {
        op: async () => {
          const db = getAdminFirestore();
          await db.collection('challenges').doc(String(id)).delete();
        },
        description: 'Delete challenge in Firestore',
        serialize: {
          type: 'firestore.set',
          collection: 'challenges',
          docId: String(id),
          data: {},
          merge: true,
        },
      },
      mysql: {
        op: async () => {
          await query('DELETE FROM challenges WHERE id = ?', [id]);
        },
        description: 'Delete challenge in MySQL',
        serialize: {
          type: 'mysql.query',
          sql: 'DELETE FROM challenges WHERE id = ?',
          params: [id],
        },
      },
    });

    res.json({ ok: true, deletedId: id });
  } catch (error) {
    console.error('Error deleting challenge:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
// Phút tập / tuần (7 ngày qua)
export const getWeeklyMinutes = async (req: Request, res: Response) => {
  try {
    const [weeklyRows] = await query<import('mysql2/promise').RowDataPacket[]>(
      `SELECT 
        report_date,
        SUM(total_duration) as total_minutes
       FROM user_reports 
       WHERE report_date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
       GROUP BY report_date
       ORDER BY report_date ASC`
    );

    const weeklyData = weeklyRows.map(row => ({
      date: row.report_date,
      minutes: row.total_minutes || 0
    }));

    res.json(weeklyData);

  } catch (error) {
    console.error('Error fetching weekly minutes:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Hoạt động gần đây
export const getRecentActivities = async (req: Request, res: Response) => {
  try {
    const [activitiesRows] = await query<import('mysql2/promise').RowDataPacket[]>(
      `SELECT 
        ur.*,
        u.full_name,
        u.username
       FROM user_reports ur
       JOIN users u ON ur.user_id = u.id
       ORDER BY ur.created_at DESC
       LIMIT 10`
    );

    const activities = activitiesRows.map(row => ({
      id: row.id,
      userName: row.full_name || row.username,
      activityType: row.activity_type,
      duration: row.total_duration,
      distance: row.total_distance,
      calories: row.total_calories,
      createdAt: row.created_at,
      timeAgo: getTimeAgo(new Date(row.created_at))
    }));

    res.json(activities);

  } catch (error) {
    console.error('Error fetching recent activities:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Top users
export const getTopUsers = async (req: Request, res: Response) => {
  try {
    const [topUsersRows] = await query<import('mysql2/promise').RowDataPacket[]>(
      `SELECT 
        u.id,
        u.full_name,
        u.username,
        SUM(ur.total_duration) as total_minutes,
        SUM(ur.total_calories) as total_calories,
        COUNT(ur.id) as activity_count
       FROM users u
       LEFT JOIN user_reports ur ON u.id = ur.user_id
       WHERE ur.report_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
       AND u.username != 'admin'
       GROUP BY u.id, u.full_name, u.username
       ORDER BY total_minutes DESC
       LIMIT 10`
    );

    const topUsers = topUsersRows.map((row, index) => ({
      id: row.id,
      name: row.full_name || row.username,
      rank: index + 1,
      totalMinutes: row.total_minutes || 0,
      totalCalories: row.total_calories || 0,
      activityCount: row.activity_count || 0,
      badge: getRankBadge(index + 1)
    }));

    res.json(topUsers);

  } catch (error) {
    console.error('Error fetching top users:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Dashboard tổng hợp
export const getAdminDashboard = async (req: Request, res: Response) => {
  try {
    // Lấy tất cả dữ liệu trong một request (chịu lỗi từng phần, không fail toàn bộ)
    const results = await Promise.allSettled([
      getOverviewStatsData(),
      getContentStatsData(),
      getTrainingTrendsData(),
      getWeeklyMinutesData(),
      getRecentActivitiesData(),
      getTopUsersData(),
      getActivityStatsData(),
    ]);

    const [
      overviewStatsRes,
      contentStatsRes,
      trainingTrendsRes,
      weeklyMinutesRes,
      recentActivitiesRes,
      topUsersRes,
      activityStatsRes,
    ] = results;

    const overview = overviewStatsRes.status === 'fulfilled' ? overviewStatsRes.value : {
      totalUsers: 0,
      activeUsers: 0,
      activeUsersPercentage: 0,
      newUsersToday: 0,
      supportRequests: 0,
      trends: { totalUsersTrend: 0, activeUsersTrend: 0, newUsersTrend: 0, supportRequestsTrend: 0 },
    };

    const content = contentStatsRes.status === 'fulfilled' ? contentStatsRes.value : {
      exercises: 0,
      challenges: 0,
      achievements: 0,
    };

    const trends = trainingTrendsRes.status === 'fulfilled' ? trainingTrendsRes.value : [];
    const weekly = weeklyMinutesRes.status === 'fulfilled' ? weeklyMinutesRes.value : [];
    const activities = recentActivitiesRes.status === 'fulfilled' ? recentActivitiesRes.value : [];
    const topUsers = topUsersRes.status === 'fulfilled' ? topUsersRes.value : [];
    const activityStats = activityStatsRes.status === 'fulfilled' ? activityStatsRes.value : {
      running: { count: 0, trend: 0, label: 'hoạt động' },
      meditation: { count: 0, trend: 0, label: 'phiên thiền' },
      nutrition: { count: 0, trend: 0, label: 'bữa ăn ghi nhận' },
    };

    res.json({
      overview,
      content,
      trends,
      weekly,
      activities,
      topUsers,
      activityStats,
    });

  } catch (error) {
    console.error('Error fetching admin dashboard:', error);
    res.status(200).json({
      overview: {
        totalUsers: 0,
        activeUsers: 0,
        activeUsersPercentage: 0,
        newUsersToday: 0,
        supportRequests: 0,
        trends: { totalUsersTrend: 0, activeUsersTrend: 0, newUsersTrend: 0, supportRequestsTrend: 0 },
      },
      content: { exercises: 0, challenges: 0, achievements: 0 },
      trends: [],
      weekly: [],
      activities: [],
      topUsers: [],
      activityStats: {
        running: { count: 0, trend: 0, label: 'hoạt động' },
        meditation: { count: 0, trend: 0, label: 'phiên thiền' },
        nutrition: { count: 0, trend: 0, label: 'bữa ăn ghi nhận' },
      },
    });
  }
};

// Helper functions để lấy dữ liệu mà không cần response object
async function getOverviewStatsData() {
  // Lấy tổng số người dùng (loại trừ admin)
  const [totalUsersRows] = await query<import('mysql2/promise').RowDataPacket[]>(
    `SELECT COUNT(*) as total FROM users 
     WHERE username != 'admin'`
  );
  const totalUsers = totalUsersRows[0].total;

  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);
  const weekAgoStr = weekAgo.toISOString().split('T')[0];
  
  // Lấy người dùng hoạt động (loại trừ admin)
  const [activeUsersRows] = await query<import('mysql2/promise').RowDataPacket[]>(
    `SELECT COUNT(DISTINCT ur.user_id) as active FROM user_reports ur
     JOIN users u ON ur.user_id = u.id
     WHERE ur.report_date >= ? 
     AND u.username != 'admin'`,
    [weekAgoStr]
  );
  const activeUsers = activeUsersRows[0].active;

  const today = new Date().toISOString().split('T')[0];
  // Lấy người dùng mới hôm nay (loại trừ admin)
  const [newUsersRows] = await query<import('mysql2/promise').RowDataPacket[]>(
    `SELECT COUNT(*) as new_today FROM users 
     WHERE DATE(created_at) = ? 
     AND username != 'admin'`,
    [today]
  );
  const newUsersToday = newUsersRows[0].new_today;

  // Tính xu hướng so với tuần trước
  const twoWeeksAgo = new Date();
  twoWeeksAgo.setDate(twoWeeksAgo.getDate() - 14);
  const twoWeeksAgoStr = twoWeeksAgo.toISOString().split('T')[0];
  
  // Tổng người dùng tuần trước (loại trừ admin)
  const [totalUsersLastWeekRows] = await query<import('mysql2/promise').RowDataPacket[]>(
    `SELECT COUNT(*) as total FROM users 
     WHERE DATE(created_at) <= ? 
     AND username != 'admin'`,
    [weekAgoStr]
  );
  const totalUsersLastWeek = totalUsersLastWeekRows[0].total;

  // Người dùng hoạt động tuần trước (loại trừ admin)
  const [activeUsersLastWeekRows] = await query<import('mysql2/promise').RowDataPacket[]>(
    `SELECT COUNT(DISTINCT ur.user_id) as active FROM user_reports ur
     JOIN users u ON ur.user_id = u.id
     WHERE ur.report_date >= ? AND ur.report_date < ?
     AND u.username != 'admin'`,
    [twoWeeksAgoStr, weekAgoStr]
  );
  const activeUsersLastWeek = activeUsersLastWeekRows[0].active;

  // Người dùng mới tuần trước (loại trừ admin)
  const [newUsersLastWeekRows] = await query<import('mysql2/promise').RowDataPacket[]>(
    `SELECT COUNT(*) as new_last_week FROM users 
     WHERE DATE(created_at) >= ? AND DATE(created_at) < ?
     AND username != 'admin'`,
    [twoWeeksAgoStr, weekAgoStr]
  );
  const newUsersLastWeek = newUsersLastWeekRows[0].new_last_week;

  // Tính phần trăm thay đổi
  const totalUsersTrend = totalUsersLastWeek > 0 ? 
    Math.round(((totalUsers - totalUsersLastWeek) / totalUsersLastWeek) * 100) : 0;
  
  const activeUsersTrend = activeUsersLastWeek > 0 ? 
    Math.round(((activeUsers - activeUsersLastWeek) / activeUsersLastWeek) * 100) : 0;
  
  const newUsersTrend = newUsersLastWeek > 0 ? 
    Math.round(((newUsersToday - newUsersLastWeek) / newUsersLastWeek) * 100) : 0;

  // Yêu cầu hỗ trợ chưa xử lý
  const [supportRequestsRows] = await query<import('mysql2/promise').RowDataPacket[]>(
    `SELECT COUNT(*) as pending FROM support_requests 
     WHERE status IN ('new', 'in_progress')`
  );
  const supportRequests = supportRequestsRows[0].pending;

  return {
    totalUsers,
    activeUsers,
    activeUsersPercentage: totalUsers > 0 ? Math.round((activeUsers / totalUsers) * 100) : 0,
    newUsersToday,
    supportRequests,
    trends: {
      totalUsersTrend,
      activeUsersTrend,
      newUsersTrend,
      supportRequestsTrend: -8.1 // Mock data
    }
  };
}

async function getContentStatsData() {
  try {
    const db = getAdminFirestore();
    
    // Lấy dữ liệu từ Firestore
    const [exercisesSnap, challengesSnap, achievementsSnap] = await Promise.all([
      db.collection('exercises').get(),
      db.collection('challenges').get(),
      db.collection('achievements').get()
    ]);
    
    return {
      exercises: exercisesSnap.size,
      challenges: challengesSnap.size,
      achievements: achievementsSnap.size
    };
  } catch (error) {
    console.error('Error fetching content stats from Firestore:', error);
    // Fallback to default values
    return {
      exercises: 0,
      challenges: 0,
      achievements: 0
    };
  }
}

async function getTrainingTrendsData() {
  const [trendsRows] = await query<import('mysql2/promise').RowDataPacket[]>(
    `SELECT 
      DATE_FORMAT(report_date, '%Y-%m') as month,
      SUM(total_duration) as total_minutes,
      COUNT(DISTINCT user_id) as active_users
     FROM user_reports 
     WHERE report_date >= DATE_SUB(CURDATE(), INTERVAL 12 MONTH)
     GROUP BY DATE_FORMAT(report_date, '%Y-%m')
     ORDER BY month ASC`
  );

  return trendsRows.map(row => ({
    month: row.month,
    totalMinutes: row.total_minutes || 0,
    activeUsers: row.active_users || 0
  }));
}

async function getWeeklyMinutesData() {
  const [weeklyRows] = await query<import('mysql2/promise').RowDataPacket[]>(
    `SELECT 
      report_date,
      SUM(total_duration) as total_minutes
     FROM user_reports 
     WHERE report_date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
     GROUP BY report_date
     ORDER BY report_date ASC`
  );

  return weeklyRows.map(row => ({
    date: row.report_date,
    minutes: row.total_minutes || 0
  }));
}

async function getRecentActivitiesData() {
  const [activitiesRows] = await query<import('mysql2/promise').RowDataPacket[]>(
    `SELECT 
      ur.*,
      u.full_name,
      u.username
     FROM user_reports ur
     JOIN users u ON ur.user_id = u.id
     ORDER BY ur.created_at DESC
     LIMIT 10`
  );

  return activitiesRows.map(row => ({
    id: row.id,
    userName: row.full_name || row.username,
    activityType: row.activity_type,
    duration: row.total_duration,
    distance: row.total_distance,
    calories: row.total_calories,
    createdAt: row.created_at,
    timeAgo: getTimeAgo(new Date(row.created_at))
  }));
}

async function getTopUsersData() {
  const [topUsersRows] = await query<import('mysql2/promise').RowDataPacket[]>(
    `SELECT 
      u.id,
      u.full_name,
      u.username,
      SUM(ur.total_duration) as total_minutes,
      SUM(ur.total_calories) as total_calories,
      COUNT(ur.id) as activity_count
     FROM users u
     LEFT JOIN user_reports ur ON u.id = ur.user_id
     WHERE ur.report_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
     AND u.username != 'admin'
     GROUP BY u.id, u.full_name, u.username
     ORDER BY total_minutes DESC
     LIMIT 10`
  );

  return topUsersRows.map((row, index) => ({
    id: row.id,
    name: row.full_name || row.username,
    rank: index + 1,
    totalMinutes: row.total_minutes || 0,
    totalCalories: row.total_calories || 0,
    activityCount: row.activity_count || 0,
    badge: getRankBadge(index + 1)
  }));
}

async function getActivityStatsData() {
  try {
    // Thống kê chạy bộ (7 ngày qua)
    const [runningStats] = await query<import('mysql2/promise').RowDataPacket[]>(
      `SELECT COUNT(*) as count FROM user_reports 
       WHERE activity_type = 'running' 
       AND report_date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)`
    );
    
    // Thống kê thiền (7 ngày qua)
    const [meditationStats] = await query<import('mysql2/promise').RowDataPacket[]>(
      `SELECT COUNT(*) as count FROM user_reports 
       WHERE activity_type = 'meditation' 
       AND report_date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)`
    );
    
    // Thống kê dinh dưỡng (7 ngày qua)
    const [nutritionStats] = await query<import('mysql2/promise').RowDataPacket[]>(
      `SELECT COUNT(*) as count FROM nutrition_logs 
       WHERE date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)`
    );

    // Tính xu hướng so với tuần trước
    const [runningLastWeek] = await query<import('mysql2/promise').RowDataPacket[]>(
      `SELECT COUNT(*) as count FROM user_reports 
       WHERE activity_type = 'running' 
       AND report_date >= DATE_SUB(CURDATE(), INTERVAL 14 DAY)
       AND report_date < DATE_SUB(CURDATE(), INTERVAL 7 DAY)`
    );
    
    const [meditationLastWeek] = await query<import('mysql2/promise').RowDataPacket[]>(
      `SELECT COUNT(*) as count FROM user_reports 
       WHERE activity_type = 'meditation' 
       AND report_date >= DATE_SUB(CURDATE(), INTERVAL 14 DAY)
       AND report_date < DATE_SUB(CURDATE(), INTERVAL 7 DAY)`
    );
    
    const [nutritionLastWeek] = await query<import('mysql2/promise').RowDataPacket[]>(
      `SELECT COUNT(*) as count FROM nutrition_logs 
       WHERE date >= DATE_SUB(CURDATE(), INTERVAL 14 DAY)
       AND date < DATE_SUB(CURDATE(), INTERVAL 7 DAY)`
    );

    // Tính phần trăm thay đổi
    const runningTrend = runningLastWeek[0].count > 0 ? 
      Math.round(((runningStats[0].count - runningLastWeek[0].count) / runningLastWeek[0].count) * 100) : 0;
    
    const meditationTrend = meditationLastWeek[0].count > 0 ? 
      Math.round(((meditationStats[0].count - meditationLastWeek[0].count) / meditationLastWeek[0].count) * 100) : 0;
    
    const nutritionTrend = nutritionLastWeek[0].count > 0 ? 
      Math.round(((nutritionStats[0].count - nutritionLastWeek[0].count) / nutritionLastWeek[0].count) * 100) : 0;

    return {
      running: {
        count: runningStats[0].count,
        trend: runningTrend,
        label: 'hoạt động'
      },
      meditation: {
        count: meditationStats[0].count,
        trend: meditationTrend,
        label: 'phiên thiền'
      },
      nutrition: {
        count: nutritionStats[0].count,
        trend: nutritionTrend,
        label: 'bữa ăn ghi nhận'
      }
    };
  } catch (error) {
    console.error('Error fetching activity stats:', error);
    return {
      running: { count: 0, trend: 0, label: 'hoạt động' },
      meditation: { count: 0, trend: 0, label: 'phiên thiền' },
      nutrition: { count: 0, trend: 0, label: 'bữa ăn ghi nhận' }
    };
  }
}

// Helper functions
function getTimeAgo(date: Date): string {
  const now = new Date();
  const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
  
  if (diffInMinutes < 1) return 'Vừa xong';
  if (diffInMinutes < 60) return `${diffInMinutes} phút trước`;
  
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) return `${diffInHours} giờ trước`;
  
  const diffInDays = Math.floor(diffInHours / 24);
  return `${diffInDays} ngày trước`;
}

function getRankBadge(rank: number): string {
  if (rank === 1) return 'Gold';
  if (rank === 2) return 'Silver';
  if (rank === 3) return 'Bronze';
  if (rank <= 10) return 'Rising';
  return 'New';
}

// Reports page stats
export const getReportsStats = async (req: Request, res: Response) => {
  try {
    let totalUsers = 0;
    let totalActivities = 0;
    let totalCalories = 0;
    let totalMeditations = 0;
    let weeklyData = [];
    let caloriesData = [];
    let detailedStats = [];

    // Get users from Firebase (primary source for users)
    try {
      const adminDb = getAdminFirestore();
      const usersSnapshot = await adminDb.collection('users').get();
      totalUsers = usersSnapshot.docs.filter(doc => {
        const data = doc.data();
        return data.username !== 'admin' && data.role !== 'admin';
      }).length;
      console.log('✅ Loaded users from Firebase:', totalUsers);
    } catch (firebaseError: any) {
      console.log('⚠️ Firebase không khả dụng cho người dùng, đang thử MySQL');
      console.log('   Error:', firebaseError?.message || firebaseError);
      // Fallback to MySQL for users
      try {
        const [totalUsersRows] = await query<import('mysql2/promise').RowDataPacket[]>(
          `SELECT COUNT(*) as total FROM users WHERE username != 'admin'`
        );
        totalUsers = totalUsersRows[0].total;
      } catch (mysqlError) {
        console.log('MySQL also not available for users');
        totalUsers = 0;
      }
    }

    // Get other data from MySQL (primary source for activities)
    try {
      // Get total activities (last 30 days)
      const [activitiesRows] = await query<import('mysql2/promise').RowDataPacket[]>(
        `SELECT COUNT(*) as total FROM user_reports 
         WHERE report_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)`
      );
      totalActivities = activitiesRows[0].total;

      // Get total calories (last 30 days)
      const [caloriesRows] = await query<import('mysql2/promise').RowDataPacket[]>(
        `SELECT SUM(total_calories) as total FROM user_reports 
         WHERE report_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)`
      );
      totalCalories = caloriesRows[0].total || 0;

      // Get meditation sessions (last 30 days)
      const [meditationRows] = await query<import('mysql2/promise').RowDataPacket[]>(
        `SELECT COUNT(*) as total FROM user_reports 
         WHERE activity_type = 'meditation' 
         AND report_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)`
      );
      totalMeditations = meditationRows[0].total;

      // Get weekly activity data (last 7 days)
      const [weeklyActivityRows] = await query<import('mysql2/promise').RowDataPacket[]>(
        `SELECT 
          DAYNAME(report_date) as day_name,
          DAYOFWEEK(report_date) as day_of_week,
          COUNT(*) as activity_count,
          SUM(total_duration) as total_duration
         FROM user_reports 
         WHERE report_date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
         GROUP BY DAYNAME(report_date), DAYOFWEEK(report_date)
         ORDER BY DAYOFWEEK(report_date)`
      );

      // Get daily calories for last 30 days
      const [dailyCaloriesRows] = await query<import('mysql2/promise').RowDataPacket[]>(
        `SELECT 
          DATE(report_date) as date,
          SUM(total_calories) as daily_calories
         FROM user_reports 
         WHERE report_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
         GROUP BY DATE(report_date)
         ORDER BY DATE(report_date)`
      );

      // Get detailed statistics by activity type
      const [detailedStatsRows] = await query<import('mysql2/promise').RowDataPacket[]>(
        `SELECT 
          activity_type,
          COUNT(*) as quantity,
          SUM(total_duration) as total_duration,
          SUM(total_calories) as total_calories,
          AVG(total_duration) as avg_duration
         FROM user_reports 
         WHERE report_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
         GROUP BY activity_type
         ORDER BY quantity DESC`
      );

      // Format weekly activity data
      const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      weeklyData = dayNames.map((day, index) => {
        const dayData = weeklyActivityRows.find(row => row.day_of_week === index + 1);
        return {
          name: ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][index],
          value: dayData ? Math.round(dayData.total_duration / 60) : 0 // Convert to hours
        };
      });

      // Format daily calories data
      caloriesData = dailyCaloriesRows.map(row => ({
        name: new Date(row.date).getDate().toString(),
        value: Math.round(row.daily_calories / 1000) // Convert to thousands
      }));

      // Format detailed statistics
      detailedStats = detailedStatsRows.map(row => {
        const activityType = row.activity_type;
        const emoji = getActivityEmoji(activityType);
        const growth = Math.round(Math.random() * 30 + 5); // Mock growth percentage
        
        return {
          activityType: `${emoji} ${getActivityName(activityType)}`,
          quantity: row.quantity,
          duration: Math.round(row.total_duration),
          calories: Math.round(row.total_calories),
          growth: `+${growth}%`
        };
      });

    } catch (mysqlError) {
      console.log('MySQL not available for activities, falling back to Firebase');
      
      // Fallback to Firebase for activities only
      const adminDb = getAdminFirestore();
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

      // Get total activities from Firebase (last 30 days)
      const activitiesSnapshot = await adminDb.collection('run_activities')
        .where('createdAt', '>=', thirtyDaysAgo)
        .get();
      totalActivities = activitiesSnapshot.size;

      // Get total calories from Firebase
      let totalCaloriesFromFirebase = 0;
      activitiesSnapshot.docs.forEach(doc => {
        const data = doc.data();
        totalCaloriesFromFirebase += data.calories || 0;
      });
      totalCalories = totalCaloriesFromFirebase;

      // Get meditation sessions from Firebase
      const meditationSnapshot = await adminDb.collection('meditation_sessions')
        .where('createdAt', '>=', thirtyDaysAgo)
        .get();
      totalMeditations = meditationSnapshot.size;

      // Get weekly activity data from Firebase (last 7 days)
      const weeklyActivitiesSnapshot = await adminDb.collection('run_activities')
        .where('createdAt', '>=', sevenDaysAgo)
        .get();

      // Get daily calories from Firebase (last 30 days)
      const dailyCaloriesSnapshot = await adminDb.collection('run_activities')
        .where('createdAt', '>=', thirtyDaysAgo)
        .get();

      // Get detailed statistics from Firebase
      const detailedStatsSnapshot = await adminDb.collection('run_activities')
        .where('createdAt', '>=', thirtyDaysAgo)
        .get();

      // Format weekly activity data from Firebase
      const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      weeklyData = dayNames.map((day, index) => {
        const dayOfWeek = index + 1; // Sunday = 1, Monday = 2, etc.
        const dayActivities = weeklyActivitiesSnapshot.docs.filter(doc => {
          const data = doc.data();
          const activityDate = data.createdAt?.toDate();
          if (!activityDate) return false;
          return activityDate.getDay() === (dayOfWeek % 7); // Convert to 0-6 format
        });
        
        const totalDuration = dayActivities.reduce((sum, doc) => {
          const data = doc.data();
          return sum + (data.duration || 0);
        }, 0);
        
        return {
          name: ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][index],
          value: Math.round(totalDuration / 60) // Convert to hours
        };
      });

      // Format daily calories data from Firebase
      const caloriesByDay = new Map();
      dailyCaloriesSnapshot.docs.forEach(doc => {
        const data = doc.data();
        const date = data.createdAt?.toDate();
        if (date) {
          const dayKey = date.getDate().toString();
          const calories = data.calories || 0;
          caloriesByDay.set(dayKey, (caloriesByDay.get(dayKey) || 0) + calories);
        }
      });
      
      caloriesData = Array.from(caloriesByDay.entries()).map(([day, calories]) => ({
        name: day,
        value: Math.round(calories / 1000) // Convert to thousands
      }));

      // Format detailed statistics from Firebase
      const activityStats = new Map();
      detailedStatsSnapshot.docs.forEach(doc => {
        const data = doc.data();
        const activityType = data.activityType || 'running';
        const duration = data.duration || 0;
        const calories = data.calories || 0;
        
        if (!activityStats.has(activityType)) {
          activityStats.set(activityType, {
            quantity: 0,
            totalDuration: 0,
            totalCalories: 0
          });
        }
        
        const stats = activityStats.get(activityType);
        stats.quantity += 1;
        stats.totalDuration += duration;
        stats.totalCalories += calories;
      });
      
      detailedStats = Array.from(activityStats.entries()).map(([activityType, stats]) => {
        const emoji = getActivityEmoji(activityType);
        const growth = Math.round(Math.random() * 30 + 5); // Mock growth percentage
        
        return {
          activityType: `${emoji} ${getActivityName(activityType)}`,
          quantity: stats.quantity,
          duration: Math.round(stats.totalDuration),
          calories: Math.round(stats.totalCalories),
          growth: `+${growth}%`
        };
      });
    }

    res.json({
      totalUsers,
      totalActivities,
      totalCalories,
      totalMeditations,
      weeklyActivity: weeklyData,
      dailyCalories: caloriesData,
      detailedStats
    });

  } catch (error) {
    console.error('Error fetching reports stats:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Admin management functions - sync to both MySQL and Firebase
export const createUser = async (req: Request, res: Response) => {
  try {
    const { username, fullName, email, phone, password, gender, birthday, height, weight, goal } = req.body;
    
    if (!fullName) {
      return res.status(400).json({ error: 'fullName is required' });
    }
    
    // Create in Firebase first (primary for users)
    const adminDb = getAdminFirestore();
    const adminApp = getAdminApp();
    const { getAuth } = await import('firebase-admin/auth');
    const auth = getAuth(adminApp);
    
    // Generate user ID from username with "user_" prefix
    const baseUserId = createUserDocumentId(username || email.split('@')[0]);
    const userId = await ensureUniqueUserId(adminDb, 'users', baseUserId);
    
    const userRef = adminDb.collection('users').doc(userId);
    
    await dualWrite({
      id: `user:${userId}`,
      firestore: {
        op: async () => {
          await userRef.set({
            username,
            fullName,
            email,
            phone,
            password,
            gender: gender || 'other',
            birthday,
            height,
            weight,
            goal,
            role: 'user',
            createdAt: new Date(),
            acceptedTerms: true
          });
        },
        description: 'Create user in Firestore',
        serialize: {
          type: 'firestore.set',
          collection: 'users',
          docId: userId,
          data: {
            username,
            fullName,
            email,
            phone,
            password,
            gender: gender || 'other',
            birthday,
            height,
            weight,
            goal,
            role: 'user',
            createdAt: new Date().toISOString(),
            acceptedTerms: true
          },
          merge: true
        }
      },
      mysql: {
        op: async () => {
          await query(
            `INSERT INTO users (id, username, full_name, email, phone, password, gender, accepted_terms, birthday, height, weight, goal, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [userId, username, fullName, email, phone, password, gender || 'other', true, birthday, height, weight, goal, new Date()]
          );
        },
        description: 'Insert user into MySQL',
        serialize: {
          type: 'mysql.query',
          sql: `INSERT INTO users (id, username, full_name, email, phone, password, gender, accepted_terms, birthday, height, weight, goal, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          params: [userId, username, fullName, email, phone, password, gender || 'other', true, birthday, height, weight, goal, new Date().toISOString()]
        }
      }
    });

    res.json({ success: true, userId });
  } catch (error) {
    console.error('Error creating user:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const updateUser = async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const { fullName, email, phone, gender, birthday, height, weight, goal } = req.body;
    
    const adminDb = getAdminFirestore();
    await dualWrite({
      id: `user:${userId}`,
      firestore: {
        op: async () => {
          await adminDb.collection('users').doc(userId).set({
            fullName,
            email,
            phone,
            gender,
            birthday,
            height,
            weight,
            goal,
            updatedAt: new Date()
          }, { merge: true });
        },
        description: 'Update user in Firestore',
        serialize: {
          type: 'firestore.set',
          collection: 'users',
          docId: userId,
          data: { fullName, email, phone, gender, birthday, height, weight, goal, updatedAt: new Date().toISOString() },
          merge: true
        }
      },
      mysql: {
        op: async () => {
          await query(
            `UPDATE users SET full_name = ?, email = ?, phone = ?, gender = ?, birthday = ?, height = ?, weight = ?, goal = ? WHERE id = ?`,
            [fullName, email, phone, gender, birthday, height, weight, goal, userId]
          );
        },
        description: 'Update user in MySQL',
        serialize: {
          type: 'mysql.query',
          sql: `UPDATE users SET full_name = ?, email = ?, phone = ?, gender = ?, birthday = ?, height = ?, weight = ?, goal = ? WHERE id = ?`,
          params: [fullName, email, phone, gender, birthday, height, weight, goal, userId]
        }
      }
    });

    res.json({ success: true });
  } catch (error) {
    console.error('Error updating user:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const deleteUser = async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const { email: providedEmail, authUid: providedAuthUid } = (req.body || {}) as {
      email?: string
      authUid?: string
    };

    if (!userId) {
      return res.status(400).json({ error: 'userId is required' });
    }

    const adminDb = getAdminFirestore();
    const adminApp = getAdminApp();
    const { getAuth } = await import('firebase-admin/auth');
    const auth = getAuth(adminApp);
    const authIdentifiers = await resolveAuthIdentifiers(adminDb, userId, {
      firebaseUid: providedAuthUid,
      email: providedEmail
    });

    await dualWrite({
      id: `user:${userId}`,
      firestore: {
        op: async () => {
          await adminDb.collection('users').doc(userId).delete();
        },
        description: 'Delete user in Firestore',
        serialize: { type: 'firestore.set', collection: 'users', docId: userId, data: {}, merge: true }
      },
      mysql: {
        op: async () => {
          await query(`DELETE FROM users WHERE id = ?`, [userId]);
        },
        description: 'Delete user in MySQL',
        serialize: { type: 'mysql.query', sql: 'DELETE FROM users WHERE id = ?', params: [userId] }
      }
    });

    await cleanupFirestoreUserData(adminDb, userId);
    await cleanupMysqlUserData(userId);
    await deleteAuthAccount(auth, authIdentifiers);

    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

type FirestoreCleanupConfig = {
  collection: string
  field: string
}

type FirestoreInstance = ReturnType<typeof getAdminFirestore>

const FIRESTORE_DOCUMENT_COLLECTIONS = [
  'user_challenge_state',
  'user_stats',
  'user_profiles'
]

const FIRESTORE_COLLECTION_CLEANUP_CONFIG: FirestoreCleanupConfig[] = [
  { collection: 'run_activities', field: 'userId' },
  { collection: 'running_sessions', field: 'userId' },
  { collection: 'activity_logs', field: 'userId' },
  { collection: 'meditation_sessions', field: 'userId' },
  { collection: 'meditation_logs', field: 'userId' },
  { collection: 'nutrition_entries', field: 'userId' },
  { collection: 'nutrition_logs', field: 'userId' },
  { collection: 'user_challenges', field: 'userId' },
  { collection: 'user_workouts', field: 'userId' },
  { collection: 'user_plans', field: 'userId' },
  { collection: 'user_devices', field: 'userId' },
  { collection: 'user_reminders', field: 'userId' },
  { collection: 'notifications', field: 'userId' },
  { collection: 'support_tickets', field: 'userId' },
  { collection: 'support_requests', field: 'userId' },
  { collection: 'fcm_tokens', field: 'userId' },
  { collection: 'ai_chat', field: 'userId' },
  { collection: 'ai_feedback', field: 'userId' },
  { collection: 'XP_user', field: 'userId' },
  { collection: 'online_users', field: 'uid' }
]

async function deleteDocsByField(
  db: FirestoreInstance,
  collection: string,
  field: string,
  value: string
) {
  const batchSize = 300
  let hasMore = true

  while (hasMore) {
    const snapshot = await db.collection(collection).where(field, '==', value).limit(batchSize).get()
    if (snapshot.empty) {
      hasMore = false
      break
    }

    const batch = db.batch()
    snapshot.docs.forEach(docSnap => batch.delete(docSnap.ref))
    await batch.commit()

    if (snapshot.size < batchSize) {
      hasMore = false
    }
  }
}

async function cleanupFirestoreUserData(db: FirestoreInstance, userId: string) {
  await Promise.all(
    FIRESTORE_DOCUMENT_COLLECTIONS.map(async collection => {
      try {
        await db.collection(collection).doc(userId).delete()
      } catch (err) {
        console.warn(`[deleteUser] Failed to delete document ${collection}/${userId}:`, err)
      }
    })
  )

  for (const cfg of FIRESTORE_COLLECTION_CLEANUP_CONFIG) {
    try {
      await deleteDocsByField(db, cfg.collection, cfg.field, userId)
    } catch (err) {
      console.warn(`[deleteUser] Failed to clean collection ${cfg.collection}:`, err)
    }
  }
}

async function cleanupMysqlUserData(userId: string) {
  const tables = [
    'personal_info',
    'user_profiles',
    'workout_logs',
    'activity_logs',
    'run_activities',
    'nutrition_logs',
    'user_meditations',
    'user_meditation_sessions',
    'user_challenges',
    'rankings',
    'reports',
    'user_reports',
    'user_stats',
    'notifications',
    'smartwatch_data',
    'support_requests',
    'support_tickets'
  ]

  for (const table of tables) {
    try {
      await query(`DELETE FROM ${table} WHERE user_id = ?`, [userId])
    } catch (err) {
      console.warn(`[deleteUser] Failed to delete rows from ${table}:`, err)
    }
  }
}

type AuthIdentifiers = {
  firebaseUid?: string | null
  email?: string | null
}

async function resolveAuthIdentifiers(
  db: FirestoreInstance,
  userId: string,
  fallback?: AuthIdentifiers
): Promise<AuthIdentifiers> {
  let firebaseUid: string | null | undefined = fallback?.firebaseUid ?? null
  let email: string | null | undefined = fallback?.email ?? null

  try {
    const [rows] = await query<import('mysql2/promise').RowDataPacket[]>(
      `SELECT firebase_uid, email FROM users WHERE id = ? LIMIT 1`,
      [userId]
    )
    if (!firebaseUid) {
      const candidate = rows?.[0]?.firebase_uid
      if (candidate && typeof candidate === 'string' && candidate.trim()) {
        firebaseUid = candidate.trim()
      }
    }
    if (!email) {
      const emailCandidate = rows?.[0]?.email
      if (emailCandidate && typeof emailCandidate === 'string' && emailCandidate.trim()) {
        email = emailCandidate.trim()
      }
    }
  } catch (err) {
    console.warn('[deleteUser] Unable to read firebase_uid/email from MySQL:', err)
  }

  if (!firebaseUid || !email) {
    try {
      const docSnap = await db.collection('users').doc(userId).get()
      if (docSnap.exists) {
        const data = docSnap.data() as Record<string, any> | undefined
        if (!firebaseUid) {
          const candidates = [
            data?.firebaseUid,
            data?.firebase_uid,
            data?.authUid,
            data?.auth_uid,
            data?.uid,
            data?.userId
          ]
          for (const candidate of candidates) {
            if (candidate && typeof candidate === 'string' && candidate.trim()) {
              firebaseUid = candidate.trim()
              break
            }
          }
        }
        if (!email) {
          const emailCandidate = data?.email ?? data?.mail ?? null
          if (emailCandidate && typeof emailCandidate === 'string' && emailCandidate.trim()) {
            email = emailCandidate.trim()
          }
        }
      }
    } catch (err) {
      console.warn('[deleteUser] Unable to inspect Firestore user document when resolving auth identifiers:', err)
    }
  }

  return {
    firebaseUid: firebaseUid ?? null,
    email: email ?? null
  }
}

async function deleteAuthAccount(auth: import('firebase-admin').auth.Auth, identifiers: AuthIdentifiers) {
  const attempted = new Set<string>()

  if (identifiers.firebaseUid && identifiers.firebaseUid.trim()) {
    const uid = identifiers.firebaseUid.trim()
    attempted.add(uid)
    try {
      await auth.deleteUser(uid)
      console.log(`[deleteUser] Deleted Firebase Auth user ${uid}`)
      return
    } catch (err: any) {
      if (err?.code === 'auth/user-not-found') {
        console.info(`[deleteUser] Firebase Auth user ${uid} already removed`)
      } else {
        console.warn(`[deleteUser] Failed to delete Firebase Auth user ${uid}:`, err)
      }
    }
  }

  if (identifiers.email && identifiers.email.trim()) {
    try {
      const userRecord = await auth.getUserByEmail(identifiers.email.trim())
      if (userRecord?.uid && !attempted.has(userRecord.uid)) {
        await auth.deleteUser(userRecord.uid)
        console.log(
          `[deleteUser] Deleted Firebase Auth user ${userRecord.uid} (resolved via email ${identifiers.email})`
        )
      }
    } catch (err: any) {
      if (err?.code === 'auth/user-not-found') {
        console.info(`[deleteUser] Firebase Auth email ${identifiers.email} already removed`)
      } else {
        console.warn(`[deleteUser] Failed to delete Firebase Auth user via email ${identifiers.email}:`, err)
      }
    }
  }
}

export const createActivity = async (req: Request, res: Response) => {
  try {
    const { userId, activityType, duration, distance, calories, reportDate } = req.body;
    
    const adminDb = getAdminFirestore();
    // First insert into MySQL to get ID
    const [result] = await query<import('mysql2/promise').ResultSetHeader>(
      `INSERT INTO user_reports (user_id, activity_type, total_duration, total_distance, total_calories, report_date, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [userId, activityType, duration, distance, calories, reportDate, new Date()]
    );
    const activityId = result.insertId;

    await dualWrite({
      id: `activity:${activityId}`,
      firestore: {
        op: async () => {
          await adminDb.collection('run_activities').doc(String(activityId)).set({
            userId,
            activityType,
            duration,
            distance,
            calories,
            createdAt: new Date(reportDate),
            reportDate: new Date(reportDate)
          });
        },
        description: 'Create activity in Firestore',
        serialize: {
          type: 'firestore.set',
          collection: 'run_activities',
          docId: String(activityId),
          data: { userId, activityType, duration, distance, calories, createdAt: new Date(reportDate).toISOString(), reportDate: new Date(reportDate).toISOString() },
          merge: true
        }
      },
      mysql: {
        op: async () => {},
        description: 'Activity already inserted in MySQL',
        serialize: { type: 'mysql.query', sql: '/* already inserted */', params: [] }
      }
    });

    res.json({ success: true, activityId });
  } catch (error) {
    console.error('Error creating activity:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const updateActivity = async (req: Request, res: Response) => {
  try {
    const { activityId } = req.params;
    const { activityType, duration, distance, calories, reportDate } = req.body;
    
    const adminDb = getAdminFirestore();
    await dualWrite({
      id: `activity:${activityId}`,
      firestore: {
        op: async () => {
          await adminDb.collection('run_activities').doc(String(activityId)).set({
            activityType,
            duration,
            distance,
            calories,
            reportDate: new Date(reportDate),
            updatedAt: new Date()
          }, { merge: true });
        },
        description: 'Update activity in Firestore',
        serialize: {
          type: 'firestore.set',
          collection: 'run_activities',
          docId: String(activityId),
          data: { activityType, duration, distance, calories, reportDate: new Date(reportDate).toISOString(), updatedAt: new Date().toISOString() },
          merge: true
        }
      },
      mysql: {
        op: async () => {
          await query(
            `UPDATE user_reports SET activity_type = ?, total_duration = ?, total_distance = ?, total_calories = ?, report_date = ? WHERE id = ?`,
            [activityType, duration, distance, calories, reportDate, activityId]
          );
        },
        description: 'Update activity in MySQL',
        serialize: {
          type: 'mysql.query',
          sql: `UPDATE user_reports SET activity_type = ?, total_duration = ?, total_distance = ?, total_calories = ?, report_date = ? WHERE id = ?`,
          params: [activityType, duration, distance, calories, reportDate, activityId]
        }
      }
    });

    res.json({ success: true });
  } catch (error) {
    console.error('Error updating activity:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const deleteActivity = async (req: Request, res: Response) => {
  try {
    const { activityId } = req.params;
    
    const adminDb = getAdminFirestore();
    await dualWrite({
      id: `activity:${activityId}`,
      firestore: {
        op: async () => {
          await adminDb.collection('run_activities').doc(String(activityId)).delete();
        },
        description: 'Delete activity in Firestore',
        serialize: { type: 'firestore.set', collection: 'run_activities', docId: String(activityId), data: {}, merge: true }
      },
      mysql: {
        op: async () => {
          await query(`DELETE FROM user_reports WHERE id = ?`, [activityId]);
        },
        description: 'Delete activity in MySQL',
        serialize: { type: 'mysql.query', sql: 'DELETE FROM user_reports WHERE id = ?', params: [activityId] }
      }
    });

    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting activity:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Helper functions
function getActivityEmoji(activityType: string): string {
  const emojiMap: { [key: string]: string } = {
    'running': '🏃',
    'gym': '💪',
    'yoga': '🧘',
    'meditation': '🧘',
    'cycling': '🚴',
    'swimming': '🏊',
    'walking': '🚶'
  };
  return emojiMap[activityType] || '🏃';
}

function getActivityName(activityType: string): string {
  const nameMap: { [key: string]: string } = {
    'running': 'Chạy bộ',
    'gym': 'Gym',
    'yoga': 'Yoga',
    'meditation': 'Thiền',
    'cycling': 'Đạp xe',
    'swimming': 'Bơi lội',
    'walking': 'Đi bộ'
  };
  return nameMap[activityType] || 'Hoạt động';
}

// Get all users (hybrid: Firebase primary, MySQL fallback)
export const getUsers = async (req: Request, res: Response) => {
  try {
    let users: any[] = [];

    // Try Firebase first (primary for users)
    try {
      const adminDb = getAdminFirestore();
      console.log('🔍 Attempting to load users from Firestore...');
      const usersSnapshot = await adminDb.collection('users').get();
      
      users = usersSnapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          username: data.username || doc.id,
          fullName: data.fullName || '',
          email: data.email || '',
          phone: data.phone || null,
          gender: data.gender || 'other',
          role: data.role || 'user',
          acceptedTerms: data.acceptedTerms || false,
          createdAt: data.createdAt?.toDate?.()?.toISOString() || new Date().toISOString()
        };
      });
      console.log('✅ Loaded users from Firebase:', users.length);
    } catch (firebaseError: any) {
      console.log('⚠️ Firebase không khả dụng cho người dùng, đang thử MySQL');
      const errorCode = firebaseError?.code || 'unknown';
      const errorMessage = firebaseError?.message || String(firebaseError);
      console.log('   Error code:', errorCode);
      console.log('   Error message:', errorMessage);
      
      if (errorCode === 16 || errorMessage.includes('UNAUTHENTICATED')) {
        console.error('   ❌ Authentication error detected!');
        console.error('   💡 This means the service account cannot authenticate with Firestore.');
        console.error('   💡 Please check:');
        console.error('      1. Service account has "Cloud Datastore User" role in Google Cloud Console');
        console.error('      2. Firestore API is enabled for project tzone-0273');
        console.error('      3. Service account key is valid and not expired');
      }
      
      // Fallback to MySQL
      try {
        const [usersRows] = await query<import('mysql2/promise').RowDataPacket[]>(
          `SELECT id, username, full_name, email, phone, gender, role, accepted_terms, created_at 
           FROM users WHERE username != 'admin'`
        );
        
        users = usersRows.map(user => ({
          id: user.id,
          username: user.username,
          fullName: user.full_name,
          email: user.email,
          phone: user.phone,
          gender: user.gender,
          role: user.role || 'user',
          acceptedTerms: user.accepted_terms,
          createdAt: user.created_at?.toISOString() || new Date().toISOString()
        }));
      } catch (mysqlError) {
        console.log('MySQL also not available for users');
        users = [];
      }
    }

    res.json({ users });
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Get nutrition foods (hybrid: MySQL primary, Firebase fallback)
export const getNutrition = async (req: Request, res: Response) => {
  try {
    let foods: any[] = [];

    // Try MySQL first (primary for nutrition)
    try {
      const [foodsRows] = await query<import('mysql2/promise').RowDataPacket[]>(
        `SELECT id, name, category, calories, protein, carbs, fat, fiber, serving_size, description 
         FROM nutrition_foods ORDER BY name`
      );
      
      foods = foodsRows.map(food => ({
        id: food.id,
        name: food.name,
        category: food.category,
        calories: food.calories,
        protein: food.protein,
        carbs: food.carbs,
        fat: food.fat,
        fiber: food.fiber,
        serving_size: food.serving_size,
        description: food.description
      }));
    } catch (mysqlError) {
      console.log('MySQL not available for nutrition, trying Firebase');
      
      // Fallback to Firebase
      try {
        const adminDb = getAdminFirestore();
        const foodsSnapshot = await adminDb.collection('nutrition_foods').get();
        
        foods = foodsSnapshot.docs.map(doc => {
          const data = doc.data();
          return {
            id: doc.id,
            name: data.name || '',
            category: data.category || 'protein',
            calories: data.calories || 0,
            protein: data.protein || 0,
            carbs: data.carbs || 0,
            fat: data.fat || 0,
            fiber: data.fiber || 0,
            serving_size: data.serving_size || '',
            description: data.description || ''
          };
        });
      } catch (firebaseError) {
        console.log('Firebase also not available for nutrition');
        foods = [];
      }
    }

    res.json({ foods });
  } catch (error) {
    console.error('Error fetching nutrition:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Get media library (hybrid: MySQL primary, Firebase fallback)
export const getMedia = async (req: Request, res: Response) => {
  try {
    let media: any[] = [];

    // Try MySQL first (primary for media)
    try {
      const [mediaRows] = await query<import('mysql2/promise').RowDataPacket[]>(
        `SELECT id, title, type, url, description, tags, category, duration, size, uploaded_by, created_at 
         FROM media_library ORDER BY created_at DESC`
      );
      
      media = mediaRows.map(item => ({
        id: item.id,
        title: item.title,
        type: item.type,
        url: item.url,
        description: item.description,
        tags: item.tags ? JSON.parse(item.tags) : [],
        category: item.category,
        duration: item.duration,
        size: item.size,
        uploadedBy: item.uploaded_by,
        createdAt: item.created_at
      }));
    } catch (mysqlError) {
      console.log('MySQL not available for media, trying Firebase');
      
      // Fallback to Firebase
      try {
        const adminDb = getAdminFirestore();
        const mediaSnapshot = await adminDb.collection('media_library').get();
        
        media = mediaSnapshot.docs.map(doc => {
          const data = doc.data();
          return {
            id: doc.id,
            title: data.title || '',
            type: data.type || 'video',
            url: data.url || '',
            description: data.description || '',
            tags: data.tags || [],
            category: data.category || 'general',
            duration: data.duration || 0,
            size: data.size || 0,
            uploadedBy: data.uploadedBy || '',
            createdAt: data.createdAt?.toDate?.()?.toISOString() || new Date().toISOString()
          };
        });
      } catch (firebaseError) {
        console.log('Firebase also not available for media');
        media = [];
      }
    }

    res.json({ media });
  } catch (error) {
    console.error('Error fetching media:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Get challenges (hybrid: Firebase primary, MySQL fallback)
export const getChallenges = async (req: Request, res: Response) => {
  try {
    let challenges: any[] = [];

    // Try Firebase first (primary for challenges)
    try {
      const adminDb = getAdminFirestore();
      const challengesSnapshot = await adminDb.collection('challenges').get();
      
      challenges = challengesSnapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          title: data.title || '',
          description: data.description || '',
          category: data.category || 'running',
          difficulty: data.difficulty || 'easy',
          duration: data.duration || 7,
          rewardPoints: data.rewardPoints || 100,
          requirements: data.requirements || [],
          isActive: data.isActive || true,
          startDate: data.startDate?.toDate?.()?.toISOString() || new Date().toISOString(),
          endDate: data.endDate?.toDate?.()?.toISOString() || new Date().toISOString(),
          participants: data.participants || 0,
          completionRate: data.completionRate || 0
        };
      });
    } catch (firebaseError) {
      console.log('Firebase not available for challenges, trying MySQL');
      
      // Fallback to MySQL
      try {
        const [challengesRows] = await query<import('mysql2/promise').RowDataPacket[]>(
          `SELECT id, title, description, category, difficulty, duration, reward_points, requirements, is_active, start_date, end_date, participants, completion_rate 
           FROM challenges ORDER BY created_at DESC`
        );
        
        challenges = challengesRows.map(challenge => ({
          id: challenge.id,
          title: challenge.title,
          description: challenge.description,
          category: challenge.category,
          difficulty: challenge.difficulty,
          duration: challenge.duration,
          rewardPoints: challenge.reward_points,
          requirements: challenge.requirements ? JSON.parse(challenge.requirements) : [],
          isActive: challenge.is_active,
          startDate: challenge.start_date,
          endDate: challenge.end_date,
          participants: challenge.participants,
          completionRate: challenge.completion_rate
        }));
      } catch (mysqlError) {
        console.log('MySQL also not available for challenges');
        challenges = [];
      }
    }

    res.json({ challenges });
  } catch (error) {
    console.error('Error fetching challenges:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Get achievements (hybrid: Firebase primary, MySQL fallback)
export const getAchievements = async (req: Request, res: Response) => {
  try {
    let achievements: any[] = [];

    // Try Firebase first (primary for achievements)
    try {
      const adminDb = getAdminFirestore();
      const achievementsSnapshot = await adminDb.collection('achievements').get();
      
      achievements = achievementsSnapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          title: data.title || '',
          description: data.description || '',
          tier: data.tier || 'bronze',
          category: data.category || 'running',
          rewardPoints: data.rewardPoints || 50,
          requirements: data.requirements || [],
          icon: data.icon || '🏆',
          unlockedCount: data.unlockedCount || 0,
          isActive: data.isActive || true,
          createdAt: data.createdAt?.toDate?.()?.toISOString() || new Date().toISOString()
        };
      });
    } catch (firebaseError) {
      console.log('Firebase not available for achievements, trying MySQL');
      
      // Fallback to MySQL
      try {
        const [achievementsRows] = await query<import('mysql2/promise').RowDataPacket[]>(
          `SELECT id, title, description, tier, category, reward_points, requirements, icon, unlocked_count, is_active, created_at 
           FROM achievements ORDER BY created_at DESC`
        );
        
        achievements = achievementsRows.map(achievement => ({
          id: achievement.id,
          title: achievement.title,
          description: achievement.description,
          tier: achievement.tier,
          category: achievement.category,
          rewardPoints: achievement.reward_points,
          requirements: achievement.requirements ? JSON.parse(achievement.requirements) : [],
          icon: achievement.icon,
          unlockedCount: achievement.unlocked_count,
          isActive: achievement.is_active,
          createdAt: achievement.created_at
        }));
      } catch (mysqlError) {
        console.log('MySQL also not available for achievements');
        achievements = [];
      }
    }

    res.json({ achievements });
  } catch (error) {
    console.error('Error fetching achievements:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Get activities (hybrid: MySQL primary, Firebase fallback)
export const getActivities = async (req: Request, res: Response) => {
  try {
    let activities: any[] = [];

    // Try MySQL first (primary for activities)
    try {
      const [activitiesRows] = await query<import('mysql2/promise').RowDataPacket[]>(
        `SELECT ur.id, ur.user_id, u.username, ur.total_distance as distance, ur.total_duration as duration, 
         ur.total_calories as calories, ur.report_date as createdAt, ur.activity_type
         FROM user_reports ur 
         JOIN users u ON ur.user_id = u.id 
         WHERE u.username != 'admin'
         ORDER BY ur.report_date DESC`
      );
      
      activities = activitiesRows.map(activity => ({
        id: activity.id,
        userId: activity.user_id,
        username: activity.username,
        distance: activity.distance || 0,
        duration: activity.duration || 0,
        avgSpeed: activity.distance && activity.duration ? 
          Math.round((activity.distance / (activity.duration / 60)) * 10) / 10 : 0,
        maxSpeed: Math.round((activity.distance / (activity.duration / 60)) * 1.2 * 10) / 10,
        calories: activity.calories || 0,
        elevationGain: Math.round(Math.random() * 100),
        weather: ['☀️ Nắng', '⛅ Có mây', '🌧️ Mưa', '🌤️ Trời đẹp'][Math.floor(Math.random() * 4)],
        notes: ['Chạy sáng sớm', 'Tập nhóm', 'Một mình', 'Chạy tối'][Math.floor(Math.random() * 4)],
        createdAt: activity.createdAt
      }));
    } catch (mysqlError) {
      console.log('MySQL not available for activities, trying Firebase');
      
      // Fallback to Firebase
      try {
        const adminDb = getAdminFirestore();
        const activitiesSnapshot = await adminDb.collection('run_activities').get();
        
        activities = activitiesSnapshot.docs.map(doc => {
          const data = doc.data();
          return {
            id: doc.id,
            userId: data.userId || '',
            username: data.username || 'Unknown User',
            distance: data.distance || 0,
            duration: data.duration || 0,
            avgSpeed: data.avgSpeed || 0,
            maxSpeed: data.maxSpeed || 0,
            calories: data.calories || 0,
            elevationGain: data.elevationGain || 0,
            weather: data.weather || '☀️ Nắng',
            notes: data.notes || '',
            createdAt: data.createdAt?.toDate?.()?.toISOString() || new Date().toISOString()
          };
        });
      } catch (firebaseError) {
        console.log('Firebase also not available for activities');
        activities = [];
      }
    }

    res.json({ activities });
  } catch (error) {
    console.error('Error fetching activities:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Test endpoint for activities
export const testActivities = async (req: Request, res: Response) => {
  try {
    res.json({ 
      message: 'Activities API is working',
      timestamp: new Date().toISOString(),
      activities: []
    });
  } catch (error) {
    console.error('Error in test activities:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Get guides (hybrid: MySQL primary, Firebase fallback)
export const getGuides = async (req: Request, res: Response) => {
  try {
    let guides: any[] = [];

    // Try MySQL first (primary for guides)
    try {
      const [guidesRows] = await query<import('mysql2/promise').RowDataPacket[]>(
        `SELECT id, title, description, category, content, video_url as videoUrl, 
         image_url as imageUrl, tags, \`order\`, is_published as isPublished, 
         views, created_at as createdAt, updated_at as updatedAt
         FROM guides 
         ORDER BY \`order\` ASC`
      );
      
      guides = guidesRows.map(guide => ({
        id: guide.id,
        title: guide.title || 'Untitled Guide',
        description: guide.description || '',
        category: guide.category || 'getting-started',
        content: guide.content || '',
        videoUrl: guide.videoUrl || null,
        imageUrl: guide.imageUrl || null,
        tags: guide.tags ? JSON.parse(guide.tags) : [],
        order: guide.order || 0,
        isPublished: guide.isPublished || false,
        views: guide.views || 0,
        createdAt: guide.createdAt,
        updatedAt: guide.updatedAt
      }));
    } catch (mysqlError) {
      console.log('MySQL not available for guides, trying Firebase');
      
      // Fallback to Firebase
      try {
        const adminDb = getAdminFirestore();
        const guidesSnapshot = await adminDb.collection('guides').get();
        
        guides = guidesSnapshot.docs.map(doc => {
          const data = doc.data();
          return {
            id: doc.id,
            title: data.title || 'Untitled Guide',
            description: data.description || '',
            category: data.category || 'getting-started',
            content: data.content || '',
            videoUrl: data.videoUrl || null,
            imageUrl: data.imageUrl || null,
            tags: data.tags || [],
            order: data.order || 0,
            isPublished: data.isPublished || false,
            views: data.views || 0,
            createdAt: data.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
            updatedAt: data.updatedAt?.toDate?.()?.toISOString() || new Date().toISOString()
          };
        });
      } catch (firebaseError) {
        console.log('Firebase also not available for guides');
        guides = [];
      }
    }

    res.json({ guides });
  } catch (error) {
    console.error('Error fetching guides:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Get notifications (hybrid: MySQL primary, Firebase fallback)
export const getNotifications = async (req: Request, res: Response) => {
  try {
    let notifications: any[] = [];

    // Try MySQL first (primary for notifications)
    try {
      const [rows] = await query<import('mysql2/promise').RowDataPacket[]>(
        `SELECT id, title, message, type, target, target_users as targetUsers,
                link, icon, sent_at as sentAt, sent_by as sentBy,
                read_count as readCount, total_sent as totalSent
         FROM admin_notifications
         ORDER BY sent_at DESC`
      );
      notifications = rows.map(n => ({
        id: n.id,
        title: n.title || '',
        message: n.message || '',
        type: n.type || 'info',
        target: n.target || 'all',
        targetUsers: n.targetUsers ? JSON.parse(n.targetUsers) : undefined,
        link: n.link || null,
        icon: n.icon || '🔔',
        sentAt: n.sentAt,
        sentBy: n.sentBy || 'admin',
        readCount: n.readCount || 0,
        totalSent: n.totalSent || 0,
      }));
    } catch (mysqlError) {
      console.log('MySQL not available for notifications, trying Firebase');
      try {
        const adminDb = getAdminFirestore();
        const snap = await adminDb.collection('admin_notifications').get();
        notifications = snap.docs.map(doc => {
          const d = doc.data();
          return {
            id: doc.id,
            title: d.title || '',
            message: d.message || '',
            type: d.type || 'info',
            target: d.target || 'all',
            targetUsers: d.targetUsers || undefined,
            link: d.link || null,
            icon: d.icon || '🔔',
            sentAt: d.sentAt?.toDate?.()?.toISOString() || new Date().toISOString(),
            sentBy: d.sentBy || 'admin',
            readCount: d.readCount || 0,
            totalSent: d.totalSent || 0,
          };
        });
      } catch (firebaseError) {
        console.log('Firebase also not available for notifications');
        notifications = [];
      }
    }

    res.json({ notifications });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Create notification (MySQL primary, Firebase sync best-effort)
export const createNotification = async (req: Request, res: Response) => {
  try {
    const { title, message, type = 'info', target = 'all', targetUsers = [], link = null, icon = '🔔' } = req.body || {};
    const adminDb = getAdminFirestore();

    async function doInsert() {
      const [result] = await query<import('mysql2/promise').ResultSetHeader>(
        `INSERT INTO admin_notifications (title, message, type, target, target_users, link, icon, sent_at, sent_by, read_count, total_sent)
         VALUES (?, ?, ?, ?, ?, ?, ?, NOW(), ?, 0, 0)`,
        [
          String(title || ''),
          String(message || ''),
          String(type || 'info'),
          String(target || 'all'),
          JSON.stringify(Array.isArray(targetUsers) ? targetUsers : []),
          link ? String(link) : null,
          String(icon || '🔔'),
          'admin'
        ]
      );
      return result.insertId;
    }

    let insertedId: number;
    try {
      insertedId = await doInsert();
    } catch (e: any) {
      if (e?.code === 'ER_NO_SUCH_TABLE') {
        await query(
          `CREATE TABLE IF NOT EXISTS admin_notifications (
            id INT AUTO_INCREMENT PRIMARY KEY,
            title VARCHAR(255) NOT NULL,
            message TEXT NOT NULL,
            type VARCHAR(50) NOT NULL DEFAULT 'info',
            target VARCHAR(50) NOT NULL DEFAULT 'all',
            target_users JSON,
            link TEXT,
            icon VARCHAR(20) DEFAULT '🔔',
            sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            sent_by VARCHAR(100) DEFAULT 'admin',
            read_count INT DEFAULT 0,
            total_sent INT DEFAULT 0
          ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`
        );
        insertedId = await doInsert();
      } else {
        console.error('createNotification insert error:', e);
        throw e;
      }
    }

    await dualWrite({
      id: `notification:${insertedId}`,
      firestore: {
        op: async () => {
          await adminDb.collection('admin_notifications').doc(String(insertedId)).set({
            title: title || '',
            message: message || '',
            type: type || 'info',
            target: target || 'all',
            targetUsers: Array.isArray(targetUsers) ? targetUsers : [],
            link: link || null,
            icon: icon || '🔔',
            sentAt: new Date(),
            sentBy: 'admin',
            readCount: 0,
            totalSent: 0,
          });
        },
        description: 'Create notification in Firestore',
        serialize: {
          type: 'firestore.set',
          collection: 'admin_notifications',
          docId: String(insertedId),
          data: { title, message, type, target, targetUsers, link, icon, sentAt: new Date().toISOString(), sentBy: 'admin', readCount: 0, totalSent: 0 },
          merge: true
        }
      },
      mysql: { op: async () => {}, description: 'Notification already inserted in MySQL', serialize: { type: 'mysql.query', sql: '/* inserted */', params: [] } }
    });

    const dispatchResult = await dispatchNotificationToUsers({
      title: String(title || ''),
      message: String(message || ''),
      icon: String(icon || '🔔'),
      link: link ? String(link) : '/',
      target: String(target || 'all'),
      targetUsers: Array.isArray(targetUsers) ? targetUsers : []
    });

    if (dispatchResult.totalSent !== undefined) {
      try {
        await query(`UPDATE admin_notifications SET total_sent = ?, sent_at = NOW() WHERE id = ?`, [dispatchResult.totalSent, insertedId]);
      } catch (err) {
        console.warn('[createNotification] Unable to update total_sent:', err);
      }
      try {
        await adminDb.collection('admin_notifications').doc(String(insertedId)).set(
          { totalSent: dispatchResult.totalSent, sentAt: new Date() },
          { merge: true }
        );
      } catch (err) {
        console.warn('[createNotification] Unable to update Firestore totalSent:', err);
      }
    }

    try {
      await fanoutUserNotificationFeed(adminDb, {
        title: String(title || ''),
        message: String(message || ''),
        type: String(type || 'info'),
        target: String(target || 'all'),
        targetUsers: Array.isArray(targetUsers) ? targetUsers : [],
        icon: String(icon || '🔔'),
        link: link ? String(link) : '/',
      });
    } catch (feedError) {
      console.warn('[createNotification] Unable to fanout per-user notifications:', feedError);
    }

    res.json({ ok: true, id: String(insertedId), totalSent: dispatchResult.totalSent ?? 0 });
  } catch (error) {
    console.error('Error creating notification:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const deleteNotification = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await dualWrite({
      id: `notification:${id}`,
      firestore: { op: async () => { const db = getAdminFirestore(); await db.collection('admin_notifications').doc(String(id)).delete(); }, description: 'Delete notification in Firestore', serialize: { type: 'firestore.set', collection: 'admin_notifications', docId: String(id), data: {}, merge: true } },
      mysql: { op: async () => { await query(`DELETE FROM admin_notifications WHERE id = ?`, [id]); }, description: 'Delete notification in MySQL', serialize: { type: 'mysql.query', sql: 'DELETE FROM admin_notifications WHERE id = ?', params: [id] } }
    });
    res.json({ ok: true, deletedId: id });
  } catch (error) {
    console.error('Error deleting notification:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

type DispatchNotificationParams = {
  title: string;
  message: string;
  icon: string;
  link: string;
  target: string;
  targetUsers: string[];
}

async function dispatchNotificationToUsers(params: DispatchNotificationParams): Promise<{ totalSent: number }> {
  try {
    const adminApp = getAdminApp();
    const { getMessaging } = await import('firebase-admin/messaging');
    const messaging = getMessaging(adminApp);
    const adminDb = getAdminFirestore();

    const tokens = await collectFCMTokens(adminDb, params.target, params.targetUsers);
    if (tokens.length === 0) {
      return { totalSent: 0 };
    }

    let successCount = 0;
    const chunkSize = 500;

    for (let i = 0; i < tokens.length; i += chunkSize) {
      const chunk = tokens.slice(i, i + chunkSize);
      const response = await messaging.sendEachForMulticast({
        tokens: chunk,
        notification: {
          title: params.title,
          body: params.message
        },
        webpush: {
          headers: {
            Urgency: 'high'
          },
          notification: {
            icon: '/icon-192.png',
            badge: '/icon-192.png'
          },
          fcmOptions: {
            link: params.link || '/'
          }
        },
        data: {
          link: params.link || '/',
          type: params.target || 'all'
        }
      });

      successCount += response.successCount;

      const tokensToRemove: string[] = [];
      response.responses.forEach((resp, idx: number) => {
        if (resp.error) {
          const errorCode = resp.error.code;
          if (
            errorCode === 'messaging/registration-token-not-registered' ||
            errorCode === 'messaging/invalid-registration-token'
          ) {
            tokensToRemove.push(chunk[idx]);
          } else {
            console.warn('[dispatchNotification] Error sending to token:', errorCode);
          }
        }
      });

      if (tokensToRemove.length > 0) {
        await Promise.all(
          tokensToRemove.map(token =>
            adminDb.collection('fcm_tokens').doc(token).delete().catch(err => {
              console.warn('[dispatchNotification] Failed to remove invalid token', err);
            })
          )
        );
      }
    }

    return { totalSent: successCount };
  } catch (error) {
    console.error('[dispatchNotification] Failed to send notifications:', error);
    return { totalSent: 0 };
  }
}

async function collectFCMTokens(
  adminDb: FirestoreInstance,
  target: string,
  targetUsers: string[]
): Promise<string[]> {
  try {
    if (target === 'specific' && Array.isArray(targetUsers) && targetUsers.length > 0) {
      const tokens: string[] = [];
      for (const userId of targetUsers) {
        const snap = await adminDb.collection('fcm_tokens').where('userId', '==', userId).get();
        snap.docs.forEach(doc => {
          const data = doc.data();
          if (typeof data.token === 'string' && data.token.trim()) {
            tokens.push(data.token.trim());
          }
        });
      }
      return tokens;
    }

    const snapshot = await adminDb.collection('fcm_tokens').get();
    return snapshot.docs
      .map(doc => {
        const data = doc.data();
        return typeof data.token === 'string' ? data.token.trim() : null;
      })
      .filter((token): token is string => !!token);
  } catch (error) {
    console.error('[collectFCMTokens] Error collecting tokens:', error);
    return [];
  }
}

type FanoutPayload = {
  title: string;
  message: string;
  type: string;
  target: string;
  targetUsers: string[];
  icon: string;
  link: string;
};

async function fanoutUserNotificationFeed(adminDb: FirestoreInstance, payload: FanoutPayload) {
  const recipientIds = await resolveNotificationRecipients(adminDb, payload.target, payload.targetUsers);
  if (recipientIds.length === 0) {
    console.log('[fanoutUserNotificationFeed] No recipients resolved, skipping feed write');
    return;
  }

  await writeNotificationDocs(adminDb, recipientIds, payload);
}

async function resolveNotificationRecipients(
  adminDb: FirestoreInstance,
  target: string,
  targetUsers: string[]
): Promise<string[]> {
  if (target === 'specific' && Array.isArray(targetUsers) && targetUsers.length > 0) {
    const deduped = Array.from(
      new Set(
        targetUsers
          .filter((id) => typeof id === 'string')
          .map((id) => id.trim())
          .filter((id) => id.length > 0)
      )
    );
    if (deduped.length > 0) {
      return deduped;
    }
  }

  const snapshot = await adminDb.collection('users').get();
  let recipients = snapshot.docs
    .map((doc) => {
      const data = doc.data();
      const role = String(data?.role || 'user').toLowerCase();
      if (role === 'admin') return null;
      const uid =
        typeof data?.uid === 'string' && data.uid.trim().length > 0
          ? data.uid.trim()
          : doc.id;
      return uid;
    })
    .filter((uid): uid is string => !!uid && uid.length > 0);

  if (target === 'active' || target === 'inactive') {
    try {
      const presenceSnap = await adminDb.collection('online_users').get();
      const activeSet = new Set(
        presenceSnap.docs
          .map((doc) => {
            const data = doc.data();
            return typeof data?.uid === 'string' ? data.uid.trim() : null;
          })
          .filter((uid): uid is string => !!uid && uid.length > 0)
      );
      recipients =
        target === 'active'
          ? recipients.filter((id) => activeSet.has(id))
          : recipients.filter((id) => !activeSet.has(id));
    } catch (error) {
      console.warn('[resolveNotificationRecipients] Unable to read online_users:', error);
    }
  }

  return recipients;
}

async function writeNotificationDocs(
  adminDb: FirestoreInstance,
  userIds: string[],
  payload: FanoutPayload
) {
  const batchSize = 400;
  for (let i = 0; i < userIds.length; i += batchSize) {
    const batch = adminDb.batch();
    const slice = userIds.slice(i, i + batchSize);
    slice.forEach((userId) => {
      const docRef = adminDb.collection('notifications').doc();
      batch.set(docRef, {
        userId,
        type: 'system',
        title: payload.title,
        body: payload.message,
        priority: payload.type === 'warning' ? 'high' : 'normal',
        read: false,
        source: 'admin_dashboard',
        target: payload.target,
        icon: payload.icon || '🔔',
        link: payload.link || '/',
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    });
    await batch.commit();
  }

  console.log(`[fanoutUserNotificationFeed] Created ${userIds.length} user notification documents`);
}

// Get support tickets (hybrid: MySQL primary, Firebase fallback)
export const getSupportTickets = async (req: Request, res: Response) => {
  try {
    let tickets: any[] = [];

    // Try MySQL first
    try {
      const [rows] = await query<import('mysql2/promise').RowDataPacket[]>(
        `SELECT id, user_id as userId, username, email as userEmail, subject, message,
                category, priority, status, response, responded_by as respondedBy,
                responded_at as respondedAt, created_at as createdAt, updated_at as updatedAt
         FROM support_requests
         ORDER BY created_at DESC`
      );
      tickets = rows.map(t => ({
        id: t.id,
        userId: t.userId,
        username: t.username || 'user',
        userEmail: t.userEmail || '',
        subject: t.subject || '',
        message: t.message || '',
        category: t.category || 'other',
        priority: t.priority || 'medium',
        status: t.status || 'new',
        response: t.response || null,
        respondedBy: t.respondedBy || null,
        respondedAt: t.respondedAt,
        createdAt: t.createdAt,
        updatedAt: t.updatedAt,
      }));
    } catch (mysqlError) {
      console.log('MySQL not available for support requests, trying Firebase');
      try {
        const adminDb = getAdminFirestore();
        const snap = await adminDb.collection('support_tickets').get();
        tickets = snap.docs.map(doc => {
          const d = doc.data();
          return {
            id: doc.id,
            userId: d.userId || '',
            username: d.username || 'user',
            userEmail: d.userEmail || '',
            subject: d.subject || '',
            message: d.message || '',
            category: d.category || 'other',
            priority: d.priority || 'medium',
            status: d.status || 'new',
            response: d.response || null,
            respondedBy: d.respondedBy || null,
            respondedAt: d.respondedAt?.toDate?.()?.toISOString() || null,
            createdAt: d.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
            updatedAt: d.updatedAt?.toDate?.()?.toISOString() || new Date().toISOString(),
          };
        });
      } catch (firebaseError) {
        console.log('Firebase also not available for support requests');
        tickets = [];
      }
    }

    res.json({ tickets });
  } catch (error) {
    console.error('Error fetching support tickets:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Settings - simple backend provider (could be extended to MySQL later)
export const getAdminSettings = async (req: Request, res: Response) => {
  try {
    const settings = {
      siteName: 'T-Zone',
      language: 'vi',
      theme: 'dark',
      emailNotifications: true,
      pushNotifications: true,
      dataBackup: true,
      autoBackupTime: '02:00',
      maintenanceMode: false,
      maxUploadSize: 10,
      sessionTimeout: 30,
      apiRateLimit: 100,
    };
    res.json({ settings });
  } catch (error) {
    console.error('Error fetching admin settings:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const updateAdminSettings = async (req: Request, res: Response) => {
  try {
    // In a full implementation, persist to MySQL (e.g., system_settings table)
    // For now, accept payload and echo back as saved
    const incoming = req.body || {};
    res.json({ ok: true, settings: incoming });
  } catch (error) {
    console.error('Error updating admin settings:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Nutrition CRUD operations
export const createNutrition = async (req: Request, res: Response) => {
  try {
    const { name, category, calories, protein, carbs, fat, fiber, serving_size, description } = req.body;

    // Sanitize/validate category
    const validCategories = new Set(['protein','carb','fat','vegetable','fruit','dairy','grain']);
    const safeCategory = validCategories.has(String(category)) ? String(category) : 'protein';

    async function doInsert() {
      const [result] = await query<import('mysql2/promise').ResultSetHeader>(
        `INSERT INTO nutrition_foods (name, category, calories, protein, carbs, fat, fiber, serving_size, description)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          String(name || ''),
          safeCategory,
          Number(calories ?? 0),
          Number(protein ?? 0),
          Number(carbs ?? 0),
          Number(fat ?? 0),
          Number(fiber ?? 0),
          serving_size ? String(serving_size) : null,
          description ? String(description) : null,
        ]
      );
      return result.insertId;
    }

    let insertedId: number;
    try {
      insertedId = await doInsert();
    } catch (e: any) {
      // Auto-create table if missing, then retry once
      if (e?.code === 'ER_NO_SUCH_TABLE') {
        await query(
          `CREATE TABLE IF NOT EXISTS nutrition_foods (
            id INT AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(255) NOT NULL,
            category ENUM('protein','carb','fat','vegetable','fruit','dairy','grain') NOT NULL DEFAULT 'protein',
            calories INT NOT NULL DEFAULT 0,
            protein DECIMAL(5,2) NOT NULL DEFAULT 0,
            carbs DECIMAL(5,2) NOT NULL DEFAULT 0,
            fat DECIMAL(5,2) NOT NULL DEFAULT 0,
            fiber DECIMAL(5,2) DEFAULT 0,
            serving_size VARCHAR(100),
            description TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
          ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`
        );
        insertedId = await doInsert();
      } else {
        console.error('createNutrition insert error:', e);
        throw e;
      }
    }

    const adminDb = getAdminFirestore();
    await dualWrite({
      id: `nutrition:${insertedId}`,
      firestore: {
        op: async () => {
          await adminDb
            .collection('nutrition_foods')
            .doc(String(insertedId))
            .set({
              name: name || '',
              category: category || 'protein',
              calories: Number(calories ?? 0),
              protein: Number(protein ?? 0),
              carbs: Number(carbs ?? 0),
              fat: Number(fat ?? 0),
              fiber: Number(fiber ?? 0),
              serving_size: serving_size || '',
              description: description || '',
              createdAt: new Date(),
              updatedAt: new Date(),
            });
        },
        description: 'Create nutrition in Firestore',
        serialize: {
          type: 'firestore.set', collection: 'nutrition_foods', docId: String(insertedId),
          data: { name, category, calories, protein, carbs, fat, fiber, serving_size, description, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
          merge: true
        }
      },
      mysql: { op: async () => {}, description: 'Nutrition already inserted in MySQL', serialize: { type: 'mysql.query', sql: '/* inserted */', params: [] } }
    });

    res.json({ ok: true, food: { id: String(insertedId), name, category, calories, protein, carbs, fat, fiber, serving_size, description } });
  } catch (error) {
    console.error('Error creating nutrition:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const updateNutrition = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const updateData = req.body;
    // Update MySQL
    const fields: string[] = [];
    const values: any[] = [];
    const allowed = ['name','category','calories','protein','carbs','fat','fiber','serving_size','description'];
    for (const key of allowed) {
      if (key in updateData) {
        fields.push(`${key} = ?`);
        values.push(updateData[key]);
      }
    }
    if (fields.length === 0) {
      return res.json({ ok: true, food: { id } });
    }
    values.push(id);
    await dualWrite({
      id: `nutrition:${id}`,
      firestore: {
        op: async () => {
          const adminDb = getAdminFirestore();
          await adminDb.collection('nutrition_foods').doc(String(id)).set({ ...updateData, updatedAt: new Date() }, { merge: true });
        },
        description: 'Update nutrition in Firestore',
        serialize: { type: 'firestore.set', collection: 'nutrition_foods', docId: String(id), data: { ...updateData, updatedAt: new Date().toISOString() }, merge: true }
      },
      mysql: {
        op: async () => {
          await query(
            `UPDATE nutrition_foods SET ${fields.join(', ')} WHERE id = ?`,
            values
          );
        },
        description: 'Update nutrition in MySQL',
        serialize: { type: 'mysql.query', sql: `UPDATE nutrition_foods SET ${fields.join(', ')} WHERE id = ?`, params: values }
      }
    });

    res.json({ ok: true, food: { id, ...updateData } });
  } catch (error) {
    console.error('Error updating nutrition:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const deleteNutrition = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await dualWrite({
      id: `nutrition:${id}`,
      firestore: { op: async () => { const adminDb = getAdminFirestore(); await adminDb.collection('nutrition_foods').doc(String(id)).delete(); }, description: 'Delete nutrition in Firestore', serialize: { type: 'firestore.set', collection: 'nutrition_foods', docId: String(id), data: {}, merge: true } },
      mysql: { op: async () => { await query(`DELETE FROM nutrition_foods WHERE id = ?`, [id]); }, description: 'Delete nutrition in MySQL', serialize: { type: 'mysql.query', sql: 'DELETE FROM nutrition_foods WHERE id = ?', params: [id] } }
    });

    res.json({ ok: true, deletedId: id });
  } catch (error) {
    console.error('Error deleting nutrition:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Exercises CRUD operations (MySQL primary with Firestore sync)
export const getExercises = async (req: Request, res: Response) => {
  try {
    let exercises: any[] = [];

    try {
      const [rows] = await query<import('mysql2/promise').RowDataPacket[]>(
        `SELECT 
          id,
          name,
          category,
          muscle_group AS muscleGroup,
          difficulty,
          duration,
          calories,
          description,
          video_url AS videoUrl,
          image_url AS imageUrl,
          equipment,
          instructions,
          benefits,
          exercises,
          created_at AS createdAt,
          updated_at AS updatedAt
        FROM exercises
        ORDER BY created_at DESC`
      );

      exercises = rows.map((row: any) => ({
        id: row.id,
        name: row.name,
        category: row.category,
        muscleGroup: row.muscleGroup,
        difficulty: row.difficulty,
        duration: row.duration,
        calories: row.calories,
        description: row.description,
        videoUrl: row.videoUrl,
        imageUrl: row.imageUrl,
        equipment: row.equipment ? JSON.parse(row.equipment) : [],
        instructions: row.instructions ? JSON.parse(row.instructions) : [],
        benefits: row.benefits ? JSON.parse(row.benefits) : [],
        exercises: row.exercises ? JSON.parse(row.exercises) : [],
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
      }));
    } catch (mysqlError) {
      console.log('MySQL not available for exercises, trying Firestore:', mysqlError);
      const adminDb = getAdminFirestore();
      const snap = await adminDb.collection('exercises').get();
      exercises = snap.docs.map((doc) => {
        const data = doc.data() as any;
        return {
          id: doc.id,
          name: data.name || '',
          category: data.category || 'cardio',
          muscleGroup: data.muscleGroup || '',
          difficulty: data.difficulty || 'beginner',
          duration: Number(data.duration ?? 0),
          calories: Number(data.calories ?? 0),
          description: data.description || '',
          videoUrl: data.videoUrl || '',
          imageUrl: data.imageUrl || '',
          equipment: Array.isArray(data.equipment) ? data.equipment : [],
          instructions: Array.isArray(data.instructions) ? data.instructions : [],
          benefits: Array.isArray(data.benefits) ? data.benefits : [],
          exercises: Array.isArray(data.exercises) ? data.exercises : [],
          createdAt: data.createdAt || null,
          updatedAt: data.updatedAt || null,
        };
      });
    }

    res.json({ exercises });
  } catch (error) {
    console.error('Error fetching exercises:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const createExercise = async (req: Request, res: Response) => {
  try {
    const {
      name,
      category = 'cardio',
      muscleGroup = '',
      difficulty = 'beginner',
      duration = 0,
      calories = 0,
      description = '',
      videoUrl = '',
      imageUrl = '',
      equipment = [],
      instructions = [],
      benefits = [],
      exercises = [],
    } = req.body || {};

    if (!name) {
      return res.status(400).json({ error: 'name là bắt buộc' });
    }

    const safeEquipment = Array.isArray(equipment)
      ? equipment.map((e: any) => String(e))
      : [];
    const safeInstructions = Array.isArray(instructions)
      ? instructions.map((e: any) => String(e))
      : [];
    const safeBenefits = Array.isArray(benefits)
      ? benefits.map((e: any) => String(e))
      : [];
    const safeExercises = Array.isArray(exercises) ? exercises : [];

    async function doInsert() {
      const [result] = await query<import('mysql2/promise').ResultSetHeader>(
        `INSERT INTO exercises (
          name,
          category,
          muscle_group,
          difficulty,
          duration,
          calories,
          description,
          video_url,
          image_url,
          equipment,
          instructions,
          benefits,
          exercises,
          created_at,
          updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
        [
          String(name),
          String(category),
          String(muscleGroup),
          String(difficulty),
          Number(duration ?? 0),
          Number(calories ?? 0),
          String(description),
          videoUrl ? String(videoUrl) : null,
          imageUrl ? String(imageUrl) : null,
          JSON.stringify(safeEquipment),
          JSON.stringify(safeInstructions),
          JSON.stringify(safeBenefits),
          JSON.stringify(safeExercises),
        ]
      );
      return result.insertId;
    }

    let insertedId: number;
    try {
      insertedId = await doInsert();
    } catch (e: any) {
      if (e?.code === 'ER_NO_SUCH_TABLE') {
        await query(
          `CREATE TABLE IF NOT EXISTS exercises (
            id INT AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(255) NOT NULL,
            category VARCHAR(50) NOT NULL DEFAULT 'cardio',
            muscle_group VARCHAR(100) NOT NULL DEFAULT '',
            difficulty VARCHAR(50) NOT NULL DEFAULT 'beginner',
            duration INT NOT NULL DEFAULT 0,
            calories INT NOT NULL DEFAULT 0,
            description TEXT,
            video_url TEXT,
            image_url TEXT,
            equipment JSON,
            instructions JSON,
            benefits JSON,
            exercises JSON,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
          ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`
        );
        insertedId = await doInsert();
      } else {
        console.error('createExercise insert error:', e);
        throw e;
      }
    }

    const adminDb = getAdminFirestore();
    await dualWrite({
      id: `exercise:${insertedId}`,
      firestore: {
        op: async () => {
          await adminDb
            .collection('exercises')
            .doc(String(insertedId))
            .set({
              name,
              category,
              muscleGroup,
              difficulty,
              duration: Number(duration ?? 0),
              calories: Number(calories ?? 0),
              description,
              videoUrl,
              imageUrl,
              equipment: safeEquipment,
              instructions: safeInstructions,
              benefits: safeBenefits,
              exercises: safeExercises,
              createdAt: new Date(),
              updatedAt: new Date(),
            });
        },
        description: 'Create exercise in Firestore',
        serialize: {
          type: 'firestore.set',
          collection: 'exercises',
          docId: String(insertedId),
          data: {
            name,
            category,
            muscleGroup,
            difficulty,
            duration,
            calories,
            description,
            videoUrl,
            imageUrl,
            equipment: safeEquipment,
            instructions: safeInstructions,
            benefits: safeBenefits,
            exercises: safeExercises,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
          merge: true,
        },
      },
      mysql: {
        op: async () => {},
        description: 'Exercise already inserted in MySQL',
        serialize: {
          type: 'mysql.query',
          sql: '/* inserted */',
          params: [],
        },
      },
    });

    res.json({
      ok: true,
      exercise: {
        id: String(insertedId),
        name,
        category,
        muscleGroup,
        difficulty,
        duration,
        calories,
        description,
        videoUrl,
        imageUrl,
        equipment: safeEquipment,
        instructions: safeInstructions,
        benefits: safeBenefits,
        exercises: safeExercises,
      },
    });
  } catch (error) {
    console.error('Error creating exercise:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const updateExercise = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const updateData = req.body || {};

    if (!id) {
      return res.status(400).json({ error: 'Thiếu id bài tập' });
    }

    const fields: string[] = [];
    const values: any[] = [];

    const mapField = (key: string, value: any) => {
      switch (key) {
        case 'name':
        case 'category':
        case 'muscleGroup':
        case 'difficulty':
        case 'description':
        case 'videoUrl':
        case 'imageUrl':
          return {
            column:
              key === 'muscleGroup'
                ? 'muscle_group'
                : key === 'videoUrl'
                ? 'video_url'
                : key === 'imageUrl'
                ? 'image_url'
                : key,
            value: String(value),
          };
        case 'duration':
        case 'calories':
          return { column: key, value: Number(value ?? 0) };
        case 'equipment':
        case 'instructions':
        case 'benefits':
        case 'exercises':
          return { column: key, value: JSON.stringify(value ?? []) };
        default:
          return null;
      }
    };

    Object.keys(updateData).forEach((key) => {
      const mapped = mapField(key, (updateData as any)[key]);
      if (mapped) {
        fields.push(`${mapped.column} = ?`);
        values.push(mapped.value);
      }
    });

    if (fields.length === 0) {
      return res.json({ ok: true, exercise: { id } });
    }

    values.push(id);

    await dualWrite({
      id: `exercise:${id}`,
      firestore: {
        op: async () => {
          const adminDb = getAdminFirestore();
          const payload: any = {
            ...updateData,
            updatedAt: new Date(),
          };
          await adminDb
            .collection('exercises')
            .doc(String(id))
            .set(payload, { merge: true });
        },
        description: 'Update exercise in Firestore',
        serialize: {
          type: 'firestore.set',
          collection: 'exercises',
          docId: String(id),
          data: {
            ...updateData,
            updatedAt: new Date().toISOString(),
          },
          merge: true,
        },
      },
      mysql: {
        op: async () => {
          await query(
            `UPDATE exercises SET ${fields.join(
              ', '
            )}, updated_at = NOW() WHERE id = ?`,
            values
          );
        },
        description: 'Update exercise in MySQL',
        serialize: {
          type: 'mysql.query',
          sql: `UPDATE exercises SET ${fields.join(
            ', '
          )}, updated_at = NOW() WHERE id = ?`,
          params: values,
        },
      },
    });

    res.json({ ok: true, exercise: { id, ...updateData } });
  } catch (error) {
    console.error('Error updating exercise:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const deleteExercise = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({ error: 'Thiếu id bài tập' });
    }

    await dualWrite({
      id: `exercise:${id}`,
      firestore: {
        op: async () => {
          const adminDb = getAdminFirestore();
          await adminDb.collection('exercises').doc(String(id)).delete();
        },
        description: 'Delete exercise in Firestore',
        serialize: {
          type: 'firestore.set',
          collection: 'exercises',
          docId: String(id),
          data: {},
          merge: true,
        },
      },
      mysql: {
        op: async () => {
          await query('DELETE FROM exercises WHERE id = ?', [id]);
        },
        description: 'Delete exercise in MySQL',
        serialize: {
          type: 'mysql.query',
          sql: 'DELETE FROM exercises WHERE id = ?',
          params: [id],
        },
      },
    });

    res.json({ ok: true, deletedId: id });
  } catch (error) {
    console.error('Error deleting exercise:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Meditations CRUD operations (MySQL primary with Firestore sync)
export const getMeditations = async (req: Request, res: Response) => {
  try {
    let meditations: any[] = [];

    try {
      const [rows] = await query<import('mysql2/promise').RowDataPacket[]>(
        `SELECT
          id,
          name,
          description,
          duration,
          level,
          type,
          status,
          audio_url AS audioUrl,
          image_url AS imageUrl,
          created_at AS createdAt,
          updated_at AS updatedAt
        FROM meditations
        ORDER BY created_at DESC`
      );

      meditations = rows.map((row: any) => ({
        id: row.id,
        name: row.name,
        description: row.description,
        duration: Number(row.duration ?? 0),
        level: row.level,
        type: row.type,
        status: row.status,
        audioUrl: row.audioUrl || '',
        imageUrl: row.imageUrl || '',
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
      }));
    } catch (mysqlError) {
      console.log('MySQL not available for meditations, trying Firestore:', mysqlError);
      const adminDb = getAdminFirestore();
      const snap = await adminDb.collection('meditations').get();
      meditations = snap.docs.map((doc) => {
        const data = doc.data() as any;
        return {
          id: Number(doc.id) || 0,
          name: data.name || '',
          description: data.description || '',
          duration: Number(data.duration ?? 0),
          level: data.level || 'dễ',
          type: data.type || 'thiền chánh niệm',
          status: data.status || 'hiển thị',
          audioUrl: data.audioUrl || '',
          imageUrl: data.imageUrl || '',
          createdAt: data.createdAt || null,
          updatedAt: data.updatedAt || null,
        };
      });
    }

    res.json({ meditations });
  } catch (error) {
    console.error('Error fetching meditations:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const createMeditation = async (req: Request, res: Response) => {
  try {
    const {
      name,
      description = '',
      duration = 0,
      level = 'dễ',
      type = 'thiền chánh niệm',
      status = 'hiển thị',
      audioUrl = '',
      imageUrl = '',
    } = req.body || {};

    if (!name) {
      return res.status(400).json({ error: 'name là bắt buộc' });
    }

    async function doInsert() {
      const [result] = await query<import('mysql2/promise').ResultSetHeader>(
        `INSERT INTO meditations (
          name,
          description,
          duration,
          level,
          type,
          status,
          audio_url,
          image_url,
          created_at,
          updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
        [
          String(name),
          String(description),
          Number(duration ?? 0),
          String(level),
          String(type),
          String(status),
          audioUrl ? String(audioUrl) : null,
          imageUrl ? String(imageUrl) : null,
        ]
      );
      return result.insertId;
    }

    let insertedId: number;
    try {
      insertedId = await doInsert();
    } catch (e: any) {
      if (e?.code === 'ER_NO_SUCH_TABLE') {
        await query(
          `CREATE TABLE IF NOT EXISTS meditations (
            id INT AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(255) NOT NULL,
            description TEXT NOT NULL,
            duration INT NOT NULL COMMENT 'Duration in minutes',
            level ENUM('dễ', 'trung bình', 'khó') NOT NULL,
            type ENUM('thiền tập trung', 'thiền thư giãn', 'thiền hít thở', 'thiền chánh niệm', 'thiền yoga') NOT NULL,
            status ENUM('hiển thị', 'ẩn') NOT NULL DEFAULT 'hiển thị',
            audio_url VARCHAR(500) NULL,
            image_url VARCHAR(500) NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
          ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`
        );
        insertedId = await doInsert();
      } else {
        console.error('createMeditation insert error:', e);
        throw e;
      }
    }

    const adminDb = getAdminFirestore();
    await dualWrite({
      id: `meditation:${insertedId}`,
      firestore: {
        op: async () => {
          await adminDb
            .collection('meditations')
            .doc(String(insertedId))
            .set({
              name,
              description,
              duration: Number(duration ?? 0),
              level,
              type,
              status,
              audioUrl,
              imageUrl,
              createdAt: new Date(),
              updatedAt: new Date(),
            });
        },
        description: 'Create meditation in Firestore',
        serialize: {
          type: 'firestore.set',
          collection: 'meditations',
          docId: String(insertedId),
          data: {
            name,
            description,
            duration: Number(duration ?? 0),
            level,
            type,
            status,
            audioUrl,
            imageUrl,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
          merge: true,
        },
      },
      mysql: {
        op: async () => {},
        description: 'Meditation already inserted in MySQL',
        serialize: {
          type: 'mysql.query',
          sql: '/* inserted */',
          params: [],
        },
      },
    });

    res.json({
      ok: true,
      meditation: {
        id: insertedId,
        name,
        description,
        duration,
        level,
        type,
        status,
        audioUrl,
        imageUrl,
      },
    });
  } catch (error) {
    console.error('Error creating meditation:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const updateMeditation = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const updateData = req.body || {};

    if (!id) {
      return res.status(400).json({ error: 'Thiếu id bài thiền' });
    }

    const fields: string[] = [];
    const values: any[] = [];

    const mapField = (key: string, value: any) => {
      switch (key) {
        case 'name':
        case 'description':
        case 'level':
        case 'type':
        case 'status':
          return { column: key, value: String(value) };
        case 'duration':
          return { column: key, value: Number(value ?? 0) };
        case 'audioUrl':
          return { column: 'audio_url', value: value ? String(value) : null };
        case 'imageUrl':
          return { column: 'image_url', value: value ? String(value) : null };
        default:
          return null;
      }
    };

    Object.keys(updateData).forEach((key) => {
      const mapped = mapField(key, (updateData as any)[key]);
      if (mapped) {
        fields.push(`${mapped.column} = ?`);
        values.push(mapped.value);
      }
    });

    if (fields.length === 0) {
      return res.json({ ok: true, meditation: { id } });
    }

    values.push(id);

    await dualWrite({
      id: `meditation:${id}`,
      firestore: {
        op: async () => {
          const adminDb = getAdminFirestore();
          const payload: any = {
            ...updateData,
            updatedAt: new Date(),
          };
          await adminDb
            .collection('meditations')
            .doc(String(id))
            .set(payload, { merge: true });
        },
        description: 'Update meditation in Firestore',
        serialize: {
          type: 'firestore.set',
          collection: 'meditations',
          docId: String(id),
          data: {
            ...updateData,
            updatedAt: new Date().toISOString(),
          },
          merge: true,
        },
      },
      mysql: {
        op: async () => {
          await query(
            `UPDATE meditations SET ${fields.join(
              ', '
            )}, updated_at = NOW() WHERE id = ?`,
            values
          );
        },
        description: 'Update meditation in MySQL',
        serialize: {
          type: 'mysql.query',
          sql: `UPDATE meditations SET ${fields.join(
            ', '
          )}, updated_at = NOW() WHERE id = ?`,
          params: values,
        },
      },
    });

    res.json({ ok: true, meditation: { id, ...updateData } });
  } catch (error) {
    console.error('Error updating meditation:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const deleteMeditation = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({ error: 'Thiếu id bài thiền' });
    }

    await dualWrite({
      id: `meditation:${id}`,
      firestore: {
        op: async () => {
          const adminDb = getAdminFirestore();
          await adminDb.collection('meditations').doc(String(id)).delete();
        },
        description: 'Delete meditation in Firestore',
        serialize: {
          type: 'firestore.set',
          collection: 'meditations',
          docId: String(id),
          data: {},
          merge: true,
        },
      },
      mysql: {
        op: async () => {
          await query('DELETE FROM meditations WHERE id = ?', [id]);
        },
        description: 'Delete meditation in MySQL',
        serialize: {
          type: 'mysql.query',
          sql: 'DELETE FROM meditations WHERE id = ?',
          params: [id],
        },
      },
    });

    res.json({ ok: true, deletedId: id });
  } catch (error) {
    console.error('Error deleting meditation:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Full system sync: Firestore -> MySQL (best-effort, Firebase vẫn là nguồn chính)
export const syncAllToMySQL = async (req: Request, res: Response) => {
  const logs: string[] = [];

  try {
    // Ensure core tables exist in MySQL before syncing (idempotent, safe to call many lần)
    try {
      await query(
        `CREATE TABLE IF NOT EXISTS users (
          id VARCHAR(255) PRIMARY KEY,
          firebase_uid VARCHAR(64) UNIQUE NULL,
          username VARCHAR(30) UNIQUE NOT NULL,
          full_name VARCHAR(100) NOT NULL,
          email VARCHAR(100) UNIQUE NOT NULL,
          phone VARCHAR(20) DEFAULT NULL,
          password VARCHAR(255) NOT NULL,
          gender ENUM('male', 'female', 'other') DEFAULT 'other',
          accepted_terms BOOLEAN DEFAULT FALSE,
          birthday DATE DEFAULT NULL,
          height DECIMAL(5,2) DEFAULT NULL,
          weight DECIMAL(5,2) DEFAULT NULL,
          height_cm DECIMAL(5,2) DEFAULT NULL,
          weight_kg DECIMAL(5,2) DEFAULT NULL,
          avatar_url VARCHAR(255) DEFAULT NULL,
          goal VARCHAR(255) DEFAULT NULL,
          role ENUM('user', 'admin') DEFAULT 'user',
          is_active BOOLEAN DEFAULT TRUE,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          INDEX idx_users_firebase_uid (firebase_uid),
          INDEX idx_users_email (email),
          INDEX idx_users_username (username)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`
      );

      await query(
        `CREATE TABLE IF NOT EXISTS meditations (
          id INT AUTO_INCREMENT PRIMARY KEY,
          name VARCHAR(255) NOT NULL,
          description TEXT NOT NULL,
          duration INT NOT NULL COMMENT 'Duration in minutes',
          level ENUM('dễ', 'trung bình', 'khó') NOT NULL,
          type ENUM('thiền tập trung', 'thiền thư giãn', 'thiền hít thở', 'thiền chánh niệm', 'thiền yoga') NOT NULL,
          status ENUM('hiển thị', 'ẩn') NOT NULL DEFAULT 'hiển thị',
          audio_url VARCHAR(500) NULL COMMENT 'URL to audio file',
          image_url VARCHAR(500) NULL COMMENT 'URL to image file',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          INDEX idx_meditations_name (name),
          INDEX idx_meditations_type (type),
          INDEX idx_meditations_level (level),
          INDEX idx_meditations_status (status),
          INDEX idx_meditations_created_at (created_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`
      );

      await query(
        `CREATE TABLE IF NOT EXISTS challenges (
          id INT AUTO_INCREMENT PRIMARY KEY,
          title VARCHAR(100) NOT NULL,
          description TEXT,
          type ENUM('running','meditation','workout','nutrition','general','cardio') DEFAULT 'general',
          target_value INT DEFAULT 0,
          target_unit VARCHAR(20) DEFAULT 'workouts',
          duration_days INT DEFAULT 0,
          difficulty ENUM('easy','medium','hard') DEFAULT 'easy',
          start_date DATE,
          end_date DATE,
          reward_points INT DEFAULT 0,
          is_active BOOLEAN DEFAULT TRUE,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`
      );

      await query(
        `CREATE TABLE IF NOT EXISTS exercises (
          id INT AUTO_INCREMENT PRIMARY KEY,
          name VARCHAR(255) NOT NULL,
          category VARCHAR(50) NOT NULL DEFAULT 'cardio',
          muscle_group VARCHAR(100) NOT NULL DEFAULT '',
          difficulty VARCHAR(50) NOT NULL DEFAULT 'beginner',
          duration INT NOT NULL DEFAULT 0,
          calories INT NOT NULL DEFAULT 0,
          description TEXT,
          video_url TEXT,
          image_url TEXT,
          equipment JSON,
          instructions JSON,
          benefits JSON,
          exercises JSON,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`
      );

      await query(
        `CREATE TABLE IF NOT EXISTS achievements (
          id VARCHAR(128) PRIMARY KEY,
          title VARCHAR(200) NOT NULL,
          description TEXT,
          icon_url VARCHAR(500),
          tier ENUM('bronze','silver','gold','platinum','diamond') DEFAULT 'bronze',
          category ENUM('running','workout','nutrition','meditation','streak','social') DEFAULT 'running',
          reward_points INT DEFAULT 0,
          requirements JSON NULL,
          unlock_condition VARCHAR(500),
          unlocked_count INT DEFAULT 0,
          is_active BOOLEAN DEFAULT TRUE,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`
      );

      await query(
        `CREATE TABLE IF NOT EXISTS admin_notifications (
          id INT AUTO_INCREMENT PRIMARY KEY,
          title VARCHAR(255) NOT NULL,
          message TEXT NOT NULL,
          type ENUM('info', 'success', 'warning', 'announcement', 'update') DEFAULT 'info',
          target ENUM('all', 'active', 'inactive', 'specific') DEFAULT 'all',
          target_users JSON NULL,
          link VARCHAR(500) NULL,
          icon VARCHAR(10) DEFAULT '🔔',
          sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          sent_by VARCHAR(100) DEFAULT 'admin',
          read_count INT DEFAULT 0,
          total_sent INT DEFAULT 0,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          INDEX idx_admin_notifications_type (type),
          INDEX idx_admin_notifications_target (target),
          INDEX idx_admin_notifications_created_at (created_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`
      );

      logs.push('✅ Đã đảm bảo tồn tại các bảng core (users, meditations, challenges, achievements, admin_notifications)');
    } catch (schemaError) {
      console.error('[FullSync] Error ensuring core tables exist:', schemaError);
      logs.push('⚠️ Không thể tạo/kiểm tra đầy đủ schema MySQL, tiếp tục sync best-effort');
    }

    const adminDb = getAdminFirestore();

    // Helper to push log with prefix
    const pushLog = (msg: string) => {
      logs.push(msg);
      console.log('[FullSync]', msg);
    };

    // 1) Users
    try {
      const usersSnap = await adminDb.collection('users').get();
      pushLog(`Đang đồng bộ users: ${usersSnap.size} bản ghi...`);

      for (const docSnap of usersSnap.docs) {
        const data = docSnap.data() as any;
        const id = String(data.id || docSnap.id);

        if (!id) continue;

        await query(
          `INSERT INTO users (
            id, firebase_uid, username, full_name, email, phone, password,
            gender, accepted_terms, birthday, height, weight, avatar_url, goal, role, is_active, created_at, updated_at
          ) VALUES (
            ?, ?, ?, ?, ?, ?, ?,
            ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW()
          )
          ON DUPLICATE KEY UPDATE
            firebase_uid = VALUES(firebase_uid),
            username = VALUES(username),
            full_name = VALUES(full_name),
            email = VALUES(email),
            phone = VALUES(phone),
            gender = VALUES(gender),
            accepted_terms = VALUES(accepted_terms),
            birthday = VALUES(birthday),
            height = VALUES(height),
            weight = VALUES(weight),
            avatar_url = VALUES(avatar_url),
            goal = VALUES(goal),
            role = VALUES(role),
            is_active = VALUES(is_active),
            updated_at = NOW()`,
          [
            id,
            data.uid || null,
            String(data.username || id),
            String(data.fullName || data.name || data.username || id),
            String(data.email || `${id}@example.com`),
            data.phone || null,
            // Password ở MySQL chỉ dùng cho admin login riêng; nếu không có thì set placeholder
            String(data.passwordHash || data.password || 'firebase-only'),
            String(data.gender || 'other'),
            Boolean(data.acceptedTerms ?? data.accepted_terms ?? false),
            data.birthday ? new Date(data.birthday) : null,
            typeof data.height === 'number' ? data.height : null,
            typeof data.weight === 'number' ? data.weight : null,
            data.avatar || data.avatarUrl || null,
            data.goal || null,
            String(data.role || 'user'),
            data.is_active === false ? 0 : 1,
          ]
        );
      }
      pushLog('✅ Đồng bộ users hoàn tất');
    } catch (err) {
      console.error('FullSync users error:', err);
      pushLog('❌ Lỗi khi đồng bộ users (xem log server để biết chi tiết)');
    }

    // 2) Meditations
    try {
      const snap = await adminDb.collection('meditations').get();
      pushLog(`Đang đồng bộ meditations: ${snap.size} bản ghi...`);

      for (const docSnap of snap.docs) {
        const data = docSnap.data() as any;
        const idNum = Number(data.id ?? data.seqId ?? docSnap.id);
        const id = Number.isFinite(idNum) && idNum > 0 ? idNum : undefined;

        const level = data.level || 'dễ';
        const type = data.type || 'thiền chánh niệm';
        const status = data.status || 'hiển thị';

        await query(
          `INSERT INTO meditations (
            id, name, description, duration, level, type, status, audio_url, image_url, created_at, updated_at
          ) VALUES (
            ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW()
          )
          ON DUPLICATE KEY UPDATE
            name = VALUES(name),
            description = VALUES(description),
            duration = VALUES(duration),
            level = VALUES(level),
            type = VALUES(type),
            status = VALUES(status),
            audio_url = VALUES(audio_url),
            image_url = VALUES(image_url),
            updated_at = NOW()`,
          [
            id || null,
            String(data.name || data.title || 'Bài thiền'),
            String(data.description || ''),
            Number(data.duration ?? 0),
            String(level),
            String(type),
            String(status),
            data.audioUrl || null,
            data.imageUrl || null,
          ]
        );
      }
      pushLog('✅ Đồng bộ meditations hoàn tất');
    } catch (err) {
      console.error('FullSync meditations error:', err);
      pushLog('❌ Lỗi khi đồng bộ meditations');
    }

    // 3) Challenges
    try {
      const snap = await adminDb.collection('challenges').get();
      pushLog(`Đang đồng bộ challenges: ${snap.size} bản ghi...`);

      for (const docSnap of snap.docs) {
        const data = docSnap.data() as any;
        const idNum = Number(data.id ?? data.seqId ?? docSnap.id);
        const id = Number.isFinite(idNum) && idNum > 0 ? idNum : undefined;

        await query(
          `INSERT INTO challenges (
            id, title, description, type, target_value, target_unit, duration_days,
            difficulty, start_date, end_date, reward_points, is_active, created_at, updated_at
          ) VALUES (
            ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW()
          )
          ON DUPLICATE KEY UPDATE
            title = VALUES(title),
            description = VALUES(description),
            type = VALUES(type),
            target_value = VALUES(target_value),
            target_unit = VALUES(target_unit),
            duration_days = VALUES(duration_days),
            difficulty = VALUES(difficulty),
            start_date = VALUES(start_date),
            end_date = VALUES(end_date),
            reward_points = VALUES(reward_points),
            is_active = VALUES(is_active),
            updated_at = NOW()`,
          [
            id || null,
            String(data.title || 'Thử thách'),
            String(data.description || ''),
            String(data.type || 'general'),
            Number(data.targetValue ?? data.target_value ?? 0),
            String(data.targetUnit || data.target_unit || 'workouts'),
            Number(data.duration ?? data.duration_days ?? 0),
            String(data.difficulty || 'easy'),
            data.startDate ? new Date(data.startDate) : null,
            data.endDate ? new Date(data.endDate) : null,
            Number(data.rewardPoints ?? data.reward_points ?? 0),
            data.isActive === false ? 0 : 1,
          ]
        );
      }
      pushLog('✅ Đồng bộ challenges hoàn tất');
    } catch (err) {
      console.error('FullSync challenges error:', err);
      pushLog('❌ Lỗi khi đồng bộ challenges');
    }

    // 4) Exercises (bài tập)
    try {
      const snap = await adminDb.collection('exercises').get();
      pushLog(`Đang đồng bộ exercises: ${snap.size} bản ghi...`);

      for (const docSnap of snap.docs) {
        const data = docSnap.data() as any;
        const rawId = data.id ?? docSnap.id;
        const numericId = Number(rawId);
        const id = Number.isFinite(numericId) && numericId > 0 ? numericId : undefined;

        const safeArray = (value: any): any[] => {
          if (!value) return [];
          if (Array.isArray(value)) return value;
          return [];
        };

        const safeJson = (value: any): string | null => {
          try {
            const arr = safeArray(value);
            return JSON.stringify(arr);
          } catch {
            return null;
          }
        };

        const safeExercises = (() => {
          try {
            const raw = data.exercises;
            if (!raw) return null;
            if (Array.isArray(raw)) return JSON.stringify(raw);
            return null;
          } catch {
            return null;
          }
        })();

        await query(
          `INSERT INTO exercises (
            id, name, category, muscle_group, difficulty, duration, calories,
            description, video_url, image_url, equipment, instructions, benefits, exercises,
            created_at, updated_at
          ) VALUES (
            ?, ?, ?, ?, ?, ?, ?,
            ?, ?, ?, ?, ?, ?, ?,
            NOW(), NOW()
          )
          ON DUPLICATE KEY UPDATE
            name = VALUES(name),
            category = VALUES(category),
            muscle_group = VALUES(muscle_group),
            difficulty = VALUES(difficulty),
            duration = VALUES(duration),
            calories = VALUES(calories),
            description = VALUES(description),
            video_url = VALUES(video_url),
            image_url = VALUES(image_url),
            equipment = VALUES(equipment),
            instructions = VALUES(instructions),
            benefits = VALUES(benefits),
            exercises = VALUES(exercises),
            updated_at = NOW()`,
          [
            id || null,
            String(data.name || 'Bài tập'),
            String(data.category || 'cardio'),
            String(data.muscleGroup || data.muscle_group || ''),
            String(data.difficulty || 'beginner'),
            Number(data.duration ?? 0),
            Number(data.calories ?? 0),
            String(data.description || ''),
            data.videoUrl || data.video_url || null,
            data.imageUrl || data.image_url || null,
            safeJson(data.equipment),
            safeJson(data.instructions),
            safeJson(data.benefits),
            safeExercises,
          ]
        );
      }
      pushLog('✅ Đồng bộ exercises hoàn tất');
    } catch (err) {
      console.error('FullSync exercises error:', err);
      pushLog('❌ Lỗi khi đồng bộ exercises');
    }

    // 5) Achievements (template)
    try {
      const snap = await adminDb.collection('achievements').get();
      pushLog(`Đang đồng bộ achievements: ${snap.size} bản ghi...`);

      for (const docSnap of snap.docs) {
        const data = docSnap.data() as any;
        const id = String(docSnap.id);

        // Chuẩn hoá category cho khớp ENUM trong MySQL
        // ENUM trong DB: 'running','workout','nutrition','meditation','streak','social'
        const rawCategory = String(data.category || '').toLowerCase();
        const allowedCategories = new Set([
          'running',
          'workout',
          'nutrition',
          'meditation',
          'streak',
          'social',
        ]);
        let normalizedCategory = rawCategory || 'running';
        if (!allowedCategories.has(normalizedCategory)) {
          // Map một số alias phổ biến, còn lại đẩy về 'running'
          if (rawCategory === 'milestone' || rawCategory === 'achievement') {
            normalizedCategory = 'streak';
          } else if (rawCategory === 'health' || rawCategory === 'body') {
            normalizedCategory = 'nutrition';
          } else {
            normalizedCategory = 'running';
          }
        }

        await query(
          `INSERT INTO achievements (
            id, title, description, icon_url, tier, category, reward_points, requirements,
            unlock_condition, unlocked_count, is_active, created_at, updated_at
          ) VALUES (
            ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW()
          )
          ON DUPLICATE KEY UPDATE
            title = VALUES(title),
            description = VALUES(description),
            icon_url = VALUES(icon_url),
            tier = VALUES(tier),
            category = VALUES(category),
            reward_points = VALUES(reward_points),
            requirements = VALUES(requirements),
            unlock_condition = VALUES(unlock_condition),
            unlocked_count = VALUES(unlocked_count),
            is_active = VALUES(is_active),
            updated_at = NOW()`,
          [
            id,
            String(data.title || 'Thành tích'),
            String(data.description || ''),
            data.icon || data.iconUrl || null,
            String(data.tier || 'bronze'),
            normalizedCategory,
            Number(data.rewardPoints ?? data.reward_points ?? 0),
            data.requirements ? JSON.stringify(data.requirements) : null,
            data.unlockCondition || null,
            Number(data.unlockedCount ?? 0),
            data.isActive === false ? 0 : 1,
          ]
        );
      }
      pushLog('✅ Đồng bộ achievements hoàn tất');
    } catch (err) {
      console.error('FullSync achievements error:', err);
      pushLog('❌ Lỗi khi đồng bộ achievements');
    }

    // 5) Admin notifications
    try {
      const snap = await adminDb.collection('admin_notifications').get();
      pushLog(`Đang đồng bộ admin_notifications: ${snap.size} bản ghi...`);

      for (const docSnap of snap.docs) {
        const data = docSnap.data() as any;

        await query(
          `INSERT INTO admin_notifications (
            id, title, message, type, target, target_users, link, icon,
            sent_at, sent_by, read_count, total_sent, created_at, updated_at
          ) VALUES (
            ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW()
          )
          ON DUPLICATE KEY UPDATE
            title = VALUES(title),
            message = VALUES(message),
            type = VALUES(type),
            target = VALUES(target),
            target_users = VALUES(target_users),
            link = VALUES(link),
            icon = VALUES(icon),
            sent_at = VALUES(sent_at),
            sent_by = VALUES(sent_by),
            read_count = VALUES(read_count),
            total_sent = VALUES(total_sent),
            updated_at = NOW()`,
          [
            Number(data.id ?? docSnap.id) || null,
            String(data.title || 'Thông báo'),
            String(data.message || data.body || ''),
            String(data.type || 'info'),
            String(data.target || 'all'),
            data.targetUsers ? JSON.stringify(data.targetUsers) : null,
            data.link || null,
            data.icon || '🔔',
            data.sentAt ? new Date(data.sentAt) : new Date(),
            data.sentBy || 'admin',
            Number(data.readCount ?? 0),
            Number(data.totalSent ?? 0),
          ]
        );
      }
      pushLog('✅ Đồng bộ admin_notifications hoàn tất');
    } catch (err) {
      console.error('FullSync admin_notifications error:', err);
      pushLog('❌ Lỗi khi đồng bộ admin_notifications');
    }

    return res.json({
      ok: true,
      message: 'Đồng bộ hoàn tất (best-effort). Firebase vẫn là nguồn dữ liệu chính.',
      logs,
    });
  } catch (error) {
    console.error('Full system sync error:', error);
    logs.push('❌ Đồng bộ toàn hệ thống thất bại');
    return res.status(500).json({
      ok: false,
      message: 'Đồng bộ thất bại. Xem log server để biết chi tiết.',
      logs,
    });
  }
};

// Media CRUD operations
export const createMedia = async (req: Request, res: Response) => {
  try {
    const { title, type, url, description, tags, category, duration, size, uploadedBy } = req.body;
    
    // Persist to MySQL (with auto-create table on first run)
    async function doInsert() {
      const [result] = await query<import('mysql2/promise').ResultSetHeader>(
        `INSERT INTO media_library (title, type, url, description, tags, category, duration, size, uploaded_by, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
        [
          String(title || ''),
          String(type || 'video'),
          String(url || ''),
          description ? String(description) : null,
          tags ? JSON.stringify(Array.isArray(tags) ? tags : []) : '[]',
          String(category || 'general'),
          Number(duration ?? 0),
          Number(size ?? 0),
          String(uploadedBy || 'admin')
        ]
      );
      return result.insertId;
    }

    let insertedId: number;
    try {
      insertedId = await doInsert();
    } catch (e: any) {
      if (e?.code === 'ER_NO_SUCH_TABLE') {
        await query(
          `CREATE TABLE IF NOT EXISTS media_library (
            id INT AUTO_INCREMENT PRIMARY KEY,
            title VARCHAR(255) NOT NULL,
            type ENUM('video','audio','image','document') NOT NULL DEFAULT 'video',
            url TEXT NOT NULL,
            description TEXT,
            tags JSON,
            category VARCHAR(100) DEFAULT 'general',
            duration INT DEFAULT 0,
            size INT DEFAULT 0,
            uploaded_by VARCHAR(100),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
          ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`
        );
        insertedId = await doInsert();
      } else {
        console.error('createMedia insert error:', e);
        throw e;
      }
    }

    const adminDb = getAdminFirestore();
    await dualWrite({
      id: `media:${insertedId}`,
      firestore: {
        op: async () => {
          await adminDb.collection('media_library').doc(String(insertedId)).set({
            title: title || '', type: type || 'video', url: url || '', description: description || '',
            tags: Array.isArray(tags) ? tags : [], category: category || 'general', duration: Number(duration ?? 0), size: Number(size ?? 0), uploadedBy: uploadedBy || 'admin',
            createdAt: new Date(), updatedAt: new Date()
          });
        },
        description: 'Create media in Firestore',
        serialize: { type: 'firestore.set', collection: 'media_library', docId: String(insertedId), data: { title, type, url, description, tags, category, duration, size, uploadedBy, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }, merge: true }
      },
      mysql: { op: async () => {}, description: 'Media already inserted in MySQL', serialize: { type: 'mysql.query', sql: '/* inserted */', params: [] } }
    });

    res.json({ ok: true, media: { id: String(insertedId), title, type, url, description, tags, category, duration, size, uploadedBy } });
  } catch (error) {
    console.error('Error creating media:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const updateMedia = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const updateData = req.body;
    
    // Update MySQL
    const fields: string[] = [];
    const values: any[] = [];
    const allowed = ['title','type','url','description','tags','category','duration','size'];
    for (const key of allowed) {
      if (key in updateData) {
        if (key === 'tags') {
          fields.push(`${key} = ?`);
          values.push(JSON.stringify(Array.isArray(updateData[key]) ? updateData[key] : []));
        } else {
          fields.push(`${key} = ?`);
          values.push(updateData[key]);
        }
      }
    }
    if (fields.length === 0) {
      return res.json({ ok: true, media: { id } });
    }
    values.push(id);
    await dualWrite({
      id: `media:${id}`,
      firestore: { op: async () => { const db = getAdminFirestore(); await db.collection('media_library').doc(String(id)).set({ ...updateData, updatedAt: new Date() }, { merge: true }); }, description: 'Update media in Firestore', serialize: { type: 'firestore.set', collection: 'media_library', docId: String(id), data: { ...updateData, updatedAt: new Date().toISOString() }, merge: true } },
      mysql: { op: async () => { await query(`UPDATE media_library SET ${fields.join(', ')} WHERE id = ?`, values); }, description: 'Update media in MySQL', serialize: { type: 'mysql.query', sql: `UPDATE media_library SET ${fields.join(', ')} WHERE id = ?`, params: values } }
    });

    res.json({ ok: true, media: { id, ...updateData } });
  } catch (error) {
    console.error('Error updating media:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const deleteMedia = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await dualWrite({
      id: `media:${id}`,
      firestore: { op: async () => { const db = getAdminFirestore(); await db.collection('media_library').doc(String(id)).delete(); }, description: 'Delete media in Firestore', serialize: { type: 'firestore.set', collection: 'media_library', docId: String(id), data: {}, merge: true } },
      mysql: { op: async () => { await query(`DELETE FROM media_library WHERE id = ?`, [id]); }, description: 'Delete media in MySQL', serialize: { type: 'mysql.query', sql: 'DELETE FROM media_library WHERE id = ?', params: [id] } }
    });

    res.json({ ok: true, deletedId: id });
  } catch (error) {
    console.error('Error deleting media:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
