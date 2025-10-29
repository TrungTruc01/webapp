import React from 'react';
import { motion } from 'framer-motion';
import MultiSelectChips from '../MultiSelectChips';
import { SurveyData } from '../../../types/survey';

interface Step5HealthGoalsProps {
  data: Partial<SurveyData>;
  onUpdate: (data: Partial<SurveyData>) => void;
}

const Step5HealthGoals: React.FC<Step5HealthGoalsProps> = ({ data, onUpdate }) => {
  const goalOptions = [
    {
      value: 'weight_loss',
      label: 'Giảm cân',
      icon: '📉',
      description: 'Đạt được cân nặng mong muốn'
    },
    {
      value: 'muscle_gain',
      label: 'Tăng cơ',
      icon: '💪',
      description: 'Xây dựng cơ bắp và sức mạnh'
    },
    {
      value: 'weight_maintenance',
      label: 'Giữ cân',
      icon: '⚖️',
      description: 'Duy trì cân nặng hiện tại'
    },
    {
      value: 'better_sleep',
      label: 'Cải thiện giấc ngủ',
      icon: '💤',
      description: 'Ngủ ngon và sâu hơn'
    },
    {
      value: 'stress_reduction',
      label: 'Giảm stress',
      icon: '😌',
      description: 'Quản lý căng thẳng tốt hơn'
    },
    {
      value: 'healthy_lifestyle',
      label: 'Sống lành mạnh',
      icon: '🌿',
      description: 'Xây dựng lối sống tích cực'
    },
    {
      value: 'energy_boost',
      label: 'Tăng năng lượng',
      icon: '⚡',
      description: 'Có nhiều năng lượng hơn'
    },
    {
      value: 'flexibility',
      label: 'Tăng độ dẻo dai',
      icon: '🤸',
      description: 'Cải thiện tính linh hoạt'
    }
  ];

  const handleGoalsChange = (goals: string[]) => {
    onUpdate({ goals });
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
          Mục tiêu sức khỏe của bạn
        </h2>
        <p className="text-gray-400 text-lg">
          Chọn những mục tiêu bạn muốn đạt được để chúng tôi tạo kế hoạch phù hợp
        </p>
      </div>

      <div className="space-y-6">
        <MultiSelectChips
          label="Mục tiêu sức khỏe (chọn tối đa 3 mục tiêu chính)"
          options={goalOptions}
          selectedValues={data.goals || []}
          onChange={handleGoalsChange}
          maxSelections={3}
        />

        <div className="bg-gradient-to-r from-mint-900/20 to-blue-900/20 border border-mint-500/30 rounded-xl p-6">
          <div className="flex items-start space-x-3">
            <div className="text-mint-400 text-xl">🎯</div>
            <div className="text-sm text-mint-300">
              <strong>Lưu ý:</strong> Việc chọn mục tiêu rõ ràng giúp chúng tôi tạo ra 
              kế hoạch tập luyện và dinh dưỡng phù hợp nhất với bạn. Bạn có thể thay đổi 
              mục tiêu bất cứ lúc nào trong cài đặt.
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default Step5HealthGoals;
