import React from 'react';

interface BrandMarkProps {
  compact?: boolean;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'light' | 'dark';
}

export const BrandMark: React.FC<BrandMarkProps> = ({
  compact = false,
  size = 'md',
  variant = 'light',
}) => {
  const boxClasses =
    size === 'lg'
      ? 'w-11 h-11 rounded-xl'
      : size === 'sm'
      ? 'w-6 h-6 rounded-md'
      : 'w-8 h-8 rounded-lg';

  const iconClasses =
    size === 'lg' ? 'w-6 h-6' : size === 'sm' ? 'w-3.5 h-3.5' : 'w-[18px] h-[18px]';

  const textClasses =
    size === 'lg' ? 'text-xl' : size === 'sm' ? 'text-[13px]' : 'text-[15px]';

  const isDarkSurface = variant === 'dark';

  return (
    <div className="flex items-center gap-2.5 shrink-0">
      <div
        className={`${boxClasses} relative ${
          isDarkSurface
            ? 'bg-gradient-to-br from-[#2563EB] via-[#38BDF8]/90 to-[#4F46E5] border border-cyan-300/35 shadow-[0_8px_26px_-6px_rgba(56,189,248,0.45),inset_0_1px_0_rgba(255,255,255,0.45)]'
            : 'bg-gradient-to-br from-[#2563EB] via-[#3B82F6] to-[#4F46E5] border border-white/60 shadow-[0_8px_22px_-6px_rgba(37,99,235,0.48),inset_0_1px_0_rgba(255,255,255,0.65)]'
        } flex items-center justify-center shrink-0`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" className={iconClasses} fill="none">
          <defs>
            <linearGradient id="hs-brand-prism" x1="0" y1="0" x2="24" y2="24" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#E0E7FF" />
            </linearGradient>
          </defs>
          <path
            d="M4.5 16.5L9.5 11.5L13 14L19.5 7.5"
            stroke="url(#hs-brand-prism)"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M15.5 7.5H19.5V11.5"
            stroke="#FFFFFF"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="9.5" cy="11.5" r="1.6" fill="#FFFFFF" />
          <circle cx="13" cy="14" r="1.6" fill="#DBEAFE" />
          <circle cx="19.5" cy="7.5" r="1.8" fill="#6EE7B7" />
        </svg>
      </div>
      {!compact && (
        <span
          className={`font-display ${textClasses} font-bold tracking-[-0.03em] ${
            isDarkSurface ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
          } whitespace-nowrap shrink-0`}
        >
          HumanSales
          <span
            className={`${
              isDarkSurface
                ? 'bg-gradient-to-r from-[#38BDF8] via-[#60A5FA] to-[#A78BFA]'
                : 'bg-gradient-to-r from-[#2563EB] to-[#4F46E5]'
            } bg-clip-text text-transparent font-extrabold`}
          >
            {' '}
            AI
          </span>
        </span>
      )}
    </div>
  );
};
