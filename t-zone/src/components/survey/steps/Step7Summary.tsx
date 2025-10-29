import React from 'react';
import { motion } from 'framer-motion';
import { SurveyData } from '../../../types/survey';

interface Step7SummaryProps {
  data: SurveyData;
  onComplete: () => void;
  onEdit: (step: number) => void;
}

const Step7Summary: React.FC<Step7SummaryProps> = ({ data, onComplete, onEdit }) => {
  const getGenderText = (gender: string) => {
    const genderMap: Record<string, string> = {
      'male': 'Nam',
      'female': 'Nữ',
      'other': 'Khác',
      'prefer_not_to_say': 'Không nói'
    };
    return genderMap[gender] || gender;
  };

  const getActivityText = (activity: string) => {
    const activityMap: Record<string, string> = {
      'sedentary': 'Ít vận động',
      'light': 'Nhẹ',
      'moderate': 'Trung bình',
      'active': 'Năng động',
      'very_active': 'Rất năng động'
    };
    return activityMap[activity] || activity;
  };

  const getDietText = (diet: string) => {
    const dietMap: Record<string, string> = {
      'normal': 'Ăn bình thường',
      'vegetarian': 'Ăn chay',
      'vegan': 'Thuần chay',
      'keto': 'Keto',
      'low_carb': 'Low-carb',
      'other': 'Khác'
    };
    return dietMap[diet] || diet;
  };

  const getGoalText = (goal: string) => {
    const goalMap: Record<string, string> = {
      'weight_loss': 'Giảm cân',
      'muscle_gain': 'Tăng cơ',
      'weight_maintenance': 'Giữ cân',
      'better_sleep': 'Cải thiện giấc ngủ',
      'stress_reduction': 'Giảm stress',
      'healthy_lifestyle': 'Sống lành mạnh',
      'energy_boost': 'Tăng năng lượng',
      'flexibility': 'Tăng độ dẻo dai'
    };
    return goalMap[goal] || goal;
  };

  const getTimeText = (time: string) => {
    const timeMap: Record<string, string> = {
      'morning': 'Sáng sớm',
      'afternoon': 'Buổi trưa',
      'evening': 'Chiều tối',
      'night': 'Tối muộn'
    };
    return timeMap[time] || time;
  };

  const calculateBMI = () => {
    if (data.height_cm && data.weight_kg) {
      const heightInMeters = data.height_cm / 100;
      return (data.weight_kg / (heightInMeters * heightInMeters)).toFixed(1);
    }
    return null;
  };

  const summaryItems = [
    {
      title: 'Thông tin cá nhân',
      data: [
        { label: 'Giới tính', value: getGenderText(data.gender || '') },
        { label: 'Tuổi', value: `${data.age} tuổi` },
        { label: 'Chiều cao', value: `${data.height_cm} cm` },
        { label: 'Cân nặng', value: `${data.weight_kg} kg` },
        { label: 'BMI', value: calculateBMI() ? `${calculateBMI()}` : 'Chưa tính' }
      ],
      step: 1
    },
    {
      title: 'Mức độ hoạt động',
      data: [
        { label: 'Hoạt động', value: getActivityText(data.activity_level || '') }
      ],
      step: 3
    },
    {
      title: 'Thói quen ăn uống',
      data: [
        { label: 'Chế độ ăn', value: getDietText(data.diet_type || '') },
        { label: 'Thói quen', value: data.eating_habits?.length ? `${data.eating_habits.length} thói quen` : 'Không có' },
        { label: 'Dị ứng', value: data.food_allergies || 'Không có' }
      ],
      step: 4
    },
    {
      title: 'Mục tiêu sức khỏe',
      data: [
        { label: 'Mục tiêu', value: data.goals?.map(goal => getGoalText(goal)).join(', ') || 'Chưa chọn' }
      ],
      step: 5
    },
    {
      title: 'Kế hoạch tập luyện',
      data: [
        { label: 'Số ngày/tuần', value: data.preferred_workout_days ? `${data.preferred_workout_days} ngày` : 'Chưa chọn' },
        { label: 'Thời gian', value: data.preferred_time ? getTimeText(data.preferred_time) : 'Chưa chọn' }
      ],
      step: 6
    }
  ];

  return (
    <motion.div
      className="space-y-8"
      initial={{ opacity: 0, x: 50 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -50 }}
      transition={{ duration: 0.5 }}
    >
      <div className="text-center space-y-4">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="text-6xl"
        >
          🎉
        </motion.div>
        <h2 className="text-3xl font-bold text-white">
          Hoàn tất khảo sát!
        </h2>
        <p className="text-gray-400 text-lg">
          Dưới đây là tóm tắt thông tin bạn đã cung cấp
        </p>
      </div>

      <div className="space-y-6">
        {summaryItems.map((section, index) => (
          <motion.div
            key={section.title}
            className="bg-gray-800/50 rounded-xl p-6 border border-gray-600"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: index * 0.1 }}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-semibold text-white">
                {section.title}
              </h3>
              <button
                onClick={() => onEdit(section.step)}
                className="text-mint-400 hover:text-mint-300 text-sm font-medium transition-colors"
              >
                Chỉnh sửa
              </button>
            </div>
            <div className="space-y-2">
              {section.data.map((item, itemIndex) => (
                <div key={itemIndex} className="flex justify-between items-center py-2 border-b border-gray-700 last:border-b-0">
                  <span className="text-gray-400">{item.label}</span>
                  <span className="text-white font-medium">{item.value}</span>
                </div>
              ))}
            </div>
          </motion.div>
        ))}
      </div>

      <motion.div
        className="text-center space-y-4"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.5 }}
      >
        <button
          onClick={onComplete}
          className="
            bg-gradient-to-r from-mint-500 to-mint-600 hover:from-mint-600 hover:to-mint-700
            text-white font-bold py-4 px-8 rounded-xl text-lg
            transition-all duration-300 transform hover:scale-105
            shadow-lg hover:shadow-xl
          "
        >
          🚀 Hoàn tất & Đi tới Dashboard
        </button>
        <p className="text-sm text-gray-400">
          Bạn có thể thay đổi thông tin này bất cứ lúc nào trong cài đặt cá nhân
        </p>
      </motion.div>
    </motion.div>
  );
};

export default Step7Summary;
