import React from 'react';
import { motion } from 'framer-motion';

interface NumericInputProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  placeholder?: string;
  unit?: string;
  min?: number;
  max?: number;
  className?: string;
}

const NumericInput: React.FC<NumericInputProps> = ({
  label,
  value,
  onChange,
  placeholder,
  unit,
  min = 0,
  max = 999,
  className = ''
}) => {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    if (raw === '') {
      onChange(0);
      return;
    }
    const newValue = Number(raw);
    if (Number.isNaN(newValue)) {
      onChange(0);
      return;
    }
    onChange(newValue);
  };

  return (
    <motion.div
      className={`space-y-2 ${className}`}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <label className="block text-sm font-medium text-gray-300">
        {label}
      </label>
      <div className="relative">
        <input
          type="number"
          value={value || ''}
          onChange={handleChange}
          placeholder={placeholder}
          min={min}
          max={max}
          className="
            w-full px-4 py-3 bg-gray-800 border border-gray-600 rounded-xl
            text-white placeholder-gray-400 focus:outline-none focus:ring-2
            focus:ring-mint-400 focus:border-transparent transition-all duration-200
          "
        />
        {unit && (
          <div className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400">
            {unit}
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default NumericInput;
