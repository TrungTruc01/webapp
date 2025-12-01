import { useState, useEffect } from 'react';
import { SurveyData, SurveyState } from '../types/survey';
import { surveyService } from '../services/surveyService';

interface UseSurveyReturn {
  surveyState: SurveyState;
  showSurvey: () => void;
  hideSurvey: () => void;
  completeSurvey: (data: SurveyData) => void;
  skipSurvey: () => void;
  updateSurveyData: (data: Partial<SurveyData>) => void;
}

// Chuẩn hóa dữ liệu trước khi lưu: giữ nguyên các enum theo type để tránh lỗi TS
function normalizeSurveyValues<T extends Partial<SurveyData>>(data: T): T {
  return data;
}

const buildSurveyDocId = (userId?: string, username?: string | null): string | undefined => {
  if (username && username.trim()) {
    return `su_${username.trim()}`;
  }
  return userId;
};

export const useSurvey = (userId?: string, username?: string | null): UseSurveyReturn => {
  const [surveyState, setSurveyState] = useState<SurveyState>({
    currentStep: 1,
    totalSteps: 7,
    data: {},
    isVisible: false,
    isCompleted: false,
    isSkipped: false
  });

  // Check if user needs to complete survey
  useEffect(() => {
    const docId = buildSurveyDocId(userId, username);
    if (userId && docId) {
      checkSurveyStatus(userId, docId);
    }
  }, [userId, username]);

  const checkSurveyStatus = async (uid: string, docId: string) => {
    try {
      // Luôn kiểm tra trực tiếp trên Firestore (bỏ qua cached/localStorage nếu muốn logic bắt buộc khảo sát)
      const firebaseData = await surveyService.getSurveyData(uid, docId);
      if (firebaseData) {
        if (firebaseData.survey_completed) {
          setSurveyState(prev => ({
            ...prev,
            isCompleted: true,
            isVisible: false,
            data: firebaseData
          }));
        } else if (firebaseData.survey_skipped) {
          setSurveyState(prev => ({
            ...prev,
            isSkipped: true,
            isVisible: false,
            data: firebaseData
          }));
        } else {
          // Đã có doc nhưng chưa xong/bỏ qua, vẫn hiện
          setSurveyState(prev => ({
            ...prev,
            isVisible: true,
            data: firebaseData
          }));
        }
      } else {
        // Không có doc: bắt buộc hiện khảo sát
        setSurveyState(prev => ({
          ...prev,
          isCompleted: false,
          isSkipped: false,
          isVisible: true,
          data: {}
        }));
      }
    } catch (error) {
      console.error('Error checking survey status:', error);
      setSurveyState(prev => ({
        ...prev,
        isVisible: true,
        data: {}
      }));
    }
  };

  const showSurvey = () => {
    setSurveyState(prev => ({
      ...prev,
      isVisible: true
    }));
  };

  const hideSurvey = () => {
    setSurveyState(prev => ({
      ...prev,
      isVisible: false
    }));
  };

  const completeSurvey = async (data: SurveyData) => {
    console.log('[useSurvey] completeSurvey called:', { userId, username, data });
    
    setSurveyState(prev => ({
      ...prev,
      data,
      isCompleted: true,
      isSkipped: false,
      isVisible: false
    }));

    const docId = buildSurveyDocId(userId, username);
    console.log('[useSurvey] Built docId:', { userId, username, docId });

    // Save to localStorage as backup
    if (docId) {
      localStorage.setItem(`survey_${docId}`, JSON.stringify(normalizeSurveyValues(data)));
      console.log('[useSurvey] Saved to localStorage:', docId);
    }

    // Save to Firebase and sync to backend ONLY when user is authenticated
    try {
      if (!userId) {
        console.warn('[useSurvey] Cannot save survey - missing userId');
        alert('Bạn cần đăng nhập để lưu khảo sát.');
        return;
      }
      
      if (!docId) {
        console.warn('[useSurvey] Cannot save survey - missing docId (username may be missing)');
        // Try to save with userId as fallback - surveyService will handle it
        const vnData = normalizeSurveyValues(data);
        await surveyService.saveSurveyData(userId, vnData);
        await surveyService.markSurveyCompleted(userId);
        console.log('[useSurvey] Survey data saved with userId fallback');
        return;
      }
      
      console.log('[useSurvey] Saving survey data to Firebase:', { userId, docId, dataKeys: Object.keys(data) });
      const vnData = normalizeSurveyValues(data);
      await surveyService.saveSurveyData(userId, vnData, docId);
      await surveyService.markSurveyCompleted(userId, docId);
      console.log('[useSurvey] ✅ Survey data saved successfully');
    } catch (error: any) {
      console.error('❌ Error saving survey to Firebase:', error);
      // Show error to user
      const errorMessage = error?.message || error?.code || 'Lỗi không xác định';
      alert(`Lỗi khi lưu khảo sát: ${errorMessage}\n\nVui lòng kiểm tra console để biết thêm chi tiết.`);
      // Data is still saved in localStorage, so user experience is not affected
    }
  };

  const skipSurvey = async () => {
    const skippedData: SurveyData = {
      ...surveyState.data,
      survey_completed: false,
      survey_skipped: true
    } as SurveyData;

    setSurveyState(prev => ({
      ...prev,
      data: skippedData,
      isCompleted: false,
      isSkipped: true,
      isVisible: false
    }));

    const docId = buildSurveyDocId(userId, username);

    // Save to localStorage as backup
    if (docId) {
      localStorage.setItem(`survey_${docId}`, JSON.stringify(normalizeSurveyValues(skippedData)));
    }

    // Save to Firebase ONLY when user is authenticated
    try {
      if (userId && docId) {
        const vnData = normalizeSurveyValues(skippedData);
        await surveyService.saveSurveyData(userId, vnData, docId);
        await surveyService.markSurveySkipped(userId, docId);
      }
    } catch (error) {
      console.error('Error saving skipped survey to Firebase:', error);
    }
  };

  const updateSurveyData = async (data: Partial<SurveyData>) => {
    setSurveyState(prev => ({
      ...prev,
      data: { ...prev.data, ...data }
    }));

    // Auto-save to Firebase if user is logged in
    const docId = buildSurveyDocId(userId, username);
    if (userId && docId && Object.keys(data).length > 0) {
      try {
        await surveyService.updateSurveyData(userId, normalizeSurveyValues(data), docId);
      } catch (error) {
        console.error('Error auto-saving survey data to Firebase:', error);
      }
    }
  };

  return {
    surveyState,
    showSurvey,
    hideSurvey,
    completeSurvey,
    skipSurvey,
    updateSurveyData
  };
};
