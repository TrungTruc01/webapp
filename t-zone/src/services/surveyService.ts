import { doc, setDoc, getDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { getFirebase } from '../lib/firebase';
import { SurveyData } from '../types/survey';

export interface SurveyService {
  saveSurveyData: (userId: string, data: SurveyData) => Promise<void>;
  getSurveyData: (userId: string) => Promise<SurveyData | null>;
  updateSurveyData: (userId: string, data: Partial<SurveyData>) => Promise<void>;
  markSurveyCompleted: (userId: string) => Promise<void>;
  markSurveySkipped: (userId: string) => Promise<void>;
  syncToBackend: (userId: string, data: SurveyData) => Promise<void>;
}

class SurveyServiceImpl implements SurveyService {
  private async getFirestore() {
    const { db } = getFirebase();
    return db;
  }

  async saveSurveyData(userId: string, data: SurveyData): Promise<void> {
    try {
      const db = await this.getFirestore();
      const surveyRef = doc(db, 'users', userId, 'surveyData', 'main');
      
      const surveyData = {
        ...data,
        updatedAt: serverTimestamp(),
        syncedToBackend: false
      };

      await setDoc(surveyRef, surveyData, { merge: true });
      
      // Sync to backend
      await this.syncToBackend(userId, data);
      
      console.log('✅ Survey data saved to Firebase:', data);
    } catch (error) {
      console.error('❌ Error saving survey data to Firebase:', error);
      throw error;
    }
  }

  async getSurveyData(userId: string): Promise<SurveyData | null> {
    try {
      const db = await this.getFirestore();
      const surveyRef = doc(db, 'users', userId, 'surveyData', 'main');
      const surveySnap = await getDoc(surveyRef);
      
      if (surveySnap.exists()) {
        const data = surveySnap.data() as SurveyData;
        console.log('✅ Survey data retrieved from Firebase:', data);
        return data;
      }
      
      return null;
    } catch (error) {
      console.error('❌ Error getting survey data from Firebase:', error);
      throw error;
    }
  }

  async updateSurveyData(userId: string, data: Partial<SurveyData>): Promise<void> {
    try {
      const db = await this.getFirestore();
      const surveyRef = doc(db, 'users', userId, 'surveyData', 'main');
      
      const updateData = {
        ...data,
        updatedAt: serverTimestamp()
      };

      await updateDoc(surveyRef, updateData);
      
      console.log('✅ Survey data updated in Firebase:', data);
    } catch (error) {
      console.error('❌ Error updating survey data in Firebase:', error);
      throw error;
    }
  }

  async markSurveyCompleted(userId: string): Promise<void> {
    try {
      const db = await this.getFirestore();
      const surveyRef = doc(db, 'users', userId, 'surveyData', 'main');
      
      await updateDoc(surveyRef, {
        survey_completed: true,
        survey_skipped: false,
        completed_at: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      
      console.log('✅ Survey marked as completed');
    } catch (error) {
      console.error('❌ Error marking survey as completed:', error);
      throw error;
    }
  }

  async markSurveySkipped(userId: string): Promise<void> {
    try {
      const db = await this.getFirestore();
      const surveyRef = doc(db, 'users', userId, 'surveyData', 'main');
      
      await updateDoc(surveyRef, {
        survey_completed: false,
        survey_skipped: true,
        skipped_at: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      
      console.log('✅ Survey marked as skipped');
    } catch (error) {
      console.error('❌ Error marking survey as skipped:', error);
      throw error;
    }
  }

  async syncToBackend(userId: string, data: SurveyData): Promise<void> {
    try {
      // Call backend API to sync with MySQL
      const response = await fetch('/api/survey/sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId,
          surveyData: data
        })
      });

      if (!response.ok) {
        throw new Error(`Backend sync failed: ${response.statusText}`);
      }

      // Mark as synced in Firebase
      const db = await this.getFirestore();
      const surveyRef = doc(db, 'users', userId, 'surveyData', 'main');
      await updateDoc(surveyRef, {
        syncedToBackend: true,
        syncedAt: serverTimestamp()
      });

      console.log('✅ Survey data synced to backend MySQL');
    } catch (error) {
      console.error('❌ Error syncing survey data to backend:', error);
      // Don't throw error here to avoid breaking the main flow
      // The data is still saved in Firebase, backend sync can be retried later
    }
  }
}

// Export singleton instance
export const surveyService = new SurveyServiceImpl();

// Export individual functions for convenience
export const {
  saveSurveyData,
  getSurveyData,
  updateSurveyData,
  markSurveyCompleted,
  markSurveySkipped,
  syncToBackend
} = surveyService;
