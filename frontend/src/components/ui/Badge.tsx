import React from 'react';

export interface BadgeProps {
  children: React.ReactNode;
  variant?: 'pending' | 'processing' | 'sent' | 'failed' | 'rescheduled' | 'default';
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({ children, variant = 'default', className = '' }) => {
  const styles = {
    pending: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    processing: 'bg-blue-500/10 text-blue-400 border-blue-500/20 animate-pulse',
    sent: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    failed: 'bg-red-500/10 text-red-400 border-red-500/20',
    rescheduled: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
    default: 'bg-gray-800 text-gray-300 border-gray-700',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${styles[variant]} ${className}`}
    >
      {children}
    </span>
  );
};
