import React from 'react';

export interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  elevated?: boolean;
  lift?: boolean;
}

/** Frosted Glassmorphism card surface with crisp white specular rim. */
export const GlassCard: React.FC<GlassCardProps> = ({
  elevated = false,
  lift = false,
  className = '',
  children,
  ...props
}) => (
  <div
    className={`rounded-3xl ${elevated ? 'hs-glass-strong' : 'hs-glass'} ${
      lift ? 'hs-surface-lift hover:border-white' : ''
    } ${className}`}
    {...props}
  >
    {children}
  </div>
);

export interface LiquidGlassPanelProps extends React.HTMLAttributes<HTMLDivElement> {
  accent?: 'none' | 'blue' | 'violet' | 'emerald' | 'amber';
}

/** Signature layered Liquid Glass panel with specular top-left light catch. */
export const LiquidGlassPanel: React.FC<LiquidGlassPanelProps> = ({
  accent = 'none',
  className = '',
  children,
  ...props
}) => {
  const accentMap: Record<string, string> = {
    none: '',
    blue: 'hs-module-hero-blue',
    violet: 'hs-module-hero-violet',
    emerald: 'hs-module-hero-emerald',
    amber: 'hs-module-hero-amber',
  };
  return (
    <div
      className={`rounded-3xl hs-liquid-panel ${accentMap[accent]} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};

export interface GlassButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'glass' | 'ghost' | 'danger' | 'emerald';
  size?: 'sm' | 'md' | 'lg';
}

/** Tactile Neumorphic & Liquid Glass button with Sapphire-to-Indigo primary state. */
export const GlassButton: React.FC<GlassButtonProps> = ({
  variant = 'glass',
  size = 'md',
  className = '',
  type = 'button',
  ...props
}) => {
  const variants: Record<string, string> = {
    primary: 'hs-btn-primary text-white',
    emerald:
      'bg-gradient-to-b from-[#10B981] to-[#059669] hover:from-[#34D399] hover:to-[#059669] text-white border border-white/40 shadow-[0_8px_22px_-8px_rgba(5,150,105,0.45),inset_0_1px_0_rgba(255,255,255,0.4)]',
    glass:
      'hs-neu-control text-[#0F172A] hover:text-[#2563EB]',
    ghost:
      'bg-transparent hover:bg-white/60 text-[#475569] hover:text-[#0F172A] border border-transparent hover:border-white/75',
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
      className={`inline-flex items-center justify-center gap-2 font-medium transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    />
  );
};

export const GlassInput: React.FC<React.InputHTMLAttributes<HTMLInputElement>> = ({
  className = '',
  ...props
}) => (
  <input
    className={`w-full px-4 py-2.5 rounded-2xl hs-neu-inset text-sm text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 transition-all duration-200 ${className}`}
    {...props}
  />
);

export interface GlassTabsProps<T extends string> {
  items: { id: T; label: string; count?: number }[];
  active: T;
  onChange: (id: T) => void;
  className?: string;
}

export function GlassTabs<T extends string>({
  items,
  active,
  onChange,
  className = '',
}: GlassTabsProps<T>) {
  return (
    <div
      className={`inline-flex items-center gap-1 p-1.5 rounded-full hs-neu-inset overflow-x-auto max-w-full ${className}`}
      role="tablist"
    >
      {items.map((item) => {
        const isActive = item.id === active;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(item.id)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer ${
              isActive
                ? 'bg-white/95 text-[#0F172A] shadow-[0_4px_12px_rgba(30,41,59,0.08),inset_0_1px_0_rgba(255,255,255,1)] border border-white'
                : 'text-[#475569] hover:text-[#0F172A] border border-transparent'
            }`}
          >
            {item.label}
            {typeof item.count === 'number' && (
              <span className="ml-1.5 font-mono text-[10px] text-[#64748B] tabular-nums">
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export const GlassChartContainer: React.FC<{
  title: string;
  subtitle?: string;
  rightSlot?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}> = ({ title, subtitle, rightSlot, children, className = '' }) => (
  <LiquidGlassPanel className={`p-6 sm:p-8 space-y-5 ${className}`}>
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <h2 className="font-display text-sm font-semibold tracking-tight text-[#0F172A] truncate">
          {title}
        </h2>
        {subtitle && (
          <p className="text-xs text-[#475569] mt-0.5 leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>
      {rightSlot && <div className="shrink-0">{rightSlot}</div>}
    </div>
    <div>{children}</div>
  </LiquidGlassPanel>
);

export const GlassProgressRing: React.FC<{
  value: number;
  size?: number;
  strokeWidth?: number;
  color?: 'blue' | 'cyan' | 'violet' | 'emerald' | 'amber';
  label?: string;
  sublabel?: string;
}> = ({
  value,
  size = 96,
  strokeWidth = 7,
  color = 'blue',
  label,
  sublabel,
}) => {
  const clamped = Math.max(0, Math.min(100, value));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const strokes: Record<string, string> = {
    blue: '#2563EB',
    cyan: '#3B82F6',
    violet: '#4F46E5',
    emerald: '#059669',
    amber: '#D97706',
  };

  return (
    <div className="relative inline-flex items-center justify-center shrink-0 rounded-full bg-[#F4F7FC] shadow-[6px_6px_14px_rgba(148,163,184,0.22),-6px_-6px_14px_rgba(255,255,255,0.95)] p-1.5" style={{ width: size + 12, height: size + 12 }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-slate-200/80"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokes[color]}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 600ms cubic-bezier(0.22, 1, 0.36, 1)' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
        <span className="font-mono tabular-nums text-base font-semibold text-[#0F172A] leading-none">
          {label ?? `${Math.round(clamped)}%`}
        </span>
        {sublabel && (
          <span className="text-[10px] text-[#64748B] mt-1 leading-none">
            {sublabel}
          </span>
        )}
      </div>
    </div>
  );
};

export const GlassKPI: React.FC<{
  label: string;
  value: string | number;
  suffix?: string;
  sublabel?: string;
  tone?: 'neutral' | 'blue' | 'emerald' | 'violet' | 'cyan' | 'amber';
  icon?: React.ReactNode;
}> = ({ label, value, suffix, sublabel, tone = 'neutral', icon }) => {
  const valueColors: Record<string, string> = {
    neutral: 'text-[#0F172A]',
    blue: 'text-[#2563EB]',
    emerald: 'text-[#059669]',
    violet: 'text-[#4F46E5]',
    cyan: 'text-[#2563EB]',
    amber: 'text-[#B45309]',
  };
  return (
    <GlassCard lift className="p-6">
      <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-[#475569] mb-2.5">
        <span className="truncate">{label}</span>
        {icon && <span className="text-[#64748B] shrink-0">{icon}</span>}
      </div>
      <div className={`font-mono tabular-nums text-2xl font-semibold tracking-tight ${valueColors[tone]}`}>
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
    </GlassCard>
  );
};

export const GlassModuleHero: React.FC<{
  kicker: string;
  title: string;
  description: string;
  accent?: 'blue' | 'violet' | 'emerald' | 'amber';
  rightSlot?: React.ReactNode;
  children?: React.ReactNode;
}> = ({ kicker, title, description, accent = 'blue', rightSlot, children }) => (
  <LiquidGlassPanel accent={accent} className="p-6 sm:p-8">
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
      <div className="space-y-2 max-w-2xl">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#2563EB]">
          {kicker}
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#0F172A] text-balance">
          {title}
        </h1>
        <p className="text-sm text-[#475569] leading-relaxed">
          {description}
        </p>
      </div>
      {rightSlot && <div className="shrink-0">{rightSlot}</div>}
    </div>
    {children && <div className="mt-6 pt-6 border-t border-white/80">{children}</div>}
  </LiquidGlassPanel>
);

export const GlassNotification: React.FC<{
  title: string;
  detail: string;
  tone?: 'info' | 'warning' | 'success';
  onClick?: () => void;
}> = ({ title, detail, tone = 'info', onClick }) => {
  const toneBorder: Record<string, string> = {
    info: 'hover:border-[#2563EB]/30',
    warning: 'hover:border-[#F59E0B]/35',
    success: 'hover:border-[#10B981]/35',
  };
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full text-left px-3.5 py-2.5 rounded-2xl bg-white/55 border border-white/75 ${toneBorder[tone]} hover:bg-white/85 transition-all duration-200 cursor-pointer space-y-0.5`}
    >
      <p className="text-xs font-semibold text-[#0F172A]">{title}</p>
      <p className="text-[11px] text-[#475569] leading-snug">{detail}</p>
    </button>
  );
};

export const GlassProfileCard: React.FC<{
  name: string;
  meta: string;
  avatar?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}> = ({ name, meta, avatar, action, className = '' }) => (
  <GlassCard className={`p-4 flex items-center justify-between gap-3 ${className}`}>
    <div className="flex items-center gap-3 min-w-0">
      {avatar}
      <div className="min-w-0">
        <p className="text-sm font-semibold text-[#0F172A] truncate">{name}</p>
        <p className="text-xs text-[#475569] truncate">{meta}</p>
      </div>
    </div>
    {action && <div className="shrink-0">{action}</div>}
  </GlassCard>
);

export const GlassAudioPanel: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => (
  <div
    className={`rounded-3xl hs-liquid-glass ${className}`}
  >
    {children}
  </div>
);

/** Reusable Liquid Glass modal dialog with luminous frosted backdrop and Escape support. */
export const GlassModal: React.FC<{
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  maxWidth?: string;
  children: React.ReactNode;
}> = ({ open, onClose, title, subtitle, maxWidth = 'max-w-2xl', children }) => {
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/15 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full ${maxWidth} max-h-[88vh] rounded-3xl hs-liquid-glass bg-white/75 flex flex-col overflow-hidden animate-fade-up`}
      >
        {(title || subtitle) && (
          <div className="px-6 py-4 border-b border-white/80 flex items-center justify-between gap-3">
            <div className="min-w-0">
              {title && (
                <h2 className="font-display text-sm font-semibold text-[#0F172A] truncate">
                  {title}
                </h2>
              )}
              {subtitle && (
                <p className="text-[11px] font-mono text-[#64748B] truncate mt-0.5 tabular-nums">
                  {subtitle}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="px-3 py-1.5 rounded-full hs-neu-control text-xs font-medium text-[#475569] hover:text-[#0F172A] transition-all cursor-pointer"
            >
              Close
            </button>
          </div>
        )}
        <div className="flex-1 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
};

/** Compact styled dropdown select matching the Soft Neumorphic / Pearl Mist token system. */
export const GlassDropdown: React.FC<
  React.SelectHTMLAttributes<HTMLSelectElement> & { label?: string }
> = ({ label, className = '', children, ...props }) => {
  const select = (
    <select
      className={`w-full px-3.5 py-2.5 rounded-2xl hs-neu-inset text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 transition-all ${className}`}
      {...props}
    >
      {children}
    </select>
  );
  if (!label) return select;
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-medium text-[#475569]">{label}</span>
      {select}
    </label>
  );
};

/** Subtle frosted glass CSS-only tooltip wrapper. */
export const GlassTooltip: React.FC<{
  content: string;
  children: React.ReactNode;
}> = ({ content, children }) => (
  <span className="relative inline-flex group">
    {children}
    <span
      role="tooltip"
      className="pointer-events-none opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-150 absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-1 rounded-full bg-white/92 backdrop-blur-xl border border-white/90 text-[#0F172A] text-[11px] font-medium whitespace-nowrap shadow-[0_8px_24px_rgba(30,41,59,0.12)] z-40"
    >
      {content}
    </span>
  </span>
);

/** Live connection indicator — render strictly when reflecting a real active stream or voice call. */
export const AIStatusIndicator: React.FC<{
  state: 'idle' | 'connecting' | 'live' | 'error';
  label?: string;
}> = ({ state, label }) => {
  const dotStyles: Record<string, string> = {
    idle: 'bg-[#64748B]',
    connecting: 'bg-[#F59E0B] animate-pulse',
    live: 'bg-[#10B981] shadow-[0_0_10px_rgba(16,185,129,0.65)]',
    error: 'bg-[#F43F5E]',
  };
  const fallbackLabels: Record<string, string> = {
    idle: 'Standby',
    connecting: 'Connecting',
    live: 'Live',
    error: 'Disconnected',
  };
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-medium text-[#475569]">
      <span className={`w-2 h-2 rounded-full shrink-0 ${dotStyles[state]}`} aria-hidden="true" />
      <span>{label ?? fallbackLabels[state]}</span>
    </span>
  );
};

/** Premium luminous empty state card with balanced whitespace and clear primary CTA. */
export const PremiumEmptyState: React.FC<{
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}> = ({ icon, title, description, action, className = '' }) => (
  <div
    className={`rounded-3xl border border-dashed border-slate-300/75 bg-white/45 backdrop-blur-xl p-8 sm:p-10 text-center space-y-3 ${className}`}
  >
    {icon && (
      <div className="mx-auto w-12 h-12 rounded-2xl hs-neu-control flex items-center justify-center text-[#2563EB]">
        {icon}
      </div>
    )}
    <p className="font-display text-sm font-semibold text-[#0F172A]">{title}</p>
    <p className="text-xs text-[#475569] max-w-md mx-auto leading-relaxed">
      {description}
    </p>
    {action && <div className="pt-1 flex justify-center">{action}</div>}
  </div>
);

/** Liquid shimmer loading skeleton matching Pearl Mist palette. */
export const LoadingSkeleton: React.FC<{
  rows?: number;
  className?: string;
}> = ({ rows = 3, className = '' }) => (
  <div className={`space-y-3 ${className}`} aria-hidden="true">
    {Array.from({ length: rows }, (_, i) => (
      <div
        key={i}
        className={`hs-skeleton rounded-xl h-4 ${i === rows - 1 ? 'w-2/3' : 'w-full'}`}
      />
    ))}
  </div>
);
