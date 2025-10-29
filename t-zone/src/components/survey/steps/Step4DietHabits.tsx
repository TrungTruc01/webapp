import React from 'react';
import { motion } from 'framer-motion';
import OptionCard from '../OptionCard';
import MultiSelectChips from '../MultiSelectChips';
import { SurveyData } from '../../../types/survey';

interface Step4DietHabitsProps {
  data: Partial<SurveyData>;
  onUpdate: (data: Partial<SurveyData>) => void;
}

const Step4DietHabits: React.FC<Step4DietHabitsProps> = ({ data, onUpdate }) => {
  const dietOptions = [
    { value: 'normal', label: 'Ăn bình thường', icon: '🍽️', description: 'Chế độ ăn cân bằng' },
    { value: 'vegetarian', label: 'Ăn chay', icon: '🥗', description: 'Không ăn thịt, có thể ăn sữa, trứng' },
    { value: 'vegan', label: 'Thuần chay', icon: '🌱', description: 'Không ăn sản phẩm từ động vật' },
    { value: 'keto', label: 'Keto', icon: '🥑', description: 'Chế độ ăn ít carb, nhiều chất béo' },
    { value: 'low_carb', label: 'Low-carb', icon: '🥩', description: 'Hạn chế carbohydrate' },
    { value: 'other', label: 'Khác', icon: '🍴', description: 'Chế độ ăn đặc biệt khác' }
  ];

  const eatingHabitOptions = [
    { value: 'cook_at_home', label: 'Tự nấu ăn', icon: '👨‍🍳', description: 'Thường xuyên nấu ăn tại nhà' },
    { value: 'eat_out', label: 'Ăn ngoài', icon: '🍕', description: 'Thường xuyên ăn nhà hàng, quán ăn' },
    { value: 'skip_breakfast', label: 'Bỏ bữa sáng', icon: '☕', description: 'Thường bỏ qua bữa sáng' },
    { value: 'late_night_snacks', label: 'Ăn khuya', icon: '🌙', description: 'Có thói quen ăn khuya' },
    { value: 'meal_prep', label: 'Chuẩn bị trước', icon: '📦', description: 'Chuẩn bị bữa ăn trước' },
    { value: 'intermittent_fasting', label: 'Nhịn ăn gián đoạn', icon: '⏰', description: 'Áp dụng IF' }
  ];

  const handleDietChange = (diet: string) => {
    onUpdate({ diet_type: diet as SurveyData['diet_type'] });
  };

  const handleEatingHabitsChange = (habits: string[]) => {
    onUpdate({ eating_habits: habits });
  };

  const handleAllergiesChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    onUpdate({ food_allergies: e.target.value });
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
          Thói quen ăn uống
        </h2>
        <p className="text-gray-400 text-lg">
          Giúp chúng tôi hiểu về chế độ ăn và thói quen dinh dưỡng của bạn
        </p>
      </div>

      <div className="space-y-8">
        {/* Chế độ ăn */}
        <div>
          <h3 className="text-xl font-semibold text-white mb-4">
            Chế độ ăn hiện tại của bạn
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {dietOptions.map((option) => (
              <OptionCard
                key={option.value}
                value={option.value}
                label={option.label}
                icon={option.icon}
                description={option.description}
                isSelected={data.diet_type === option.value}
                onClick={handleDietChange}
              />
            ))}
          </div>
        </div>

        {/* Thói quen ăn uống */}
        <div>
          <MultiSelectChips
            label="Thói quen ăn uống của bạn (chọn tất cả phù hợp)"
            options={eatingHabitOptions}
            selectedValues={data.eating_habits || []}
            onChange={handleEatingHabitsChange}
            maxSelections={6}
          />
        </div>

        {/* Dị ứng thực phẩm */}
        <div>
          <h3 className="text-xl font-semibold text-white mb-4">
            Dị ứng thực phẩm (tùy chọn)
          </h3>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            <textarea
              value={data.food_allergies || ''}
              onChange={handleAllergiesChange}
              placeholder="Nhập các loại thực phẩm bạn bị dị ứng (nếu có)..."
              rows={3}
              className="
                w-full px-4 py-3 bg-gray-800 border border-gray-600 rounded-xl
                text-white placeholder-gray-400 focus:outline-none focus:ring-2
                focus:ring-mint-400 focus:border-transparent transition-all duration-200
                resize-none
              "
            />
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
};

export default Step4DietHabits;
