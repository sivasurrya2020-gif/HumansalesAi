import React from 'react';

export interface AuthTabOption<T extends string> {
  value: T;
  label: string;
}

export interface AuthTabsProps<T extends string> {
  options: AuthTabOption<T>[];
  value: T;
  onChange: (next: T) => void;
  disabled?: boolean;
}

/**
 * Animated segmented tab switcher for Sign In / Create Account modes.
 */
export function AuthTabs<T extends string>({
  options,
  value,
  onChange,
  disabled = false,
}: AuthTabsProps<T>) {
  const activeIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value)
  );

  return (
    <div
      role="tablist"
      className="relative grid p-1 rounded-xl bg-[#070C18]/90 border border-white/[0.08]"
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      {/* Smooth sliding highlight pill */}
      <span
        aria-hidden="true"
        className="absolute top-1 bottom-1 left-1 rounded-lg bg-gradient-to-r from-[#2563EB] to-[#4F46E5] border border-cyan-300/25 shadow-[0_6px_18px_-4px_rgba(37,99,235,0.6)] transition-transform duration-250 ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{
          width: `calc((100% - 8px) / ${options.length})`,
          transform: `translateX(${activeIndex * 100}%)`,
        }}
      />
      {options.map((option) => {
        const isActive = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            disabled={disabled}
            onClick={() => onChange(option.value)}
            className={`relative z-10 min-h-[38px] rounded-lg text-xs font-semibold transition-colors duration-200 whitespace-nowrap cursor-pointer disabled:cursor-not-allowed ${
              isActive ? 'text-white' : 'text-[#94A3B8] hover:text-[#F1F5F9]'
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
