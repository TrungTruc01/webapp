import React from 'react';
import { motion } from 'framer-motion';

interface MultiSelectChipsProps {
  label: string;
  options: Array<{
    value: string;
    label: string;
    icon: string;
    description?: string;
  }>;
  selectedValues: string[];
  onChange: (values: string[]) => void;
  maxSelections?: number;
  className?: string;
}

const MultiSelectChips: React.FC<MultiSelectChipsProps> = ({
  label,
  options,
  selectedValues,
  onChange,
  maxSelections = 3,
  className = ''
}) => {
  const handleToggle = (value: string) => {
    if (selectedValues.includes(value)) {
      onChange(selectedValues.filter(v => v !== value));
    } else if (selectedValues.length < maxSelections) {
      onChange([...selectedValues, value]);
    }
  };

  return (
    <motion.div
      className={`space-y-4 ${className}`}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium text-gray-300">
          {label}
        </label>
        <span className="text-xs text-gray-400">
          {selectedValues.length}/{maxSelections} đã chọn
        </span>
      </div>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {options.map((option, index) => (
          <motion.button
            key={option.value}
            type="button"
            onClick={() => handleToggle(option.value)}
            disabled={!selectedValues.includes(option.value) && selectedValues.length >= maxSelections}
            className={`
              p-3 rounded-lg border-2 transition-all duration-200 text-left
              ${selectedValues.includes(option.value)
                ? 'border-mint-400 bg-mint-400/10 text-mint-400'
                : selectedValues.length >= maxSelections
                ? 'border-gray-700 bg-gray-800/30 text-gray-500 cursor-not-allowed'
                : 'border-gray-600 bg-gray-800/50 text-gray-300 hover:border-gray-500 hover:bg-gray-700/50'
              }
            `}
            whileHover={{ scale: selectedValues.length < maxSelections ? 1.02 : 1 }}
            whileTap={{ scale: selectedValues.length < maxSelections ? 0.98 : 1 }}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: index * 0.1 }}
          >
            <div className="flex items-center space-x-3">
              <div className="text-xl">{option.icon}</div>
              <div className="flex-1">
                <div className="font-medium">{option.label}</div>
                {option.description && (
                  <div className="text-xs text-gray-400 mt-1">
                    {option.description}
                  </div>
                )}
              </div>
              {selectedValues.includes(option.value) && (
                <div className="text-mint-400">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                </div>
              )}
            </div>
          </motion.button>
        ))}
      </div>
    </motion.div>
  );
};

export default MultiSelectChips;
