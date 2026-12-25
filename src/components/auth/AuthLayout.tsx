import React from 'react';
import { BrandMark } from '../BrandMark';

export interface AuthLayoutProps {
  visual: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Split-screen midnight-navy authentication layout with ambient electric-blue,
 * ice-cyan, and restrained violet lighting. Simplifies gracefully on mobile.
 */
export const AuthLayout: React.FC<AuthLayoutProps> = ({ visual, children }) => {
  return (
    <div className="min-h-screen w-full bg-[#050914] text-[#F1F5F9] flex flex-col lg:flex-row relative overflow-x-hidden overflow-y-auto selection:bg-[#38BDF8]/30 selection:text-white">
      {/* Midnight Navy Ambient Lighting Canvas */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
        <div
          className="absolute -top-32 -left-24 w-[520px] h-[520px] rounded-full opacity-45 blur-[120px]"
          style={{
            background: 'radial-gradient(circle, rgba(37, 99, 235, 0.55) 0%, transparent 70%)',
          }}
        />
        <div
          className="absolute top-[18%] left-[32%] w-[440px] h-[440px] rounded-full opacity-35 blur-[130px]"
          style={{
            background: 'radial-gradient(circle, rgba(56, 189, 248, 0.38) 0%, transparent 70%)',
          }}
        />
        <div
          className="absolute -bottom-36 -right-24 w-[540px] h-[540px] rounded-full opacity-35 blur-[140px]"
          style={{
            background: 'radial-gradient(circle, rgba(124, 58, 237, 0.42) 0%, transparent 70%)',
          }}
        />
        {/* Subtle Architectural Grid */}
        <div
          className="absolute inset-0 opacity-[0.14]"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(148, 163, 184, 0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(148, 163, 184, 0.14) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
            maskImage: 'radial-gradient(ellipse 80% 75% at 50% 45%, #000 20%, transparent 80%)',
            WebkitMaskImage:
              'radial-gradient(ellipse 80% 75% at 50% 45%, #000 20%, transparent 80%)',
          }}
        />
      </div>

      {/* Left Brand Experience (Desktop) */}
      <aside className="hidden lg:flex lg:w-[52%] xl:w-[54%] relative z-10 flex-col justify-between p-10 xl:p-14 border-r border-white/[0.07] bg-gradient-to-br from-[#070D1D]/80 via-[#060B18]/65 to-[#0B1224]/75 backdrop-blur-sm">
        <div className="flex items-center justify-between">
          <BrandMark size="lg" variant="dark" />
          <span className="text-[11px] font-mono tracking-[0.14em] uppercase text-[#94A3B8]">
            Elite Sales Intelligence
          </span>
        </div>

        <div className="my-auto py-8 max-w-xl w-full space-y-7">
          {visual}

          <div className="space-y-3.5">
            <p className="text-xs font-mono font-medium uppercase tracking-[0.16em] text-[#38BDF8]">
              HumanSales AI Platform
            </p>
            <h1 className="font-display text-4xl xl:text-[44px] font-bold tracking-[-0.03em] leading-[1.08] text-[#F8FAFC] text-balance">
              Master the Art of Human Selling.
            </h1>
            <p className="text-[15px] text-[#94A3B8] leading-relaxed max-w-lg">
              Train real buyer conversations across voice calls, DM setting, discovery, and
              negotiation with adaptive psychology, live pipeline intelligence, and measurable Skill
              DNA analytics.
            </p>
          </div>

          {/* Unboxed typographic capability row (no pill clutter) */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-4 border-t border-white/[0.08] text-xs text-[#CBD5E1]">
            <span>Sales Psychology</span>
            <span className="text-white/25" aria-hidden="true">·</span>
            <span>Executive Communication</span>
            <span className="text-white/25" aria-hidden="true">·</span>
            <span>Negotiation Mastery</span>
            <span className="text-white/25" aria-hidden="true">·</span>
            <span>AI Roleplay Engine</span>
          </div>
        </div>

        <div className="flex items-center justify-between text-[11px] text-[#64748B]">
          <span>Protected personal workspace</span>
          <span className="font-mono tabular-nums">26 Modes · 40 Markets</span>
        </div>
      </aside>

      {/* Right Authentication Panel */}
      <main className="flex-1 flex flex-col items-center justify-center px-5 py-8 sm:px-8 sm:py-12 relative z-10 min-h-screen lg:min-h-0">
        <div className="w-full max-w-[440px] space-y-6 animate-fade-up">
          {/* Compact Mobile Header */}
          <div className="flex lg:hidden items-center justify-between pb-1">
            <BrandMark size="md" variant="dark" />
            <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#38BDF8]">
              Sales AI
            </span>
          </div>

          {children}

          <p className="text-center text-[11px] text-[#64748B]">
            Secured with encrypted Firebase Authentication
          </p>
        </div>
      </main>
    </div>
  );
};
