import React from 'react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'secondary',
  size = 'md',
  className = '',
  type = 'button',
  ...props
}) => {
  const variants: Record<string, string> = {
    primary: 'hs-btn-primary text-white',
    secondary:
      'hs-neu-control text-[#0F172A] hover:text-[#2563EB]',
    ghost:
      'bg-transparent hover:bg-white/60 text-[#475569] border border-transparent hover:border-white/75 hover:text-[#0F172A]',
    danger:
      'bg-gradient-to-b from-[#F43F5E] to-[#E11D48] hover:from-[#FB7185] hover:to-[#E11D48] text-white border border-white/40 shadow-[0_8px_20px_-8px_rgba(225,29,72,0.42),inset_0_1px_0_rgba(255,255,255,0.35)]',
  };
  const sizes: Record<string, string> = {
    sm: 'px-3.5 py-1.5 text-xs rounded-full',
    md: 'px-4.5 py-2.5 text-sm rounded-2xl',
    lg: 'px-6 py-3 text-sm rounded-2xl',
  };
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 font-medium transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap cursor-pointer ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    />
  );
};

export const Card: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className = '', ...props }) => (
  <div
    className={`rounded-3xl hs-glass ${className}`}
    {...props}
  />
);

export const StatTile: React.FC<{
  label: string;
  value: string | number;
  suffix?: string;
  sublabel?: string;
  icon?: React.ReactNode;
}> = ({ label, value, suffix, sublabel, icon }) => (
  <Card className="p-6 hs-surface-lift hover:border-white">
    <div className="flex items-center justify-between text-[11px] font-medium text-[#475569] mb-2.5">
      <span className="truncate">{label}</span>
      {icon && <span className="text-[#64748B] shrink-0">{icon}</span>}
    </div>
    <div className="font-mono tabular-nums text-2xl sm:text-[26px] font-semibold text-[#0F172A] tracking-tight">
      {value}
      {suffix && (
        <span className="text-xs font-normal text-[#64748B] ml-1">
          {suffix}
        </span>
      )}
    </div>
    {sublabel && (
      <p className="text-[11px] text-[#64748B] mt-1.5 font-mono tabular-nums truncate">
        {sublabel}
      </p>
    )}
  </Card>
);

export const ProgressBar: React.FC<{
  value: number;
  tone?: 'blue' | 'cyan' | 'violet' | 'emerald' | 'amber' | 'slate';
  heightClass?: string;
}> = ({ value, tone = 'blue', heightClass = 'h-2' }) => {
  const pct = Math.max(0, Math.min(100, value));
  const tones = {
    blue: 'bg-gradient-to-r from-[#2563EB] to-[#4F46E5]',
    cyan: 'bg-gradient-to-r from-[#2563EB] to-[#3B82F6]',
    violet: 'bg-gradient-to-r from-[#4F46E5] to-[#6366F1]',
    emerald: 'bg-gradient-to-r from-[#059669] to-[#10B981]',
    amber: 'bg-gradient-to-r from-[#D97706] to-[#F59E0B]',
    slate: 'bg-slate-400',
  };
  return (
    <div className={`w-full rounded-full hs-neu-inset overflow-hidden ${heightClass}`}>
      <div
        className={`h-full rounded-full transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${tones[tone]}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
};

export const EmptyState: React.FC<{
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ title, description, action }) => (
  <Card className="p-8 sm:p-10 text-center space-y-3">
    <p className="font-display text-sm font-semibold text-[#0F172A]">{title}</p>
    <p className="text-xs text-[#475569] max-w-md mx-auto leading-relaxed">
      {description}
    </p>
    {action && <div className="pt-1 flex justify-center">{action}</div>}
  </Card>
);

export const SkeletonLine: React.FC<{ className?: string }> = ({ className = 'h-4 w-full' }) => (
  <div className={`rounded-xl hs-skeleton ${className}`} />
);
