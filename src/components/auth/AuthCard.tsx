import React from 'react';

export interface AuthCardProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Elevated deep-graphite frosted glass authentication card with subtle specular rim.
 */
export const AuthCard: React.FC<AuthCardProps> = ({ children, className = '' }) => {
  return (
    <div
      className={`relative rounded-2xl border border-white/[0.1] bg-[#0B1222]/78 backdrop-blur-2xl p-6 sm:p-8 shadow-[0_24px_64px_-16px_rgba(2,6,23,0.85),inset_0_1px_0_rgba(255,255,255,0.12)] ${className}`}
    >
      <div
        className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-[#38BDF8]/55 to-transparent"
        aria-hidden="true"
      />
      {children}
    </div>
  );
};
