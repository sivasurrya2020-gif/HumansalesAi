import React from 'react';

export interface AuthInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
  icon?: React.ReactNode;
  labelRight?: React.ReactNode;
  error?: string | null;
  helperText?: string;
}

/**
 * Reusable accessible authentication input field styled for deep-graphite glass surfaces.
 */
export const AuthInput: React.FC<AuthInputProps> = ({
  id,
  label,
  icon,
  labelRight,
  error,
  helperText,
  className = '',
  ...rest
}) => {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-xs font-medium text-[#CBD5E1]">
          {label}
        </label>
        {labelRight}
      </div>
      <div className="relative group">
        {icon && (
          <span
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B] group-focus-within:text-[#38BDF8] transition-colors pointer-events-none"
            aria-hidden="true"
          >
            {icon}
          </span>
        )}
        <input
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : helperText ? `${id}-help` : undefined}
          className={`w-full ${icon ? 'pl-10' : 'pl-3.5'} pr-3.5 py-2.5 rounded-xl bg-[#070C18]/85 border text-sm text-[#F8FAFC] placeholder:text-[#64748B] transition-all duration-200 focus:outline-none ${
            error
              ? 'border-rose-400/65 focus:border-rose-400 focus:shadow-[0_0_0_3px_rgba(244,63,94,0.18)]'
              : 'border-white/[0.1] hover:border-white/[0.18] focus:border-[#38BDF8]/75 focus:shadow-[0_0_0_3px_rgba(56,189,248,0.16)]'
          } ${className}`}
          {...rest}
        />
      </div>
      {error && (
        <p id={`${id}-error`} className="text-[11px] text-rose-300 leading-snug">
          {error}
        </p>
      )}
      {!error && helperText && (
        <p id={`${id}-help`} className="text-[11px] text-[#64748B] leading-snug">
          {helperText}
        </p>
      )}
    </div>
  );
};
