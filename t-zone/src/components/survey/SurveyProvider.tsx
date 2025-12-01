import React, { createContext, useContext, ReactNode } from 'react';
import { useSurvey } from '../../hooks/useSurvey';
import SurveyModal from './SurveyModal';
import ConfettiAnimation from './ConfettiAnimation';
import { SurveyData } from '../../types/survey';
import AiPersonalityModal, { AiMode } from './AiPersonalityModal';
import { useUserData } from '../../services/userData';

interface SurveyContextType {
  showSurvey: () => void;
  hideSurvey: () => void;
  completeSurvey: (data: SurveyData) => void;
  skipSurvey: () => void;
  updateSurveyData: (data: Partial<SurveyData>) => void;
  surveyState: {
    isVisible: boolean;
    isCompleted: boolean;
    isSkipped: boolean;
    data: Partial<SurveyData>;
  };
}

const SurveyContext = createContext<SurveyContextType | undefined>(undefined);

const warnMissingProvider = (() => {
  let warned = false;
  return () => {
    if (!warned) {
      console.warn('⚠️ Survey components are being used outside of <SurveyProvider>. Rendering fallback context.');
      warned = true;
    }
  };
})();

const fallbackContext: SurveyContextType = {
  showSurvey: () => warnMissingProvider(),
  hideSurvey: () => warnMissingProvider(),
  completeSurvey: () => warnMissingProvider(),
  skipSurvey: () => warnMissingProvider(),
  updateSurveyData: () => warnMissingProvider(),
  surveyState: {
    isVisible: false,
    isCompleted: false,
    isSkipped: false,
    data: {}
  }
};

interface SurveyProviderProps {
  children: ReactNode;
  userId?: string;
}

export const SurveyProvider: React.FC<SurveyProviderProps> = ({ 
  children, 
  userId 
}) => {
  const { data: userData, save, username } = useUserData();
  const {
    surveyState,
    showSurvey,
    hideSurvey,
    completeSurvey,
    skipSurvey,
    updateSurveyData
  } = useSurvey(userId, username);

  const [showConfetti, setShowConfetti] = React.useState(false);
  const [showAiModal, setShowAiModal] = React.useState(false);
  const [aiModeSaving, setAiModeSaving] = React.useState<AiMode | null>(null);

  const handleCompleteSurvey = (data: SurveyData) => {
    completeSurvey(data);
    setShowConfetti(true);
    const existingAiMode = (userData?.preferences as { aiMode?: AiMode } | undefined)?.aiMode;
    if (!existingAiMode && userId) {
      setShowAiModal(true);
    }
  };

  const handleConfettiComplete = () => {
    setShowConfetti(false);
  };

  const handleAiModeSelect = async (mode: AiMode) => {
    if (!userId) {
      setShowAiModal(false);
      return;
    }

    setAiModeSaving(mode);
    try {
      const currentPrefs = (userData?.preferences || {}) as Record<string, unknown>;
      await save({ preferences: { ...currentPrefs, aiMode: mode } });
      try {
        const stored = JSON.parse(localStorage.getItem('tz-preferences') || '{}');
        localStorage.setItem('tz-preferences', JSON.stringify({ ...stored, aiMode: mode }));
      } catch {}
    } catch (error) {
      console.error('Failed to save AI mode after survey completion:', error);
    } finally {
      setAiModeSaving(null);
      setShowAiModal(false);
    }
  };

  const contextValue: SurveyContextType = {
    showSurvey,
    hideSurvey,
    completeSurvey: handleCompleteSurvey,
    skipSurvey,
    updateSurveyData,
    surveyState: {
      isVisible: surveyState.isVisible,
      isCompleted: surveyState.isCompleted,
      isSkipped: surveyState.isSkipped,
      data: surveyState.data
    }
  };

  return (
    <SurveyContext.Provider value={contextValue}>
      {children}
      
      <SurveyModal
        isVisible={surveyState.isVisible || (!surveyState.isCompleted && !surveyState.isSkipped)}
        onClose={hideSurvey}
        onComplete={handleCompleteSurvey}
        onSkip={skipSurvey}
        initialData={surveyState.data}
      />
      
      <ConfettiAnimation
        isVisible={showConfetti}
        onComplete={handleConfettiComplete}
      />

      <AiPersonalityModal
        open={showAiModal}
        currentMode={(userData?.preferences as { aiMode?: AiMode } | undefined)?.aiMode}
        savingMode={aiModeSaving}
        onClose={() => setShowAiModal(false)}
        onSelect={handleAiModeSelect}
      />
    </SurveyContext.Provider>
  );
};

export const useSurveyContext = (): SurveyContextType => {
  const context = useContext(SurveyContext);
  if (!context) {
    warnMissingProvider();
    return fallbackContext;
  }
  return context;
};

export default SurveyProvider;
