import React, { useState } from 'react';
import { Eye, EyeOff, Lock } from 'lucide-react';

export interface PasswordInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
  labelRight?: React.ReactNode;
  error?: string | null;
  showStrength?: boolean;
}

export function getPasswordStrength(pw: string) {
  const checks = {
    length: pw.length >= 8,
    upper: /[A-Z]/.test(pw),
    lower: /[a-z]/.test(pw),
    number: /\d/.test(pw),
  };
  const score = [checks.length, checks.upper, checks.lower, checks.number].filter(Boolean).length;
  const label =
    score === 4 ? 'Strong' : score === 3 ? 'Good' : score === 2 ? 'Fair' : score === 1 ? 'Weak' : '';
  return { checks, score, isStrong: score === 4, label };
}

/**
 * Password field with smooth visibility toggle and optional password strength meter.
 */
export const PasswordInput: React.FC<PasswordInputProps> = ({
  id,
  label,
  labelRight,
  error,
  showStrength = false,
  value = '',
  className = '',
  ...rest
}) => {
  const [visible, setVisible] = useState(false);
  const strValue = typeof value === 'string' ? value : String(value ?? '');
  const strength = getPasswordStrength(strValue);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-xs font-medium text-[#CBD5E1]">
          {label}
        </label>
        {labelRight}
      </div>
      <div className="relative group">
        <span
          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B] group-focus-within:text-[#38BDF8] transition-colors pointer-events-none"
          aria-hidden="true"
        >
          <Lock className="w-4 h-4" />
        </span>
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          value={value}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`w-full pl-10 pr-11 py-2.5 rounded-xl bg-[#070C18]/85 border text-sm text-[#F8FAFC] placeholder:text-[#64748B] transition-all duration-200 focus:outline-none ${
            error
              ? 'border-rose-400/65 focus:border-rose-400 focus:shadow-[0_0_0_3px_rgba(244,63,94,0.18)]'
              : 'border-white/[0.1] hover:border-white/[0.18] focus:border-[#38BDF8]/75 focus:shadow-[0_0_0_3px_rgba(56,189,248,0.16)]'
          } ${className}`}
          {...rest}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-[#64748B] hover:text-[#F8FAFC] hover:bg-white/[0.06] transition-all duration-150 cursor-pointer"
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
        >
          {visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>

      {error && (
        <p id={`${id}-error`} className="text-[11px] text-rose-300 leading-snug">
          {error}
        </p>
      )}

      {showStrength && strValue.length > 0 && (
        <div className="space-y-1.5 pt-1">
          <div className="flex gap-1.5" aria-hidden="true">
            {[1, 2, 3, 4].map((step) => (
              <div
                key={step}
                className={`h-1 flex-1 rounded-full transition-colors duration-200 ${
                  strength.score >= step
                    ? strength.score === 4
                      ? 'bg-emerald-400'
                      : strength.score >= 3
                      ? 'bg-[#38BDF8]'
                      : strength.score === 2
                      ? 'bg-[#60A5FA]'
                      : 'bg-amber-400'
                    : 'bg-white/[0.08]'
                }`}
              />
            ))}
          </div>
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-[#94A3B8]">
              {strength.isStrong
                ? 'Meets all security guidelines.'
                : '8+ characters, uppercase, lowercase, and a number.'}
            </span>
            <span
              className={`font-medium ml-2 shrink-0 ${
                strength.score === 4
                  ? 'text-emerald-400'
                  : strength.score >= 2
                  ? 'text-[#38BDF8]'
                  : 'text-amber-300'
              }`}
            >
              {strength.label}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
