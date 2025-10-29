import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

interface ConfettiAnimationProps {
  isVisible: boolean;
  onComplete?: () => void;
}

const ConfettiAnimation: React.FC<ConfettiAnimationProps> = ({ 
  isVisible, 
  onComplete 
}) => {
  const [particles, setParticles] = useState<Array<{
    id: number;
    x: number;
    y: number;
    color: string;
    rotation: number;
    scale: number;
  }>>([]);

  useEffect(() => {
    if (isVisible) {
      // Generate confetti particles
      const colors = ['#00e6a8', '#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4', '#feca57'];
      const newParticles = Array.from({ length: 50 }, (_, i) => ({
        id: i,
        x: Math.random() * window.innerWidth,
        y: -50,
        color: colors[Math.floor(Math.random() * colors.length)],
        rotation: Math.random() * 360,
        scale: Math.random() * 0.8 + 0.2
      }));

      setParticles(newParticles);

      // Auto-hide after animation
      const timer = setTimeout(() => {
        if (onComplete) onComplete();
      }, 3000);

      return () => clearTimeout(timer);
    }
  }, [isVisible, onComplete]);

  if (!isVisible) return null;

  return (
    <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
      {particles.map((particle) => (
        <motion.div
          key={particle.id}
          className="absolute w-3 h-3 rounded-full"
          style={{
            backgroundColor: particle.color,
            left: particle.x,
            top: particle.y,
          }}
          initial={{
            x: 0,
            y: 0,
            rotate: particle.rotation,
            scale: particle.scale,
            opacity: 1
          }}
          animate={{
            x: (Math.random() - 0.5) * 200,
            y: window.innerHeight + 100,
            rotate: particle.rotation + 720,
            scale: [particle.scale, particle.scale * 1.2, 0],
            opacity: [1, 1, 0]
          }}
          transition={{
            duration: 3,
            ease: "easeOut"
          }}
        />
      ))}
    </div>
  );
};

export default ConfettiAnimation;
