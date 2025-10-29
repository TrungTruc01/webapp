import React from 'react';
import { SurveyProvider, useSurveyContext } from './index';

const SurveyDemoContent: React.FC = () => {
  const { showSurvey, surveyState } = useSurveyContext();

  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-gray-800 rounded-xl p-8 text-center">
        <div className="mb-6">
          <div className="w-16 h-16 bg-mint-500 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-white font-bold text-2xl">T</span>
          </div>
          <h1 className="text-2xl font-bold text-white mb-2">
            Chào mừng đến với T-Zone!
          </h1>
          <p className="text-gray-400">
            Hãy hoàn thành khảo sát ngắn để chúng tôi có thể cá nhân hóa trải nghiệm cho bạn.
          </p>
        </div>

        <div className="space-y-4">
          <button
            onClick={showSurvey}
            className="w-full bg-mint-500 hover:bg-mint-600 text-white font-bold py-3 px-6 rounded-lg transition-colors"
          >
            Bắt đầu khảo sát
          </button>
          
          <div className="text-sm text-gray-400">
            Chỉ mất 2 phút để hoàn thành
          </div>
        </div>

        {surveyState.isCompleted && (
          <div className="mt-6 p-4 bg-green-900/20 border border-green-500/30 rounded-lg">
            <div className="text-green-400 font-medium">
              ✅ Khảo sát đã hoàn thành!
            </div>
          </div>
        )}

        {surveyState.isSkipped && (
          <div className="mt-6 p-4 bg-yellow-900/20 border border-yellow-500/30 rounded-lg">
            <div className="text-yellow-400 font-medium">
              ⏭️ Khảo sát đã bỏ qua
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const SurveyDemo: React.FC = () => {
  return (
    <SurveyProvider userId="demo-user">
      <SurveyDemoContent />
    </SurveyProvider>
  );
};

export default SurveyDemo;
