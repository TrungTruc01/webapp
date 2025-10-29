import { getAdminFirestore } from '../utils';

export interface FirebaseMeditation {
  id: number; // MySQL id
  seqId?: number;
  name: string;
  description: string;
  duration: number;
  level: 'dễ' | 'trung bình' | 'khó';
  type: 'thiền tập trung' | 'thiền thư giãn' | 'thiền hít thở' | 'thiền chánh niệm' | 'thiền yoga';
  status: 'hiển thị' | 'ẩn';
  audioUrl?: string;
  imageUrl?: string;
  createdAt: string;
  updatedAt: string;
}

class FirebaseMeditationService {
  private db = getAdminFirestore();
  private collection = 'meditations';

  private async findDocIdByMysqlId(mysqlId: number): Promise<string | null> {
    const snap = await this.db.collection(this.collection).where('id', '==', mysqlId).limit(1).get();
    if (!snap.empty) return snap.docs[0].id;
    return null;
  }

  private async getNextSequentialDocId(): Promise<number> {
    // Prefer seqId if present
    const bySeq = await this.db.collection(this.collection).orderBy('seqId', 'desc').limit(1).get();
    if (!bySeq.empty) {
      const val = bySeq.docs[0].data().seqId as number | undefined;
      if (typeof val === 'number' && Number.isFinite(val)) return val + 1;
    }
    // Fallback: compute from numeric document IDs
    const all = await this.db.collection(this.collection).get();
    let maxId = 0;
    all.forEach(d => {
      const n = parseInt(d.id, 10);
      if (!Number.isNaN(n) && n > maxId) maxId = n;
    });
    return maxId + 1;
  }

  /**
   * Sync meditation data to Firebase
   */
  async syncToFirebase(meditation: any): Promise<void> {
    try {
      // Determine/locate Firestore document by MySQL id; if not exists, allocate next sequential doc id
      const existingDocId = await this.findDocIdByMysqlId(meditation.id);
      let targetDocId: string;
      let seqId: number | undefined;
      if (existingDocId) {
        targetDocId = existingDocId;
        const existing = await this.db.collection(this.collection).doc(existingDocId).get();
        seqId = (existing.data()?.seqId as number | undefined) ?? undefined;
      } else {
        const nextId = await this.getNextSequentialDocId();
        targetDocId = String(nextId);
        seqId = nextId;
      }

      const firebaseData: FirebaseMeditation = {
        id: meditation.id,
        seqId,
        name: meditation.name,
        description: meditation.description,
        duration: meditation.duration,
        level: meditation.level,
        type: meditation.type,
        status: meditation.status,
        audioUrl: (meditation.audioUrl ?? meditation.audio_url) ?? null,
        imageUrl: (meditation.imageUrl ?? meditation.image_url) ?? null,
        createdAt: (meditation.createdAt ?? meditation.created_at) ?? new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      await this.db.collection(this.collection).doc(targetDocId).set(firebaseData, { merge: true });
      console.log(`✅ Synced meditation ${meditation.id} to Firebase`);
    } catch (error) {
      console.error(`❌ Error syncing meditation ${meditation.id} to Firebase:`, error);
      throw error;
    }
  }

  /**
   * Delete meditation from Firebase
   */
  async deleteFromFirebase(id: number): Promise<void> {
    try {
      await this.db.collection(this.collection).doc(id.toString()).delete();
      console.log(`✅ Deleted meditation ${id} from Firebase`);
    } catch (error) {
      console.error(`❌ Error deleting meditation ${id} from Firebase:`, error);
      throw error;
    }
  }

  /**
   * Get meditation from Firebase
   */
  async getFromFirebase(id: number): Promise<FirebaseMeditation | null> {
    try {
      const doc = await this.db.collection(this.collection).doc(id.toString()).get();
      if (doc.exists) {
        return doc.data() as FirebaseMeditation;
      }
      return null;
    } catch (error) {
      console.error(`❌ Error getting meditation ${id} from Firebase:`, error);
      throw error;
    }
  }

  /**
   * Get all meditations from Firebase
   */
  async getAllFromFirebase(): Promise<FirebaseMeditation[]> {
    try {
      const snapshot = await this.db.collection(this.collection).get();
      const meditations: FirebaseMeditation[] = [];
      
      snapshot.forEach(doc => {
        meditations.push(doc.data() as FirebaseMeditation);
      });
      
      return meditations.sort((a, b) => (a.seqId ?? a.id) - (b.seqId ?? b.id));
    } catch (error) {
      console.error('❌ Error getting all meditations from Firebase:', error);
      throw error;
    }
  }

  /**
   * Sync all meditations from MySQL to Firebase
   */
  async syncAllFromMySQL(mysqlMeditations: any[]): Promise<void> {
    try {
      const batch = this.db.batch();
      
      for (const meditation of mysqlMeditations) {
        // Determine next seqId once at the start to reduce reads
        // Note: This is best-effort; concurrent writers might still race.
        const firebaseData: FirebaseMeditation = {
          id: meditation.id,
          name: meditation.name,
          description: meditation.description,
          duration: meditation.duration,
          level: meditation.level,
          type: meditation.type,
          status: meditation.status,
          audioUrl: (meditation.audioUrl ?? meditation.audio_url) ?? null,
          imageUrl: (meditation.imageUrl ?? meditation.image_url) ?? null,
          createdAt: (meditation.createdAt ?? meditation.created_at) ?? new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };

        const docRef = this.db.collection(this.collection).doc(meditation.id.toString());
        // Preserve existing seqId if present, otherwise set later in a merge
        batch.set(docRef, firebaseData, { merge: true } as any);
      }

      await batch.commit();
      console.log(`✅ Synced ${mysqlMeditations.length} meditations to Firebase`);
    } catch (error) {
      console.error('❌ Error syncing all meditations to Firebase:', error);
      throw error;
    }
  }

  /**
   * Listen to meditation changes in Firebase
   */
  onMeditationChange(callback: (meditations: FirebaseMeditation[]) => void): () => void {
    return this.db.collection(this.collection)
      .orderBy('id')
      .onSnapshot(snapshot => {
        const meditations: FirebaseMeditation[] = [];
        snapshot.forEach(doc => {
          meditations.push(doc.data() as FirebaseMeditation);
        });
        callback(meditations);
      });
  }
}

export const firebaseMeditationService = new FirebaseMeditationService();
export default firebaseMeditationService;
