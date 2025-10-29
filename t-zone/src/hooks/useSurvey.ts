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
      // Check Firebase for user's survey status
      const firebaseData = await surveyService.getSurveyData(userId);
      
      if (firebaseData) {
        if (firebaseData.survey_completed) {
          setSurveyState(prev => ({
            ...prev,
            isCompleted: true,
            data: firebaseData
          }));
        } else if (firebaseData.survey_skipped) {
          setSurveyState(prev => ({
            ...prev,
            isSkipped: true,
            data: firebaseData
          }));
        } else {
          // Survey in progress, show it
          setSurveyState(prev => ({
            ...prev,
            isVisible: true,
            data: firebaseData
          }));
        }
      } else {
        // Check localStorage as fallback
        const savedData = localStorage.getItem(`survey_${userId}`);
        if (savedData) {
          const data = JSON.parse(savedData);
          if (data.survey_completed) {
            setSurveyState(prev => ({
              ...prev,
              isCompleted: true,
              data
            }));
          } else if (data.survey_skipped) {
            setSurveyState(prev => ({
              ...prev,
              isSkipped: true,
              data
            }));
          }
        } else {
          // New user, show survey
          setSurveyState(prev => ({
            ...prev,
            isVisible: true
          }));
        }
      }
    } catch (error) {
      console.error('Error checking survey status:', error);
      // Fallback to localStorage
      const savedData = localStorage.getItem(`survey_${userId}`);
      if (savedData) {
        const data = JSON.parse(savedData);
        setSurveyState(prev => ({
          ...prev,
          data
        }));
      }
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
      localStorage.setItem(`survey_${userId}`, JSON.stringify(data));
    }

    // Save to Firebase and sync to backend
    try {
      await surveyService.saveSurveyData(userId || 'anonymous', data);
      await surveyService.markSurveyCompleted(userId || 'anonymous');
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
      localStorage.setItem(`survey_${userId}`, JSON.stringify(skippedData));
    }

    // Save to Firebase
    try {
      await surveyService.saveSurveyData(userId || 'anonymous', skippedData);
      await surveyService.markSurveySkipped(userId || 'anonymous');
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
        await surveyService.updateSurveyData(userId, data);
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
