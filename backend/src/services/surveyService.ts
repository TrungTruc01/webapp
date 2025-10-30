import { Pool } from 'mysql2/promise';
import { pool } from '../config/db';
import { SurveyData } from '../types/survey';

export interface MySQLSurveyService {
  saveSurveyData: (userId: string, data: SurveyData) => Promise<void>;
  getSurveyData: (userId: string) => Promise<SurveyData | null>;
  updateSurveyData: (userId: string, data: Partial<SurveyData>) => Promise<void>;
  deleteSurveyData: (userId: string) => Promise<void>;
  getSurveyStatistics: () => Promise<any>;
}

class MySQLSurveyServiceImpl implements MySQLSurveyService {
  private async getConnection(): Promise<Pool> {
    return pool;
  }

  async saveSurveyData(userId: string, data: SurveyData): Promise<void> {
    const connection = await this.getConnection();
    
    try {
      const {
        gender, age, height_cm, weight_kg, activity_level,
        diet_type, eating_habits, food_allergies, goals,
        preferred_workout_days, preferred_time,
        survey_completed, survey_skipped, completed_at
      } = data;
      // Normalize/validate values to avoid driver or schema errors
      const normGender = gender ?? null;
      const normAge = typeof age === 'number' ? age : (age ? Number(age) : null);
      const normHeight = typeof height_cm === 'number' ? height_cm : (height_cm ? Number(height_cm) : null);
      const normWeight = typeof weight_kg === 'number' ? weight_kg : (weight_kg ? Number(weight_kg) : null);
      const normActivity = activity_level ?? null;
      const normDiet = diet_type ?? null;
      const normEatingHabits = Array.isArray(eating_habits) ? JSON.stringify(eating_habits) : JSON.stringify([]);
      const normFoodAllergies = food_allergies ?? null;
      const normGoals = Array.isArray(goals) ? JSON.stringify(goals) : JSON.stringify([]);
      const normPrefDays = preferred_workout_days ?? null;
      const normPrefTime = preferred_time ?? null;
      const normCompleted = !!survey_completed;
      const normSkipped = !!survey_skipped;
      const completedAtDate = (() => {
        try {
          if (completed_at instanceof Date) return completed_at;
          if (typeof completed_at === 'string' || typeof completed_at === 'number') {
            const d = new Date(completed_at);
            return isNaN(d.getTime()) ? (normCompleted ? new Date() : null) : d;
          }
        } catch {}
        return normCompleted ? new Date() : null;
      })();

      const query = `
        INSERT INTO user_surveys (
          user_id, gender, age, height_cm, weight_kg, activity_level,
          diet_type, eating_habits, food_allergies, goals,
          preferred_workout_days, preferred_time,
          survey_completed, survey_skipped, completed_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
          gender = VALUES(gender),
          age = VALUES(age),
          height_cm = VALUES(height_cm),
          weight_kg = VALUES(weight_kg),
          activity_level = VALUES(activity_level),
          diet_type = VALUES(diet_type),
          eating_habits = VALUES(eating_habits),
          food_allergies = VALUES(food_allergies),
          goals = VALUES(goals),
          preferred_workout_days = VALUES(preferred_workout_days),
          preferred_time = VALUES(preferred_time),
          survey_completed = VALUES(survey_completed),
          survey_skipped = VALUES(survey_skipped),
          completed_at = VALUES(completed_at),
          updated_at = CURRENT_TIMESTAMP
      `;

      const values = [
        userId, normGender, normAge, normHeight, normWeight, normActivity,
        normDiet, normEatingHabits, normFoodAllergies, normGoals,
        normPrefDays, normPrefTime,
        normCompleted, normSkipped, completedAtDate
      ];

      await connection.execute(query, values);
      
      // Log to history
      await this.logSurveyAction(userId, 'created', data);
      
      console.log('✅ Survey data saved to MySQL:', { userId, survey_completed });
    } catch (error) {
      console.error('❌ Error saving survey data to MySQL:', (error as any)?.message || error, error);
      throw error;
    } finally {
      connection.end();
    }
  }

  async getSurveyData(userId: string): Promise<SurveyData | null> {
    const connection = await this.getConnection();
    
    try {
      const query = `
        SELECT 
          user_id, gender, age, height_cm, weight_kg, bmi, activity_level,
          diet_type, eating_habits, food_allergies, goals,
          preferred_workout_days, preferred_time,
          survey_completed, survey_skipped, completed_at, created_at, updated_at
        FROM user_surveys 
        WHERE user_id = ?
      `;

      const [rows] = await connection.execute(query, [userId]);
      const results = rows as any[];

      if (results.length === 0) {
        return null;
      }

      const row = results[0];
      
      // Parse JSON fields
      const eating_habits = row.eating_habits ? JSON.parse(row.eating_habits) : [];
      const goals = row.goals ? JSON.parse(row.goals) : [];

      const surveyData: SurveyData = {
        gender: row.gender,
        age: row.age,
        height_cm: row.height_cm,
        weight_kg: row.weight_kg,
        bmi: row.bmi,
        activity_level: row.activity_level,
        diet_type: row.diet_type,
        eating_habits,
        food_allergies: row.food_allergies,
        goals,
        preferred_workout_days: row.preferred_workout_days,
        preferred_time: row.preferred_time,
        survey_completed: row.survey_completed,
        survey_skipped: row.survey_skipped,
        completed_at: row.completed_at
      };

      console.log('✅ Survey data retrieved from MySQL:', { userId, survey_completed: surveyData.survey_completed });
      return surveyData;
    } catch (error) {
      console.error('❌ Error getting survey data from MySQL:', error);
      throw error;
    } finally {
      connection.end();
    }
  }

  async updateSurveyData(userId: string, data: Partial<SurveyData>): Promise<void> {
    const connection = await this.getConnection();
    
    try {
      const updateFields: string[] = [];
      const values: any[] = [];

      // Build dynamic update query
      Object.entries(data).forEach(([key, value]) => {
        if (value !== undefined) {
          if (key === 'eating_habits' || key === 'goals') {
            updateFields.push(`${key} = ?`);
            values.push(JSON.stringify(value));
          } else {
            updateFields.push(`${key} = ?`);
            values.push(value);
          }
        }
      });

      if (updateFields.length === 0) {
        return; // No fields to update
      }

      updateFields.push('updated_at = CURRENT_TIMESTAMP');
      values.push(userId);

      const query = `
        UPDATE user_surveys 
        SET ${updateFields.join(', ')}
        WHERE user_id = ?
      `;

      await connection.execute(query, values);
      
      // Log to history
      await this.logSurveyAction(userId, 'updated', data);
      
      console.log('✅ Survey data updated in MySQL:', { userId, updatedFields: updateFields.length });
    } catch (error) {
      console.error('❌ Error updating survey data in MySQL:', error);
      throw error;
    } finally {
      connection.end();
    }
  }

  async deleteSurveyData(userId: string): Promise<void> {
    const connection = await this.getConnection();
    
    try {
      const query = 'DELETE FROM user_surveys WHERE user_id = ?';
      await connection.execute(query, [userId]);
      
      console.log('✅ Survey data deleted from MySQL:', { userId });
    } catch (error) {
      console.error('❌ Error deleting survey data from MySQL:', error);
      throw error;
    } finally {
      connection.end();
    }
  }

  async getSurveyStatistics(): Promise<any> {
    const connection = await this.getConnection();
    
    try {
      const queries = {
        totalSurveys: 'SELECT COUNT(*) as count FROM user_surveys',
        completedSurveys: 'SELECT COUNT(*) as count FROM user_surveys WHERE survey_completed = TRUE',
        skippedSurveys: 'SELECT COUNT(*) as count FROM user_surveys WHERE survey_skipped = TRUE',
        genderStats: 'SELECT * FROM survey_gender_stats',
        activityStats: 'SELECT * FROM survey_activity_stats',
        goalsStats: 'SELECT * FROM survey_goals_stats'
      };

      const results: any = {};
      
      for (const [key, query] of Object.entries(queries)) {
        const [rows] = await connection.execute(query);
        results[key] = rows;
      }

      console.log('✅ Survey statistics retrieved from MySQL');
      return results;
    } catch (error) {
      console.error('❌ Error getting survey statistics from MySQL:', error);
      throw error;
    } finally {
      connection.end();
    }
  }

  private async logSurveyAction(userId: string, action: string, data: any): Promise<void> {
    const connection = await this.getConnection();
    
    try {
      // Get survey ID
      const [rows] = await connection.execute(
        'SELECT id FROM user_surveys WHERE user_id = ?',
        [userId]
      );
      const results = rows as any[];
      
      if (results.length > 0) {
        const surveyId = results[0].id;
        
        const query = `
          INSERT INTO survey_history (user_id, survey_id, action, changes)
          VALUES (?, ?, ?, ?)
        `;
        
        await connection.execute(query, [
          userId, surveyId, action, JSON.stringify(data)
        ]);
      }
    } catch (error) {
      console.error('❌ Error logging survey action:', error);
      // Don't throw error here to avoid breaking main flow
    } finally {
      connection.end();
    }
  }
}

// Export singleton instance
export const mysqlSurveyService = new MySQLSurveyServiceImpl();

// Export individual functions for convenience
export const {
  saveSurveyData,
  getSurveyData,
  updateSurveyData,
  deleteSurveyData,
  getSurveyStatistics
} = mysqlSurveyService;
