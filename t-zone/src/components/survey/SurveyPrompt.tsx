import React from 'react';
import { motion } from 'framer-motion';
import { useSurveyContext } from './SurveyProvider';

interface SurveyPromptProps {
  className?: string;
}

const SurveyPrompt: React.FC<SurveyPromptProps> = ({ className = '' }) => {
  const { showSurvey, surveyState, skipSurvey } = useSurveyContext();

  // Don't show if survey is completed or skipped
  if (surveyState.isCompleted || surveyState.isSkipped) {
    return null;
  }

  return (
    <motion.div
      className={`tz-card p-6 bg-gradient-to-r from-mint-500/10 to-blue-500/10 border-mint-500/30 ${className}`}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <div className="w-12 h-12 bg-mint-500 rounded-full flex items-center justify-center">
            <span className="text-white font-bold text-xl">🎯</span>
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white mb-1">
              Hoàn thành khảo sát cá nhân hóa
            </h3>
            <p className="text-sm text-gray-300">
              Giúp chúng tôi hiểu về mục tiêu sức khỏe của bạn để tạo trải nghiệm tốt nhất
            </p>
          </div>
        </div>
        
        <div className="flex items-center space-x-3">
          <button
            onClick={showSurvey}
            className="
              bg-mint-500 hover:bg-mint-600 text-white font-medium py-2 px-4 rounded-lg
              transition-all duration-200 transform hover:scale-105
            "
          >
            Bắt đầu
          </button>
          <button
            onClick={skipSurvey}
            className="
              text-gray-400 hover:text-white text-sm font-medium
              transition-colors duration-200
            "
          >
            Bỏ qua
          </button>
        </div>
      </div>
    </motion.div>
  );
};

export default SurveyPrompt;
