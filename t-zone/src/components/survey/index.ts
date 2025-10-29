// Main components
export { default as SurveyModal } from './SurveyModal';
export { default as SurveyProvider, useSurveyContext } from './SurveyProvider';
export { default as SurveyPrompt } from './SurveyPrompt';

// Step components
export { default as Step1GenderAge } from './steps/Step1GenderAge';
export { default as Step2BodyInfo } from './steps/Step2BodyInfo';
export { default as Step3ActivityLevel } from './steps/Step3ActivityLevel';
export { default as Step4DietHabits } from './steps/Step4DietHabits';
export { default as Step5HealthGoals } from './steps/Step5HealthGoals';
export { default as Step6Preferences } from './steps/Step6Preferences';
export { default as Step7Summary } from './steps/Step7Summary';

// UI components
export { default as ProgressBar } from './ProgressBar';
export { default as OptionCard } from './OptionCard';
export { default as NumericInput } from './NumericInput';
export { default as MultiSelectChips } from './MultiSelectChips';
export { default as ConfettiAnimation } from './ConfettiAnimation';

// Hooks
export { useSurvey } from '../../hooks/useSurvey';

// Types
export type { SurveyData, SurveyState } from '../../types/survey';
