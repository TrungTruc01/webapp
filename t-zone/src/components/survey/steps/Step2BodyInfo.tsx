import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import NumericInput from '../NumericInput';
import { SurveyData } from '../../../types/survey';

interface Step2BodyInfoProps {
  data: Partial<SurveyData>;
  onUpdate: (data: Partial<SurveyData>) => void;
}

const Step2BodyInfo: React.FC<Step2BodyInfoProps> = ({ data, onUpdate }) => {
  const bmi = useMemo(() => {
    if (data.height_cm && data.weight_kg) {
      const heightInMeters = data.height_cm / 100;
      return (data.weight_kg / (heightInMeters * heightInMeters)).toFixed(1);
    }
    return null;
  }, [data.height_cm, data.weight_kg]);

  const getBMICategory = (bmiValue: number) => {
    if (bmiValue < 18.5) return { category: 'Thiếu cân', color: 'text-blue-400' };
    if (bmiValue < 25) return { category: 'Bình thường', color: 'text-green-400' };
    if (bmiValue < 30) return { category: 'Thừa cân', color: 'text-yellow-400' };
    return { category: 'Béo phì', color: 'text-red-400' };
  };

  const handleHeightChange = (height: number) => {
    onUpdate({ height_cm: height });
  };

  const handleWeightChange = (weight: number) => {
    onUpdate({ weight_kg: weight });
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
          Thông tin cơ thể
        </h2>
        <p className="text-gray-400 text-lg">
          Giúp chúng tôi tính toán chỉ số BMI và đưa ra lời khuyên phù hợp
        </p>
      </div>

      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <NumericInput
            label="Chiều cao"
            value={data.height_cm || 0}
            onChange={handleHeightChange}
            placeholder="Nhập chiều cao"
            min={100}
            max={250}
            unit="cm"
          />
          
          <NumericInput
            label="Cân nặng"
            value={data.weight_kg || 0}
            onChange={handleWeightChange}
            placeholder="Nhập cân nặng"
            min={30}
            max={300}
            unit="kg"
          />
        </div>

        {bmi && (
          <motion.div
            className="bg-gray-800/50 rounded-xl p-6 border border-gray-600"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3 }}
          >
            <h3 className="text-lg font-semibold text-white mb-3">
              Chỉ số BMI của bạn
            </h3>
            <div className="flex items-center justify-between">
              <div>
                <div className="text-3xl font-bold text-mint-400">
                  {bmi}
                </div>
                <div className={`text-sm font-medium ${getBMICategory(parseFloat(bmi)).color}`}>
                  {getBMICategory(parseFloat(bmi)).category}
                </div>
              </div>
              <div className="text-right">
                <div className="text-xs text-gray-400 mb-1">Phạm vi khuyến nghị</div>
                <div className="text-sm text-gray-300">18.5 - 24.9</div>
              </div>
            </div>
            <div className="mt-4 text-xs text-gray-400">
              * BMI chỉ mang tính chất tham khảo, không thay thế cho tư vấn y tế chuyên nghiệp
            </div>
          </motion.div>
        )}
      </div>
    </motion.div>
  );
};

export default Step2BodyInfo;
