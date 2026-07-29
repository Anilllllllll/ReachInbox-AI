import React from 'react';

export interface CardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}

export const Card: React.FC<CardProps> = ({ children, className = '', onClick }) => {
  return (
    <div
      onClick={onClick}
      className={`bg-[#111827] border border-gray-800/80 rounded-xl p-5 shadow-lg shadow-black/40 transition-all ${
        onClick ? 'cursor-pointer hover:border-indigo-500/40 hover:bg-gray-900/60' : ''
      } ${className}`}
    >
      {children}
    </div>
  );
};
