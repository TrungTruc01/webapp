import React from 'react';
import { motion } from 'framer-motion';
import { SurveyProvider, useSurveyContext } from './index';

const SurveyTestContent: React.FC = () => {
  const { showSurvey, surveyState, hideSurvey } = useSurveyContext();

  return (
    <div className="min-h-screen bg-gray-900 p-8">
      <div className="max-w-4xl mx-auto">
        <motion.div
          className="text-center mb-8"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <h1 className="text-4xl font-bold text-white mb-4">
            🎯 Survey System Test
          </h1>
          <p className="text-gray-400 text-lg">
            Test hệ thống khảo sát cá nhân hóa
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Survey Status */}
          <motion.div
            className="bg-gray-800 rounded-xl p-6 border border-gray-700"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            <h3 className="text-xl font-semibold text-white mb-4">
              Trạng thái khảo sát
            </h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-400">Hiển thị:</span>
                <span className={`font-medium ${surveyState.isVisible ? 'text-green-400' : 'text-red-400'}`}>
                  {surveyState.isVisible ? 'Có' : 'Không'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Hoàn thành:</span>
                <span className={`font-medium ${surveyState.isCompleted ? 'text-green-400' : 'text-red-400'}`}>
                  {surveyState.isCompleted ? 'Có' : 'Không'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Bỏ qua:</span>
                <span className={`font-medium ${surveyState.isSkipped ? 'text-yellow-400' : 'text-red-400'}`}>
                  {surveyState.isSkipped ? 'Có' : 'Không'}
                </span>
              </div>
            </div>
          </motion.div>

          {/* Survey Data */}
          <motion.div
            className="bg-gray-800 rounded-xl p-6 border border-gray-700"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <h3 className="text-xl font-semibold text-white mb-4">
              Dữ liệu khảo sát
            </h3>
            <div className="space-y-2 text-sm">
              {Object.keys(surveyState.data).length > 0 ? (
                Object.entries(surveyState.data).map(([key, value]) => (
                  <div key={key} className="flex justify-between">
                    <span className="text-gray-400">{key}:</span>
                    <span className="text-white">
                      {Array.isArray(value) ? value.join(', ') : String(value)}
                    </span>
                  </div>
                ))
              ) : (
                <div className="text-gray-500">Chưa có dữ liệu</div>
              )}
            </div>
          </motion.div>

          {/* Actions */}
          <motion.div
            className="bg-gray-800 rounded-xl p-6 border border-gray-700"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
          >
            <h3 className="text-xl font-semibold text-white mb-4">
              Hành động
            </h3>
            <div className="space-y-3">
              <button
                onClick={showSurvey}
                className="w-full bg-mint-500 hover:bg-mint-600 text-white font-medium py-2 px-4 rounded-lg transition-colors"
              >
                Hiển thị khảo sát
              </button>
              
              <button
                onClick={hideSurvey}
                className="w-full bg-gray-600 hover:bg-gray-700 text-white font-medium py-2 px-4 rounded-lg transition-colors"
              >
                Ẩn khảo sát
              </button>
              
              <button
                onClick={() => {
                  localStorage.removeItem('survey_draft');
                  localStorage.removeItem('survey_default-user');
                  window.location.reload();
                }}
                className="w-full bg-red-600 hover:bg-red-700 text-white font-medium py-2 px-4 rounded-lg transition-colors"
              >
                Reset dữ liệu
              </button>
            </div>
          </motion.div>
        </div>

        {/* Instructions */}
        <motion.div
          className="mt-8 bg-blue-900/20 border border-blue-500/30 rounded-xl p-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.4 }}
        >
          <h3 className="text-lg font-semibold text-blue-400 mb-3">
            📋 Hướng dẫn test
          </h3>
          <div className="text-sm text-blue-300 space-y-2">
            <p>1. Nhấn "Hiển thị khảo sát" để mở modal khảo sát</p>
            <p>2. Điền thông tin qua các bước (có thể bỏ qua bước 6)</p>
            <p>3. Xem tóm tắt ở bước cuối và hoàn tất</p>
            <p>4. Kiểm tra trạng thái và dữ liệu được lưu</p>
            <p>5. Nhấn "Reset dữ liệu" để test lại</p>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

const SurveyTestPage: React.FC = () => {
  return (
    <SurveyProvider userId="test-user">
      <SurveyTestContent />
    </SurveyProvider>
  );
};

export default SurveyTestPage;
