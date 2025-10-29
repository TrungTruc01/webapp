import React from 'react';
import { motion } from 'framer-motion';
import OptionCard from '../OptionCard';
import NumericInput from '../NumericInput';
import { SurveyData } from '../../../types/survey';

interface Step1GenderAgeProps {
  data: Partial<SurveyData>;
  onUpdate: (data: Partial<SurveyData>) => void;
}

const Step1GenderAge: React.FC<Step1GenderAgeProps> = ({ data, onUpdate }) => {
  const genderOptions = [
    { value: 'male', label: 'Nam', icon: '♂', description: 'Nam giới' },
    { value: 'female', label: 'Nữ', icon: '♀', description: 'Nữ giới' },
    { value: 'other', label: 'Khác', icon: '⚧', description: 'Giới tính khác' },
    { value: 'prefer_not_to_say', label: 'Không nói', icon: '🚫', description: 'Không muốn tiết lộ' }
  ];

  const handleGenderChange = (gender: string) => {
    onUpdate({ gender: gender as SurveyData['gender'] });
  };

  const handleAgeChange = (age: number) => {
    onUpdate({ age });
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
          Hãy cho chúng tôi biết về bạn
        </h2>
        <p className="text-gray-400 text-lg">
          Thông tin này giúp chúng tôi cá nhân hóa trải nghiệm sức khỏe của bạn
        </p>
      </div>

      <div className="space-y-6">
        <div>
          <h3 className="text-xl font-semibold text-white mb-4">
            Giới tính của bạn là gì?
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {genderOptions.map((option) => (
              <OptionCard
                key={option.value}
                value={option.value}
                label={option.label}
                icon={option.icon}
                description={option.description}
                isSelected={data.gender === option.value}
                onClick={handleGenderChange}
              />
            ))}
          </div>
        </div>

        <div>
          <NumericInput
            label="Tuổi của bạn"
            value={data.age || 0}
            onChange={handleAgeChange}
            placeholder="Nhập tuổi của bạn"
            min={13}
            max={100}
            unit="tuổi"
          />
        </div>
      </div>
    </motion.div>
  );
};

export default Step1GenderAge;
