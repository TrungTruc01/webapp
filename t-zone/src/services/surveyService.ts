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

  private async isAuthorizedForUser(userId: string): Promise<boolean> {
    const { auth } = getFirebase();
    const currentUid = auth.currentUser?.uid;
    if (!currentUid) {
      console.warn('[SurveyService] Skipping Firestore write: no authenticated user');
      return false;
    }
    if (currentUid !== userId) {
      console.warn('[SurveyService] Skipping Firestore write: uid mismatch', { currentUid, userId });
      return false;
    }
    return true;
  }

  async saveSurveyData(userId: string, data: SurveyData): Promise<void> {
    try {
      const authorized = await this.isAuthorizedForUser(userId);
      if (!authorized) return; // Gracefully no-op when not authorized

      const db = await this.getFirestore();
      const surveyRef = doc(db, 'survey_data', userId);
      
      const surveyData = {
        ...data,
        userId,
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
      const authorized = await this.isAuthorizedForUser(userId);
      if (!authorized) return null;

      const db = await this.getFirestore();
      const surveyRef = doc(db, 'survey_data', userId);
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
      const authorized = await this.isAuthorizedForUser(userId);
      if (!authorized) return;

      const db = await this.getFirestore();
      const surveyRef = doc(db, 'survey_data', userId);
      
      const updateData = {
        ...data,
        updatedAt: serverTimestamp()
      };

      await updateDoc(surveyRef, { ...updateData, userId });
      
      console.log('✅ Survey data updated in Firebase:', data);
    } catch (error) {
      console.error('❌ Error updating survey data in Firebase:', error);
      throw error;
    }
  }

  async markSurveyCompleted(userId: string): Promise<void> {
    try {
      const authorized = await this.isAuthorizedForUser(userId);
      if (!authorized) return;

      const db = await this.getFirestore();
      const surveyRef = doc(db, 'survey_data', userId);
      
      await updateDoc(surveyRef, {
        userId,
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
      const authorized = await this.isAuthorizedForUser(userId);
      if (!authorized) return;

      const db = await this.getFirestore();
      const surveyRef = doc(db, 'survey_data', userId);
      
      await updateDoc(surveyRef, {
        userId,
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
      const { auth } = getFirebase();
      const idToken = auth.currentUser ? await auth.currentUser.getIdToken() : undefined;
      // Allow configuring backend base URL; if not set, skip backend sync in dev
      const API_BASE = (import.meta as any)?.env?.VITE_API_BASE as string | undefined;
      if (!API_BASE) {
        console.warn('⏭️ Skipping backend /api/survey/sync (no VITE_API_BASE set)');
        return;
      }
      // Call backend API to sync with MySQL
      const response = await fetch(`${API_BASE}/api/survey/sync`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(idToken ? { Authorization: `Bearer ${idToken}` } : {})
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
        userId,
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
