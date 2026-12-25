import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { Award, Printer } from 'lucide-react';
import { CertificationRecord, ProgressStats, SavedSession } from '../types';
import { CERTIFICATIONS } from '../data/enterpriseConstants';
import { usePerformanceTier } from './three/PerformanceTierContext';
import { GlassButton, GlassCard, LiquidGlassPanel } from './ui';

const AchievementObject = lazy(() =>
  import('./three/AchievementObject').then((m) => ({ default: m.AchievementObject }))
);

function useIsDarkTheme(explicit?: boolean): boolean {
  const [dark, setDark] = useState<boolean>(() =>
    explicit !== undefined
      ? explicit
      : typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
  );
  useEffect(() => {
    if (explicit !== undefined) {
      setDark(explicit);
      return;
    }
    const update = () => setDark(document.documentElement.classList.contains('dark'));
    update();
    const obs = new MutationObserver(update);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => obs.disconnect();
  }, [explicit]);
  return dark;
}

interface CertificationsViewProps {
  displayName: string;
  sessions: SavedSession[];
  stats: ProgressStats;
  savedCerts: CertificationRecord[];
  onSaveCert: (rec: CertificationRecord) => Promise<void>;
  isDark?: boolean;
}

export const CertificationsView: React.FC<CertificationsViewProps> = ({
  displayName,
  sessions,
  stats,
  savedCerts,
  onSaveCert,
  isDark,
}) => {
  const { tier } = usePerformanceTier();
  const darkTheme = useIsDarkTheme(isDark);
  const [selectedId, setSelectedId] = useState(CERTIFICATIONS[0].id);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  const cert = CERTIFICATIONS.find((c) => c.id === selectedId) || CERTIFICATIONS[0];
  const existing = savedCerts.find((c) => c.certId === cert.id);
  const isEarned = Boolean(existing?.passed);

  const practicalStats = useMemo(() => {
    const relevant = sessions.filter((s) => cert.requiredModes.includes(s.mode));
    const avg = (arr: number[]) => (arr.length === 0 ? 0 : Math.round(arr.reduce((a, b) => a + b, 0) / arr.length));
    return {
      count: relevant.length,
      roleplayScore: avg(relevant.map((s) => s.report.totalScore || 0)),
      objectionScore: Math.round(stats.objectionHandlingScore || 0),
      discoveryScore: Math.round(stats.discoverySkillsScore || 0),
    };
  }, [sessions, cert.requiredModes, stats]);

  const submitExam = async () => {
    if (cert.quiz.some((_, i) => answers[i] === undefined)) {
      setFeedback('Please answer all knowledge questions first.');
      return;
    }
    const correct = cert.quiz.filter((q, i) => answers[i] === q.correct).length;
    const knowledgeScore = Math.round((correct / cert.quiz.length) * 100);
    const hasPractical = practicalStats.count >= 1;
    const finalScore = hasPractical
      ? Math.round(
          knowledgeScore * 0.35 +
            practicalStats.roleplayScore * 0.35 +
            (practicalStats.objectionScore || practicalStats.roleplayScore) * 0.15 +
            (practicalStats.discoveryScore || practicalStats.roleplayScore) * 0.15
        )
      : Math.round(knowledgeScore * 0.35);

    const passed = hasPractical && finalScore >= cert.minPassScore && knowledgeScore >= 66;
    await onSaveCert({
      id: `certrec-${cert.id}`,
      certId: cert.id,
      title: cert.title,
      knowledgeScore,
      roleplayScore: practicalStats.roleplayScore,
      objectionScore: practicalStats.objectionScore,
      discoveryScore: practicalStats.discoveryScore,
      finalScore,
      passed,
      issuedAt: passed ? new Date().toISOString() : undefined,
      holderName: displayName || 'Sales Trainee',
      updatedAt: new Date().toISOString(),
    });
    setFeedback(
      passed
        ? `Passed! HumanSales AI training certificate issued (${finalScore}/100).`
        : !hasPractical
        ? `Knowledge score ${knowledgeScore}%. Complete at least 1 practical roleplay in (${cert.requiredModes.join(', ')}) to qualify.`
        : `Final score ${finalScore}/100 (minimum required: ${cert.minPassScore}). Keep practising and retry.`
    );
  };

  return (
    <div className="max-w-5xl mx-auto px-5 sm:px-8 py-8 space-y-6 animate-fade-up">
      <LiquidGlassPanel accent={isEarned ? 'emerald' : 'blue'} className="p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5 print:hidden">
        <div className="space-y-1.5">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Elite Sales Training · HumanSales AI internal training certificates (not accredited qualifications)
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Sales Certification &amp; Assessment Centre
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-300 pt-1">
            {isEarned
              ? `Certified medallion unlocked for ${cert.title}`
              : `Earn ${cert.minPassScore}/100 combined score to unlock this titanium medallion`}
          </p>
        </div>

        <div className="w-36 h-36 sm:w-40 sm:h-40 rounded-2xl bg-slate-100 dark:bg-[#050507] border border-slate-200 dark:border-white/[0.08] overflow-hidden shrink-0 self-center sm:self-auto shadow-lg">
          <Suspense fallback={null}>
            <AchievementObject tier={tier} isDark={darkTheme} earned={isEarned} className="w-full h-full" />
          </Suspense>
        </div>
      </LiquidGlassPanel>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 print:hidden">
        {CERTIFICATIONS.map((c) => {
          const rec = savedCerts.find((s) => s.certId === c.id);
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                setSelectedId(c.id);
                setAnswers({});
                setFeedback(null);
              }}
              className={`text-left p-4 rounded-2xl border transition-all cursor-pointer space-y-1 hs-surface-lift ${
                selectedId === c.id
                  ? rec?.passed
                    ? 'hs-liquid-panel hs-module-hero-emerald border-emerald-500/55'
                    : 'hs-liquid-panel hs-module-hero-blue border-blue-500/55'
                  : 'hs-glass hover:border-blue-500/30'
              }`}
            >
              <p className="text-sm font-semibold text-slate-900 dark:text-white">{c.title}</p>
              <p
                className={`text-[11px] font-mono tabular-nums ${
                  rec?.passed ? 'text-emerald-600 dark:text-emerald-400 font-medium' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Pass mark {c.minPassScore}/100 · {rec?.passed ? 'Certified' : rec ? `Last ${rec.finalScore}/100` : 'Not attempted'}
              </p>
            </button>
          );
        })}
      </div>

      <GlassCard elevated className="p-6 space-y-5 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">{cert.title}</h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">{cert.description}</p>
          </div>
          <p className="text-xs tabular-nums text-slate-500 dark:text-slate-400">
            Practical evidence: {practicalStats.count} session(s) · Avg {practicalStats.roleplayScore}/100
          </p>
        </div>

        <div className="space-y-4">
          {cert.quiz.map((q, qi) => (
            <div key={qi} className="space-y-2 text-xs">
              <p className="font-medium text-slate-900 dark:text-white">
                {qi + 1}. {q.q}
              </p>
              <div className="space-y-1.5">
                {q.options.map((opt, oi) => (
                  <label
                    key={oi}
                    className="flex items-center gap-2.5 p-2.5 rounded-lg bg-slate-50 dark:bg-[#050507] border border-slate-200 dark:border-white/[0.07] cursor-pointer text-slate-700 dark:text-slate-300"
                  >
                    <input
                      type="radio"
                      name={`q-${qi}`}
                      checked={answers[qi] === oi}
                      onChange={() => setAnswers((prev) => ({ ...prev, [qi]: oi }))}
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>

        {feedback && (
          <p
            className={`text-xs px-4 py-2.5 rounded-lg border ${
              feedback.startsWith('Passed!')
                ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border-emerald-500/25'
                : 'text-blue-700 dark:text-blue-300 bg-blue-500/10 border-blue-500/25'
            }`}
          >
            {feedback}
          </p>
        )}

        <GlassButton variant="primary" onClick={submitExam}>
          Submit Assessment
        </GlassButton>
      </GlassCard>

      {existing?.passed && (
        <LiquidGlassPanel accent="emerald" className="p-7 border-2 border-emerald-500/45 space-y-3 text-center print:bg-white print:border-black">
          <Award className="w-8 h-8 text-emerald-500 mx-auto" />
          <p className="text-xs uppercase tracking-widest text-slate-500 dark:text-slate-400">
            HumanSales AI Training Certificate (Non-Accredited)
          </p>
          <h3 className="text-2xl font-bold text-slate-900 dark:text-white">{existing.holderName}</h3>
          <p className="text-sm text-slate-700 dark:text-slate-300">
            Completed <strong>{existing.title}</strong> with an assessed score of <strong>{existing.finalScore}/100</strong>.
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Issued {existing.issuedAt ? new Date(existing.issuedAt).toLocaleDateString('en-GB') : ''} · Practice simulation certificate only — not an accredited professional qualification.
          </p>
          <GlassButton variant="glass" size="sm" onClick={() => window.print()} className="print:hidden">
            <Printer className="w-3.5 h-3.5" /> Print / Save Certificate PDF
          </GlassButton>
        </LiquidGlassPanel>
      )}
    </div>
  );
};

