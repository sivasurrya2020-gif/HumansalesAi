import React from 'react';
import { Loader2 } from 'lucide-react';

export interface AuthButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost';
  loading?: boolean;
  icon?: React.ReactNode;
  iconRight?: React.ReactNode;
}

/**
 * Reusable authentication button with electric-blue primary styling, loading spinner,
 * and disabled double-submit protection.
 */
export const AuthButton: React.FC<AuthButtonProps> = ({
  variant = 'primary',
  loading = false,
  icon,
  iconRight,
  children,
  disabled,
  className = '',
  ...rest
}) => {
  const base =
    'w-full min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-[#38BDF8] focus-visible:outline-offset-2';

  const variants = {
    primary:
      'bg-gradient-to-r from-[#2563EB] via-[#0EA5E9] to-[#4F46E5] text-white border border-cyan-300/25 shadow-[0_10px_28px_-8px_rgba(37,99,235,0.6),inset_0_1px_0_rgba(255,255,255,0.28)] hover:brightness-110 hover:-translate-y-[1px] active:translate-y-0',
    secondary:
      'bg-[#11192E]/85 text-[#F1F5F9] border border-white/[0.12] hover:bg-[#17213B] hover:border-white/[0.22] active:bg-[#0D1426]',
    ghost: 'bg-transparent text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/[0.04]',
  };

  return (
    <button
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`${base} ${variants[variant]} ${className}`}
      {...rest}
    >
      {loading ? <Loader2 className="w-4 h-4 animate-spin shrink-0" /> : icon}
      <span>{children}</span>
      {!loading && iconRight}
    </button>
  );
};
