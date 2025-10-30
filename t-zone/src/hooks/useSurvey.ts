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

export const useSurvey = (userId?: string): UseSurveyReturn => {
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
    if (userId) {
      checkSurveyStatus(userId);
    }
  }, [userId]);

  const checkSurveyStatus = async (userId: string) => {
    try {
      // Luôn kiểm tra trực tiếp trên Firestore (bỏ qua cached/localStorage nếu muốn logic bắt buộc khảo sát)
      const firebaseData = await surveyService.getSurveyData(userId);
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
    setSurveyState(prev => ({
      ...prev,
      data,
      isCompleted: true,
      isSkipped: false,
      isVisible: false
    }));

    // Save to localStorage as backup
    if (userId) {
      localStorage.setItem(`survey_${userId}`, JSON.stringify(normalizeSurveyValues(data)));
    }

    // Save to Firebase and sync to backend ONLY when user is authenticated
    try {
      if (userId) {
        const vnData = normalizeSurveyValues(data);
        await surveyService.saveSurveyData(userId, vnData);
        await surveyService.markSurveyCompleted(userId);
      }
    } catch (error) {
      console.error('Error saving survey to Firebase:', error);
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

    // Save to localStorage as backup
    if (userId) {
      localStorage.setItem(`survey_${userId}`, JSON.stringify(normalizeSurveyValues(skippedData)));
    }

    // Save to Firebase ONLY when user is authenticated
    try {
      if (userId) {
        const vnData = normalizeSurveyValues(skippedData);
        await surveyService.saveSurveyData(userId, vnData);
        await surveyService.markSurveySkipped(userId);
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
    if (userId && Object.keys(data).length > 0) {
      try {
        await surveyService.updateSurveyData(userId, normalizeSurveyValues(data));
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
