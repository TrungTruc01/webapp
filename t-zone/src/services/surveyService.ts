import { doc, setDoc, getDoc, updateDoc, serverTimestamp, collection, query, where, getDocs, limit } from 'firebase/firestore';
import { getFirebase } from '../lib/firebase';
import { SurveyData } from '../types/survey';

export interface SurveyService {
  saveSurveyData: (userUid: string, data: SurveyData, docId?: string) => Promise<void>;
  getSurveyData: (userUid: string, docId?: string) => Promise<SurveyData | null>;
  updateSurveyData: (userUid: string, data: Partial<SurveyData>, docId?: string) => Promise<void>;
  markSurveyCompleted: (userUid: string, docId?: string) => Promise<void>;
  markSurveySkipped: (userUid: string, docId?: string) => Promise<void>;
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

  /**
   * Lấy username từ userUid (có thể là uid hoặc username)
   * Trả về username để tạo docId format su_username
   */
  private async getUsernameFromUid(userUid: string): Promise<string | null> {
    try {
      const db = await this.getFirestore();
      
      // Nếu userUid đã là format su_username, trả về username
      if (userUid.startsWith('su_')) {
        return userUid.substring(3); // Bỏ prefix 'su_'
      }
      
      // Thử tìm user document bằng userUid (có thể là username hoặc UID)
      const userRef = doc(db, 'users', userUid);
      const userDoc = await getDoc(userRef);
      
      if (userDoc.exists()) {
        // userUid là username, trả về luôn
        return userUid;
      }
      
      // Nếu không tìm thấy, thử query bằng uid field
      const usersRef = collection(db, 'users');
      const q = query(usersRef, where('uid', '==', userUid), limit(1));
      const snapshot = await getDocs(q);
      
      if (!snapshot.empty) {
        // Tìm thấy user với uid, lấy username (document ID)
        return snapshot.docs[0].id;
      }
      
      // Fallback: nếu userUid ngắn (< 30 ký tự), giả định là username
      if (userUid.length < 30 && !userUid.includes('@')) {
        return userUid;
      }
      
      return null;
    } catch (error) {
      console.error('Error getting username from uid:', error);
      return null;
    }
  }

  /**
   * Resolve document ID cho survey data
   * Luôn trả về format su_username nếu có thể
   */
  private async resolveDocId(userUid: string, docId?: string): Promise<string> {
    // Nếu docId đã được cung cấp và có format su_username, dùng luôn
    if (docId && docId.trim()) {
      const trimmed = docId.trim();
      if (trimmed.startsWith('su_')) {
        return trimmed;
      }
      // Nếu docId không có prefix su_, thêm vào
      return `su_${trimmed}`;
    }
    
    // Nếu không có docId, lấy username từ userUid
    const username = await this.getUsernameFromUid(userUid);
    if (username) {
      return `su_${username}`;
    }
    
    // Fallback: dùng userUid với prefix su_
    return `su_${userUid}`;
  }

  async saveSurveyData(userUid: string, data: SurveyData, docId?: string): Promise<void> {
    try {
      const authorized = await this.isAuthorizedForUser(userUid);
      if (!authorized) {
        const errorMsg = '[SurveyService] Not authorized to save survey data';
        console.warn(errorMsg, { userUid, docId });
        throw new Error(errorMsg);
      }

      const db = await this.getFirestore();
      const surveyDocId = await this.resolveDocId(userUid, docId);
      console.log('[SurveyService] Saving survey data:', { userUid, docId, surveyDocId });
      
      const surveyRef = doc(db, 'survey_data', surveyDocId);
      
      const surveyData = {
        ...data,
        userId: userUid,
        updatedAt: serverTimestamp(),
        syncedToBackend: false
      };

      await setDoc(surveyRef, surveyData, { merge: true });
      console.log('✅ Survey data saved to Firebase:', { surveyDocId, data });
      
      // Sync to backend
      await this.syncToBackend(userUid, data);
    } catch (error: any) {
      console.error('❌ Error saving survey data to Firebase:', error);
      // Log more details for debugging
      if (error.code) {
        console.error('Firestore error code:', error.code);
      }
      if (error.message) {
        console.error('Error message:', error.message);
      }
      throw error;
    }
  }

  async getSurveyData(userUid: string, docId?: string): Promise<SurveyData | null> {
    try {
      const authorized = await this.isAuthorizedForUser(userUid);
      if (!authorized) return null;

      const db = await this.getFirestore();
      const surveyDocId = await this.resolveDocId(userUid, docId);
      const surveyRef = doc(db, 'survey_data', surveyDocId);
      let surveySnap = await getDoc(surveyRef);
      
      // Fallback: thử tìm với các format khác nếu không tìm thấy
      if (!surveySnap.exists()) {
        // Thử với userUid trực tiếp (legacy)
        const legacyRef = doc(db, 'survey_data', userUid);
        const legacySnap = await getDoc(legacyRef);
        if (legacySnap.exists()) {
          surveySnap = legacySnap;
          // Migrate to su_username format
          try {
            await setDoc(
              surveyRef,
              {
                ...legacySnap.data(),
                userId: userUid,
                migratedFrom: userUid,
                updatedAt: serverTimestamp()
              },
              { merge: true }
            );
            console.log(`🔁 Migrated survey_data/${userUid} -> survey_data/${surveyDocId}`);
          } catch (copyError) {
            console.warn('⚠️ Unable to migrate survey document to new ID:', copyError);
          }
        } else {
          // Thử với format su_userUid (fallback)
          const fallbackDocId = `su_${userUid}`;
          if (fallbackDocId !== surveyDocId) {
            const fallbackRef = doc(db, 'survey_data', fallbackDocId);
            const fallbackSnap = await getDoc(fallbackRef);
            if (fallbackSnap.exists()) {
              surveySnap = fallbackSnap;
              // Migrate to correct su_username format
              try {
                await setDoc(
                  surveyRef,
                  {
                    ...fallbackSnap.data(),
                    userId: userUid,
                    migratedFrom: fallbackDocId,
                    updatedAt: serverTimestamp()
                  },
                  { merge: true }
                );
                console.log(`🔁 Migrated survey_data/${fallbackDocId} -> survey_data/${surveyDocId}`);
              } catch (copyError) {
                console.warn('⚠️ Unable to migrate survey document to new ID:', copyError);
              }
            }
          }
        }
      }
      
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

  async updateSurveyData(userUid: string, data: Partial<SurveyData>, docId?: string): Promise<void> {
    try {
      const authorized = await this.isAuthorizedForUser(userUid);
      if (!authorized) return;

      const db = await this.getFirestore();
      const surveyDocId = await this.resolveDocId(userUid, docId);
      const surveyRef = doc(db, 'survey_data', surveyDocId);
      
      const updateData = {
        ...data,
        updatedAt: serverTimestamp()
      };

      await updateDoc(surveyRef, { ...updateData, userId: userUid });
      
      console.log('✅ Survey data updated in Firebase:', data);
    } catch (error) {
      console.error('❌ Error updating survey data in Firebase:', error);
      throw error;
    }
  }

  async markSurveyCompleted(userUid: string, docId?: string): Promise<void> {
    try {
      const authorized = await this.isAuthorizedForUser(userUid);
      if (!authorized) return;

      const db = await this.getFirestore();
      const surveyDocId = await this.resolveDocId(userUid, docId);
      const surveyRef = doc(db, 'survey_data', surveyDocId);
      
      await updateDoc(surveyRef, {
        userId: userUid,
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

  async markSurveySkipped(userUid: string, docId?: string): Promise<void> {
    try {
      const authorized = await this.isAuthorizedForUser(userUid);
      if (!authorized) return;

      const db = await this.getFirestore();
      const surveyDocId = await this.resolveDocId(userUid, docId);
      const surveyRef = doc(db, 'survey_data', surveyDocId);
      
      await updateDoc(surveyRef, {
        userId: userUid,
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
        // Silently skip backend sync if API_BASE is not configured (normal in dev mode)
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
