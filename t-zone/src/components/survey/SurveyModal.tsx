import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import ProgressBar from './ProgressBar';
import Step1GenderAge from './steps/Step1GenderAge';
import Step2BodyInfo from './steps/Step2BodyInfo';
import Step3ActivityLevel from './steps/Step3ActivityLevel';
import Step4DietHabits from './steps/Step4DietHabits';
import Step5HealthGoals from './steps/Step5HealthGoals';
import Step6Preferences from './steps/Step6Preferences';
import Step7Summary from './steps/Step7Summary';
import { SurveyData } from '../../types/survey';

interface SurveyModalProps {
  isVisible: boolean;
  onClose: () => void;
  onComplete: (data: SurveyData) => void;
  onSkip: () => void;
  initialData?: Partial<SurveyData>;
}

const SurveyModal: React.FC<SurveyModalProps> = ({
  isVisible,
  onClose,
  onComplete,
  onSkip,
  initialData = {}
}) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [surveyData, setSurveyData] = useState<Partial<SurveyData>>({});
  const [isAnimating, setIsAnimating] = useState(false);

  const totalSteps = 7;

  // Reset state when modal opens/closes
  useEffect(() => {
    if (isVisible) {
      // Reset to step 1 when modal opens
      setCurrentStep(1);
      
      // Only use initialData if it's not empty and doesn't contain completed survey
      const hasInitialData = initialData && Object.keys(initialData).length > 0;
      const isCompleted = initialData?.survey_completed === true;
      
      if (hasInitialData && !isCompleted) {
        // Use initialData if provided and not completed
        setSurveyData(initialData);
      } else {
        // Otherwise, try to load draft from localStorage
        const savedDraft = localStorage.getItem('survey_draft');
        if (savedDraft) {
          try {
            const draftData = JSON.parse(savedDraft);
            setSurveyData(draftData);
          } catch (error) {
            console.error('Error loading survey draft:', error);
            setSurveyData({});
          }
        } else {
          // Reset to empty if no draft
          setSurveyData({});
        }
      }
    } else {
      // Reset when modal closes
      setCurrentStep(1);
      // Don't clear surveyData here to preserve draft
    }
  }, [isVisible, initialData]);

  // Auto-save to localStorage (only if not completed)
  useEffect(() => {
    if (Object.keys(surveyData).length > 0 && !surveyData.survey_completed) {
      localStorage.setItem('survey_draft', JSON.stringify(surveyData));
    }
  }, [surveyData]);

  const steps = [
    { id: 1, title: 'Giới tính & Tuổi', component: Step1GenderAge },
    { id: 2, title: 'Thông tin cơ thể', component: Step2BodyInfo },
    { id: 3, title: 'Mức độ hoạt động', component: Step3ActivityLevel },
    { id: 4, title: 'Thói quen ăn uống', component: Step4DietHabits },
    { id: 5, title: 'Mục tiêu sức khỏe', component: Step5HealthGoals },
    { id: 6, title: 'Kế hoạch tập luyện', component: Step6Preferences },
    { id: 7, title: 'Tóm tắt', component: Step7Summary }
  ];

  const handleDataUpdate = (newData: Partial<SurveyData>) => {
    setSurveyData(prev => ({ ...prev, ...newData }));
  };

  const handleNext = () => {
    if (currentStep < totalSteps) {
      setIsAnimating(true);
      setTimeout(() => {
        setCurrentStep(prev => prev + 1);
        setIsAnimating(false);
      }, 300);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      setIsAnimating(true);
      setTimeout(() => {
        setCurrentStep(prev => prev - 1);
        setIsAnimating(false);
      }, 300);
    }
  };

  const handleEdit = (step: number) => {
    setIsAnimating(true);
    setTimeout(() => {
      setCurrentStep(step);
      setIsAnimating(false);
    }, 300);
  };

  const handleComplete = () => {
    const completedData: SurveyData = {
      ...surveyData,
      survey_completed: true,
      survey_skipped: false,
      completed_at: new Date()
    } as SurveyData;

    // Clear draft from localStorage
    localStorage.removeItem('survey_draft');
    
    // Reset state after completing
    setSurveyData({});
    setCurrentStep(1);
    
    onComplete(completedData);
  };

  const handleSkip = () => {
    // const _skippedData: SurveyData = {
    //   ...surveyData,
    //   survey_completed: false,
    //   survey_skipped: true
    // } as SurveyData;

    onSkip();
  };

  const canProceed = () => {
    switch (currentStep) {
      case 1:
        return surveyData.gender && surveyData.age && surveyData.age > 0;
      case 2:
        return surveyData.height_cm && surveyData.weight_kg && surveyData.height_cm > 0 && surveyData.weight_kg > 0;
      case 3:
        return surveyData.activity_level;
      case 4:
        return surveyData.diet_type;
      case 5:
        return surveyData.goals && surveyData.goals.length > 0;
      case 6:
        return true; // Optional step
      case 7:
        return true;
      default:
        return false;
    }
  };

  const CurrentStepComponent = steps.find(step => step.id === currentStep)?.component;

  if (!isVisible) return null;

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
        data-survey-modal="true"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.3 }}
      >
        <motion.div
          className="
            w-full max-w-4xl max-h-[90vh] bg-gray-900 rounded-2xl shadow-2xl
            border border-gray-700 overflow-hidden
          "
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          transition={{ duration: 0.3 }}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-700">
            <div className="flex items-center space-x-4">
              <div className="w-10 h-10 bg-mint-500 rounded-full flex items-center justify-center">
                <span className="text-white font-bold text-lg">T</span>
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">Khảo sát cá nhân hóa</h1>
                <p className="text-sm text-gray-400">Bước {currentStep} / {totalSteps}</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-700 rounded-lg transition-colors"
            >
              <X className="w-6 h-6 text-gray-400" />
            </button>
          </div>

          {/* Progress Bar */}
          <div className="px-6 py-4">
            <ProgressBar
              currentStep={currentStep}
              totalSteps={totalSteps}
            />
          </div>

          {/* Content */}
          <div
            className="px-6 pb-24 overflow-y-auto"
            style={{ maxHeight: 'calc(90vh - 220px)', paddingBottom: 'max(6rem, env(safe-area-inset-bottom))' }}
          >
            <AnimatePresence mode="wait">
              {!isAnimating && CurrentStepComponent && (
                <CurrentStepComponent
                  key={currentStep}
                  data={surveyData as SurveyData}
                  onUpdate={handleDataUpdate}
                  onComplete={handleComplete}
                  onEdit={handleEdit}
                />
              )}
            </AnimatePresence>

            {/* Action buttons placed right under step content */}
            {currentStep < 7 && (
              <div className="mt-8 flex items-center justify-between border-t border-gray-700 pt-6">
                <button
                  onClick={handleSkip}
                  className="text-gray-400 hover:text-white transition-colors"
                >
                  Bỏ qua tạm thời
                </button>

                <div className="flex items-center space-x-4">
                  {currentStep > 1 && (
                    <button
                      onClick={handlePrevious}
                      className="px-6 py-2 border border-gray-600 text-gray-300 rounded-lg hover:bg-gray-700 transition-colors"
                    >
                      Quay lại
                    </button>
                  )}

                  <button
                    onClick={handleNext}
                    disabled={!canProceed()}
                    className={`
                      px-6 py-2 rounded-lg font-medium transition-all duration-200
                      ${canProceed()
                        ? 'bg-mint-500 hover:bg-mint-600 text-white transform hover:scale-105'
                        : 'bg-gray-700 text-gray-500 cursor-not-allowed'
                      }
                    `}
                  >
                    {currentStep === totalSteps - 1 ? 'Xem tóm tắt' : 'Tiếp tục'}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Footer removed; actions now inside content */}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default SurveyModal;
