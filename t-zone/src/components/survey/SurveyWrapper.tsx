import React from 'react';
import { SurveyProvider, SurveyPrompt } from './index';

interface SurveyWrapperProps {
  children: React.ReactNode;
  userId?: string;
  showPrompt?: boolean;
}

const SurveyWrapper: React.FC<SurveyWrapperProps> = ({ 
  children, 
  userId = 'default-user',
  showPrompt = true 
}) => {
  return (
    <SurveyProvider userId={userId}>
      {children}
      {showPrompt && <SurveyPrompt />}
    </SurveyProvider>
  );
};

export default SurveyWrapper;
