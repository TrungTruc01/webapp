import React from 'react';
import { motion } from 'framer-motion';
import OptionCard from '../OptionCard';
import { SurveyData } from '../../../types/survey';

interface Step3ActivityLevelProps {
  data: Partial<SurveyData>;
  onUpdate: (data: Partial<SurveyData>) => void;
}

const Step3ActivityLevel: React.FC<Step3ActivityLevelProps> = ({ data, onUpdate }) => {
  const activityOptions = [
    {
      value: 'sedentary',
      label: 'Ít vận động',
      icon: '🪑',
      description: 'Công việc văn phòng, ít tập thể dục'
    },
    {
      value: 'light',
      label: 'Nhẹ',
      icon: '🚶‍♂️',
      description: 'Đi bộ nhẹ, hoạt động hàng ngày'
    },
    {
      value: 'moderate',
      label: 'Trung bình',
      icon: '🏋️',
      description: 'Tập thể dục 3-4 lần/tuần'
    },
    {
      value: 'active',
      label: 'Năng động',
      icon: '🏃',
      description: 'Tập thể dục 5-6 lần/tuần'
    },
    {
      value: 'very_active',
      label: 'Rất năng động',
      icon: '⚡',
      description: 'Tập thể dục hàng ngày, vận động viên'
    }
  ];

  const handleActivityChange = (activity: string) => {
    onUpdate({ activity_level: activity as SurveyData['activity_level'] });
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
          Mức độ hoạt động của bạn
        </h2>
        <p className="text-gray-400 text-lg">
          Mô tả mức độ vận động hiện tại của bạn để chúng tôi đưa ra kế hoạch phù hợp
        </p>
      </div>

      <div className="space-y-4">
        {activityOptions.map((option, index) => (
          <motion.div
            key={option.value}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: index * 0.1 }}
          >
            <OptionCard
              value={option.value}
              label={option.label}
              icon={option.icon}
              description={option.description}
              isSelected={data.activity_level === option.value}
              onClick={handleActivityChange}
            />
          </motion.div>
        ))}
      </div>

      <div className="bg-blue-900/20 border border-blue-500/30 rounded-xl p-4">
        <div className="flex items-start space-x-3">
          <div className="text-blue-400 text-xl">💡</div>
          <div className="text-sm text-blue-300">
            <strong>Mẹo:</strong> Chọn mức độ phù hợp nhất với thói quen hiện tại của bạn. 
            Bạn có thể thay đổi sau này trong cài đặt.
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default Step3ActivityLevel;
