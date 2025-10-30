import React, { createContext, useContext, ReactNode } from 'react';
import { useSurvey } from '../../hooks/useSurvey';
import SurveyModal from './SurveyModal';
import ConfettiAnimation from './ConfettiAnimation';
import { SurveyData } from '../../types/survey';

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

interface SurveyProviderProps {
  children: ReactNode;
  userId?: string;
}

export const SurveyProvider: React.FC<SurveyProviderProps> = ({ 
  children, 
  userId 
}) => {
  const {
    surveyState,
    showSurvey,
    hideSurvey,
    completeSurvey,
    skipSurvey,
    updateSurveyData
  } = useSurvey(userId);

  const [showConfetti, setShowConfetti] = React.useState(false);

  const handleCompleteSurvey = (data: SurveyData) => {
    completeSurvey(data);
    setShowConfetti(true);
  };

  const handleConfettiComplete = () => {
    setShowConfetti(false);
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
    </SurveyContext.Provider>
  );
};

export const useSurveyContext = (): SurveyContextType => {
  const context = useContext(SurveyContext);
  if (!context) {
    throw new Error('useSurveyContext must be used within a SurveyProvider');
  }
  return context;
};

export default SurveyProvider;
