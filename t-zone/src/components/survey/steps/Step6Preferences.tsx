import React from 'react';
import { motion } from 'framer-motion';
import NumericInput from '../NumericInput';
import OptionCard from '../OptionCard';
import { SurveyData } from '../../../types/survey';

interface Step6PreferencesProps {
  data: Partial<SurveyData>;
  onUpdate: (data: Partial<SurveyData>) => void;
}

const Step6Preferences: React.FC<Step6PreferencesProps> = ({ data, onUpdate }) => {
  const timeOptions = [
    { value: 'morning', label: 'Sáng sớm', icon: '🌅', description: '5:00 - 9:00' },
    { value: 'afternoon', label: 'Buổi trưa', icon: '☀️', description: '9:00 - 17:00' },
    { value: 'evening', label: 'Chiều tối', icon: '🌆', description: '17:00 - 21:00' },
    { value: 'night', label: 'Tối muộn', icon: '🌙', description: '21:00 - 23:00' }
  ];

  const handleWorkoutDaysChange = (days: number) => {
    onUpdate({ preferred_workout_days: days });
  };

  const handleTimeChange = (time: string) => {
    onUpdate({ preferred_time: time as SurveyData['preferred_time'] });
  };

  return (
    <motion.div
      className="space-y-8"
      initial={{ opacity: 0, x: 50 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -50 }}
      transition={{ duration: 0.5 }}
    >
      <div className="text-center space-y-4">
        <h2 className="text-3xl font-bold text-white">
          Kế hoạch tập luyện
        </h2>
        <p className="text-gray-400 text-lg">
          Thông tin này giúp chúng tôi tạo lịch tập phù hợp với thời gian của bạn
        </p>
      </div>

      <div className="space-y-8">
        {/* Số ngày tập trong tuần */}
        <div>
          <NumericInput
            label="Bạn muốn tập bao nhiêu ngày trong tuần?"
            value={data.preferred_workout_days || 0}
            onChange={handleWorkoutDaysChange}
            placeholder="Nhập số ngày"
            min={1}
            max={7}
            unit="ngày/tuần"
          />
          <div className="mt-2 text-sm text-gray-400">
            💡 Gợi ý: 3-4 ngày/tuần là lý tưởng cho người mới bắt đầu
          </div>
        </div>

        {/* Thời gian tập ưa thích */}
        <div>
          <h3 className="text-xl font-semibold text-white mb-4">
            Thời gian tập ưa thích
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {timeOptions.map((option) => (
              <OptionCard
                key={option.value}
                value={option.value}
                label={option.label}
                icon={option.icon}
                description={option.description}
                isSelected={data.preferred_time === option.value}
                onClick={handleTimeChange}
              />
            ))}
          </div>
        </div>

        <div className="bg-yellow-900/20 border border-yellow-500/30 rounded-xl p-4">
          <div className="flex items-start space-x-3">
            <div className="text-yellow-400 text-xl">ℹ️</div>
            <div className="text-sm text-yellow-300">
              <strong>Lưu ý:</strong> Bước này là tùy chọn. Bạn có thể bỏ qua và cập nhật 
              sau trong cài đặt cá nhân.
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default Step6Preferences;
