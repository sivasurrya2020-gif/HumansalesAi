import React, { useMemo, useState } from 'react';
import { Award, Building2, CheckCircle2, Send, Sparkles, Users } from 'lucide-react';
import {
  CoachMessage,
  CrmLead,
  NavRoute,
  ProgressStats,
  SalesCompanyState,
  SavedSession,
} from '../types';
import { COMPANY_RANKS, computeUnlockedRank, SIMULATED_COMPANIES } from '../data/ultimateConstants';
import { formatMoney } from '../data/constants';
import { askSalesManager } from '../utils/api';
import {
  GlassButton,
  GlassCard,
  GlassDropdown,
  GlassInput,
  GlassModuleHero,
  GlassTabs,
  LiquidGlassPanel,
} from './ui/glass';

interface SalesCompanyViewProps {
  companyState: SalesCompanyState;
  stats: ProgressStats;
  sessions: SavedSession[];
  leads: CrmLead[];
  onSaveCompanyState: (next: SalesCompanyState) => void;
  onNavigate: (route: NavRoute) => void;
}

export const SalesCompanyView: React.FC<SalesCompanyViewProps> = ({
  companyState,
  stats,
  sessions,
  leads,
  onSaveCompanyState,
  onNavigate,
}) => {
  const [tab, setTab] = useState<'overview' | 'shift' | 'manager' | 'promotions'>('overview');
  const [managerInput, setManagerInput] = useState('');
  const [isAsking, setIsAsking] = useState(false);
  const [managerError, setManagerError] = useState<string | null>(null);
  const [shiftNotes, setShiftNotes] = useState('');
  const [shiftSavedMsg, setShiftSavedMsg] = useState<string | null>(null);

  const company =
    SIMULATED_COMPANIES.find((c) => c.id === companyState.activeCompanyId) ||
    SIMULATED_COMPANIES[0];
  const unlockedRank = useMemo(
    () => computeUnlockedRank(stats.totalSessions, stats.averageScore, stats.successfulAppointments),
    [stats.totalSessions, stats.averageScore, stats.successfulAppointments]
  );

  const recentMistakes = useMemo(
    () => sessions.slice(0, 6).flatMap((s) => s.report.biggestMistakes || []).slice(0, 8),
    [sessions]
  );

  const todayKey = new Date().toISOString().slice(0, 10);
  const todaySessions = sessions.filter((s) => s.createdAt.slice(0, 10) === todayKey);
  const todayBooked = todaySessions.filter(
    (s) => s.report.outcomeVerdict === 'Appointment Booked'
  ).length;

  const handleSwitchCompany = (companyId: string) => {
    onSaveCompanyState({ ...companyState, activeCompanyId: companyId, rank: unlockedRank });
  };

  const handleSubmitShift = () => {
    if (!shiftNotes.trim()) return;
    const report = {
      id: `shift-${Date.now()}`,
      dateKey: todayKey,
      companyId: company.id,
      leadsReviewed: leads.filter((l) => l.stage !== 'New Lead').length,
      conversationsStarted: todaySessions.length,
      appointmentsBooked: todayBooked,
      notes: shiftNotes.trim(),
      submittedAt: new Date().toISOString(),
    };
    onSaveCompanyState({
      ...companyState,
      rank: unlockedRank,
      shiftReports: [report, ...companyState.shiftReports].slice(0, 30),
    });
    setShiftNotes('');
    setShiftSavedMsg('Daily shift report saved using your real today activity.');
    setTimeout(() => setShiftSavedMsg(null), 4000);
  };

  const runManager = async (mode: 'briefing' | 'review' | 'weekly_1on1' | 'chat', text: string) => {
    setIsAsking(true);
    setManagerError(null);
    const userMsg: CoachMessage = {
      id: `mgr-u-${Date.now()}`,
      role: 'user',
      text,
      timestamp: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
    };
    const nextHistory = [...companyState.managerMessages, userMsg];
    onSaveCompanyState({ ...companyState, managerMessages: nextHistory, rank: unlockedRank });
    setManagerInput('');
    try {
      const reply = await askSalesManager({
        companyName: company.name,
        rank: unlockedRank,
        mode,
        message: text,
        history: companyState.managerMessages,
        stats: {
          totalSessions: stats.totalSessions,
          averageScore: stats.averageScore,
          successfulAppointments: stats.successfulAppointments,
          weakestSkills: stats.weakestSkills,
          strongestSkills: stats.strongestSkills,
          dailyStreak: stats.dailyStreak,
        },
        recentMistakes,
      });
      const mgrMsg: CoachMessage = {
        id: `mgr-a-${Date.now()}`,
        role: 'coach',
        text: reply,
        timestamp: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
      };
      onSaveCompanyState({
        ...companyState,
        managerMessages: [...nextHistory, mgrMsg].slice(-40),
        rank: unlockedRank,
      });
    } catch (err) {
      setManagerError(err instanceof Error ? err.message : 'Manager unavailable right now.');
    } finally {
      setIsAsking(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 space-y-6 animate-fade-up">
      <GlassModuleHero
        accent="blue"
        kicker="Simulated Employer Environment — Not a real job or real employer"
        title={company.name}
        description={`Current performance-based rank: ${unlockedRank} · ${company.market} · ${formatMoney(company.offerPrice, company.currency)}`}
        rightSlot={
          <div className="w-full sm:w-64">
            <GlassDropdown
              aria-label="Switch simulated company"
              value={company.id}
              onChange={(e) => handleSwitchCompany(e.target.value)}
            >
              {SIMULATED_COMPANIES.map((c) => (
                <option
                  key={c.id}
                  value={c.id}
                  className="bg-white dark:bg-[#0c0d12] text-slate-900 dark:text-white"
                >
                  {c.type} — {c.name.replace(' (Simulated)', '')}
                </option>
              ))}
            </GlassDropdown>
          </div>
        }
      >
        <GlassTabs
          items={[
            { id: 'overview', label: 'Company Playbook' },
            { id: 'shift', label: 'Daily Shift & Report' },
            { id: 'manager', label: 'Live AI Sales Manager' },
            { id: 'promotions', label: 'Promotions Path' },
          ]}
          active={tab}
          onChange={(id) => setTab(id)}
        />
      </GlassModuleHero>

      {tab === 'overview' && (
        <div className="grid md:grid-cols-2 gap-6">
          <LiquidGlassPanel className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2 text-slate-900 dark:text-white font-semibold text-sm">
              <Building2 className="w-4 h-4 text-blue-500 dark:text-blue-400" />
              Offer &amp; ICP
            </div>
            <div className="text-xs space-y-2 text-slate-700 dark:text-slate-300 leading-relaxed">
              <p>
                <span className="text-slate-500 dark:text-slate-400">Product:</span>{' '}
                {company.offerName} ({formatMoney(company.offerPrice, company.currency)})
              </p>
              <p>
                <span className="text-slate-500 dark:text-slate-400">Ideal Customer:</span>{' '}
                {company.icp}
              </p>
              <p>
                <span className="text-slate-500 dark:text-slate-400">Commission Model:</span>{' '}
                {company.commissionStructure}
              </p>
              <p>
                <span className="text-slate-500 dark:text-slate-400">Manager Note:</span>{' '}
                {company.managerInstructions}
              </p>
            </div>
            <div className="pt-3 border-t border-slate-200/70 dark:border-white/[0.08] space-y-1.5">
              <p className="text-xs font-semibold text-slate-900 dark:text-slate-200">
                Sales Process
              </p>
              <ol className="text-xs text-slate-600 dark:text-slate-400 space-y-1 list-decimal list-inside">
                {company.salesProcess.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </div>
          </LiquidGlassPanel>

          <div className="space-y-4">
            <GlassCard className="p-5 space-y-3">
              <div className="flex items-center gap-2 text-slate-900 dark:text-white font-semibold text-sm">
                <Users className="w-4 h-4 text-violet-500 dark:text-violet-400" />
                Team Structure (AI Colleagues)
              </div>
              <div className="space-y-2">
                {company.teamStructure.map((m) => (
                  <div
                    key={m.name}
                    className="text-xs flex justify-between gap-3 pb-2 border-b border-slate-200/70 dark:border-white/[0.06] last:border-b-0 last:pb-0"
                  >
                    <div>
                      <p className="text-slate-900 dark:text-slate-200 font-medium">{m.name}</p>
                      <p className="text-slate-500 dark:text-slate-400">{m.role}</p>
                    </div>
                    <p className="text-slate-600 dark:text-slate-400 text-right max-w-[200px]">
                      {m.focus}
                    </p>
                  </div>
                ))}
              </div>
            </GlassCard>

            <GlassCard className="p-5 space-y-2">
              <p className="text-xs font-semibold text-slate-900 dark:text-slate-200">
                Daily KPIs &amp; Policies
              </p>
              <ul className="text-xs text-slate-600 dark:text-slate-400 space-y-1">
                {company.dailyKpis.map((k) => (
                  <li key={k}>• {k}</li>
                ))}
              </ul>
              <div className="pt-2 border-t border-slate-200/70 dark:border-white/[0.06] text-xs text-amber-700 dark:text-amber-200/90 space-y-1">
                {company.policies.map((p) => (
                  <p key={p}>Policy: {p}</p>
                ))}
              </div>
            </GlassCard>
          </div>
        </div>
      )}

      {tab === 'shift' && (
        <div className="grid md:grid-cols-2 gap-6">
          <GlassCard className="p-5 space-y-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Today&apos;s Working Day Checklist
            </h2>
            <div className="space-y-2.5 text-xs">
              {[
                { label: 'Review assigned leads in CRM', route: 'crm' as NavRoute },
                { label: 'Run DM Setter or Cold Calling session', route: 'dm_setter' as NavRoute },
                { label: 'Handle objections in Discovery Lab', route: 'discovery_lab' as NavRoute },
                { label: 'Send a non-pushy Follow-up', route: 'follow_up' as NavRoute },
                { label: 'Update CRM stages & follow-up dates', route: 'crm' as NavRoute },
              ].map((step) => (
                <button
                  key={step.label}
                  type="button"
                  onClick={() => onNavigate(step.route)}
                  className="w-full p-3 rounded-xl hs-neu-inset hover:border-blue-500/40 flex items-center justify-between text-left text-slate-800 dark:text-slate-200 cursor-pointer transition-colors"
                >
                  <span>{step.label}</span>
                  <span className="text-blue-600 dark:text-blue-400 font-medium">Open →</span>
                </button>
              ))}
            </div>
          </GlassCard>

          <LiquidGlassPanel className="p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Submit End-of-Shift Report
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              Today auto-tracked: {todaySessions.length} sessions · {todayBooked} appointments booked
            </p>
            <textarea
              rows={4}
              value={shiftNotes}
              onChange={(e) => setShiftNotes(e.target.value)}
              placeholder="Summarize what objections came up, what you learned, and tomorrow's priority..."
              className="w-full px-3.5 py-2.5 rounded-xl hs-neu-inset text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-500/70"
            />
            {shiftSavedMsg && (
              <p className="text-xs text-emerald-600 dark:text-emerald-400">{shiftSavedMsg}</p>
            )}
            <GlassButton variant="primary" size="sm" onClick={handleSubmitShift}>
              Save Daily Report
            </GlassButton>
            {companyState.shiftReports.length > 0 && (
              <div className="pt-3 border-t border-slate-200/70 dark:border-white/[0.08] space-y-2 max-h-48 overflow-y-auto">
                {companyState.shiftReports.slice(0, 5).map((r) => (
                  <div
                    key={r.id}
                    className="text-xs pb-2 border-b border-slate-200/60 dark:border-white/[0.06] last:border-b-0"
                  >
                    <p className="text-slate-800 dark:text-slate-200 font-mono tabular-nums">
                      {r.dateKey} · {r.conversationsStarted} sessions · {r.appointmentsBooked} booked
                    </p>
                    <p className="text-slate-500 dark:text-slate-400 mt-0.5">{r.notes}</p>
                  </div>
                ))}
              </div>
            )}
          </LiquidGlassPanel>
        </div>
      )}

      {tab === 'manager' && (
        <LiquidGlassPanel className="p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-violet-500 dark:text-violet-400" />
                Live AI Sales Manager
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Direct coaching based strictly on your real saved session scores and mistakes.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <GlassButton
                variant="glass"
                size="sm"
                disabled={isAsking}
                onClick={() => runManager('briefing', 'Give me my daily briefing and focus for today.')}
              >
                Daily Briefing
              </GlassButton>
              <GlassButton
                variant="glass"
                size="sm"
                disabled={isAsking}
                onClick={() =>
                  runManager(
                    'review',
                    'Review my recent performance honestly and call out my repeated mistakes.'
                  )
                }
              >
                Performance Review
              </GlassButton>
              <GlassButton
                variant="glass"
                size="sm"
                disabled={isAsking}
                onClick={() =>
                  runManager(
                    'weekly_1on1',
                    'Run our weekly 1-on-1 check-in and set one concrete goal.'
                  )
                }
              >
                Weekly 1-on-1
              </GlassButton>
            </div>
          </div>

          <div className="space-y-3 max-h-80 overflow-y-auto p-3.5 rounded-xl hs-neu-inset">
            {companyState.managerMessages.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-8 text-center">
                Click Daily Briefing, Performance Review, or ask your manager a question below.
              </p>
            ) : (
              companyState.managerMessages.map((m) => (
                <div
                  key={m.id}
                  className={`text-xs p-3 rounded-xl ${
                    m.role === 'user'
                      ? 'bg-gradient-to-br from-blue-500/20 to-violet-500/15 border border-blue-500/25 ml-8 text-slate-900 dark:text-white'
                      : 'hs-glass mr-8 text-slate-800 dark:text-slate-200'
                  }`}
                >
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 mb-1 tabular-nums">
                    {m.role === 'user' ? 'You' : 'Sales Manager (AI)'} · {m.timestamp}
                  </p>
                  <p className="whitespace-pre-wrap leading-relaxed">{m.text}</p>
                </div>
              ))
            )}
          </div>

          {managerError && <p className="text-xs text-rose-600 dark:text-rose-400">{managerError}</p>}

          <div className="flex gap-2.5">
            <GlassInput
              value={managerInput}
              onChange={(e) => setManagerInput(e.target.value)}
              onKeyDown={(e) =>
                e.key === 'Enter' && managerInput.trim() && runManager('chat', managerInput.trim())
              }
              placeholder="Ask your manager about a tough call or target..."
              className="flex-1"
            />
            <GlassButton
              variant="primary"
              size="md"
              disabled={isAsking || !managerInput.trim()}
              onClick={() => runManager('chat', managerInput.trim())}
            >
              <Send className="w-3.5 h-3.5" /> Ask
            </GlassButton>
          </div>
        </LiquidGlassPanel>
      )}

      {tab === 'promotions' && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          {COMPANY_RANKS.map((tier) => {
            const unlocked =
              stats.totalSessions >= tier.minSessions &&
              stats.averageScore >= tier.minAvgScore &&
              stats.successfulAppointments >= tier.minAppointments;
            return (
              <GlassCard
                key={tier.rank}
                lift
                className={`p-4 space-y-2 ${
                  unlocked
                    ? 'border-violet-500/45 bg-violet-500/[0.08] dark:bg-violet-500/[0.12]'
                    : ''
                }`}
              >
                <div className="flex items-center justify-between">
                  <Award
                    className={`w-4 h-4 ${
                      unlocked
                        ? 'text-violet-600 dark:text-violet-400'
                        : 'text-slate-400 dark:text-slate-600'
                    }`}
                  />
                  {unlocked && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />
                  )}
                </div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">{tier.rank}</p>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                  {tier.minSessions} sessions · {tier.minAvgScore}+ avg · {tier.minAppointments} booked
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  {tier.perk}
                </p>
              </GlassCard>
            );
          })}
        </div>
      )}
    </div>
  );
};
