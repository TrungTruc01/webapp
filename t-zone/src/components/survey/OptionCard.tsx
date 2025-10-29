import React from 'react';
import { motion } from 'framer-motion';

interface OptionCardProps {
  value: string;
  label: string;
  icon?: string;
  description?: string;
  isSelected: boolean;
  onClick: (value: string) => void;
  className?: string;
}

const OptionCard: React.FC<OptionCardProps> = ({
  value,
  label,
  icon,
  description,
  isSelected,
  onClick,
  className = ''
}) => {
  return (
    <motion.button
      type="button"
      onClick={() => onClick(value)}
      className={`
        w-full p-4 rounded-xl border-2 transition-all duration-200
        ${isSelected 
          ? 'border-mint-400 bg-mint-400/10 text-mint-400' 
          : 'border-gray-600 bg-gray-800/50 text-gray-300 hover:border-gray-500 hover:bg-gray-700/50'
        }
        ${className}
      `}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <div className="flex items-center space-x-3">
        {icon && (
          <div className="text-2xl">
            {icon}
          </div>
        )}
        <div className="flex-1 text-left">
          <div className="font-medium text-lg">{label}</div>
          {description && (
            <div className="text-sm text-gray-400 mt-1">
              {description}
            </div>
          )}
        </div>
        {isSelected && (
          <div className="text-mint-400">
            <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
          </div>
        )}
      </div>
    </motion.button>
  );
};

export default OptionCard;
