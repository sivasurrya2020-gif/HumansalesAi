import React, { useState } from 'react';
import { Loader2, Plus, Printer, Save, Sparkles, Trash2 } from 'lucide-react';
import { ProgressStats, ResumeDocument, ResumeRolePreset, SavedSession } from '../types';
import { createDefaultResume, INTERVIEW_ROLES } from '../data/ultimateConstants';
import { getModeLabel } from '../data/constants';
import { polishResumeSummary } from '../utils/api';
import { GlassButton, GlassCard, GlassModuleHero, GlassTabs, LiquidGlassPanel } from './ui/glass';

interface ResumePortfolioViewProps {
  displayName: string;
  resumes: ResumeDocument[];
  sessions: SavedSession[];
  stats: ProgressStats;
  onSaveResume: (doc: ResumeDocument) => Promise<void>;
  onOpenSession: (session: SavedSession) => void;
}

const fieldCls =
  'w-full px-3 py-2 rounded-xl hs-neu-inset bg-transparent text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-500 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500/40';

export const ResumePortfolioView: React.FC<ResumePortfolioViewProps> = ({
  displayName,
  resumes,
  sessions,
  stats,
  onSaveResume,
  onOpenSession,
}) => {
  const [tab, setTab] = useState<'resume' | 'portfolio'>('resume');
  const [preset, setPreset] = useState<ResumeRolePreset>('DM Setter');
  const [doc, setDoc] = useState<ResumeDocument>(
    () => resumes.find((r) => r.rolePreset === 'DM Setter') || createDefaultResume('DM Setter', displayName)
  );
  const [isPolishing, setIsPolishing] = useState(false);
  const [tips, setTips] = useState<string[]>([]);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSelectPreset = (nextPreset: ResumeRolePreset) => {
    setPreset(nextPreset);
    const existing = resumes.find((r) => r.rolePreset === nextPreset);
    setDoc(existing || createDefaultResume(nextPreset, doc.fullName || displayName));
    setTips([]);
  };

  const handleSave = async () => {
    await onSaveResume({ ...doc, updatedAt: new Date().toISOString() });
    setSavedNotice('Resume draft saved locally.');
    setTimeout(() => setSavedNotice(null), 3000);
  };

  const handlePolish = async () => {
    setIsPolishing(true);
    setError(null);
    try {
      const expText = doc.workExperience.map((w) => `${w.role} at ${w.company} (${w.period}): ${w.highlights}`).join('; ');
      const res = await polishResumeSummary({
        rolePreset: doc.rolePreset,
        currentSummary: doc.summary,
        skills: doc.skills,
        experienceSummary: expText,
        trainingNotes: `${doc.training}. Completed ${stats.totalSessions} simulated practice sessions (avg ${stats.averageScore}/100).`,
      });
      setDoc((prev) => ({ ...prev, summary: res.polishedSummary }));
      setTips(res.tips || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not polish summary.');
    } finally {
      setIsPolishing(false);
    }
  };

  const addWorkEntry = () => {
    setDoc((prev) => ({
      ...prev,
      workExperience: [...prev.workExperience, { id: `we-${Date.now()}`, role: '', company: '', period: '', highlights: '' }],
    }));
  };

  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 space-y-6 animate-fade-up">
      <div className="print:hidden">
        <GlassModuleHero
          accent="emerald"
          kicker="Career Suite · Simulated training is always clearly distinguished from real employment"
          title="Resume & Sales Portfolio"
          description="Craft an honest, role-specific sales resume alongside a verified record of your simulated practice sessions."
          rightSlot={
            <div className="flex flex-wrap items-center gap-2">
              <GlassButton variant="glass" size="sm" onClick={() => window.print()}>
                <Printer className="w-3.5 h-3.5" /> Export PDF / Print
              </GlassButton>
              <GlassButton variant="emerald" size="sm" onClick={handleSave}>
                <Save className="w-3.5 h-3.5" /> Save Resume
              </GlassButton>
            </div>
          }
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <GlassTabs<'resume' | 'portfolio'>
          active={tab}
          onChange={setTab}
          items={[
            { id: 'resume', label: 'Resume Builder' },
            { id: 'portfolio', label: 'Live Training Portfolio', count: sessions.length },
          ]}
        />
        {savedNotice && <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">{savedNotice}</p>}
        {error && <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>}
      </div>

      {tab === 'resume' ? (
        <div className="grid lg:grid-cols-2 gap-6 items-start">
          {/* Liquid Glass Editor */}
          <GlassCard elevated className="p-5 sm:p-6 space-y-4 text-xs print:hidden">
            <label className="space-y-1.5 block">
              <span className="font-medium text-slate-600 dark:text-slate-300">Role Version Preset</span>
              <select
                value={preset}
                onChange={(e) => handleSelectPreset(e.target.value as ResumeRolePreset)}
                className={fieldCls}
              >
                {INTERVIEW_ROLES.map((r) => (
                  <option key={r} value={r} className="bg-white dark:bg-[#0c0d12] text-slate-900 dark:text-white">
                    {r}
                  </option>
                ))}
              </select>
            </label>

            <div className="grid sm:grid-cols-2 gap-3">
              <input
                placeholder="Full name"
                value={doc.fullName}
                onChange={(e) => setDoc({ ...doc, fullName: e.target.value })}
                className={fieldCls}
              />
              <input
                placeholder="Location (City, Country)"
                value={doc.location}
                onChange={(e) => setDoc({ ...doc, location: e.target.value })}
                className={fieldCls}
              />
              <input
                placeholder="Email"
                value={doc.email}
                onChange={(e) => setDoc({ ...doc, email: e.target.value })}
                className={fieldCls}
              />
              <input
                placeholder="Phone"
                value={doc.phone}
                onChange={(e) => setDoc({ ...doc, phone: e.target.value })}
                className={fieldCls}
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-slate-600 dark:text-slate-300">Professional Summary</span>
                <button
                  type="button"
                  disabled={isPolishing}
                  onClick={handlePolish}
                  className="inline-flex items-center gap-1 font-medium text-emerald-600 dark:text-emerald-300 hover:underline cursor-pointer disabled:opacity-50"
                >
                  {isPolishing ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                  Polish honestly with AI
                </button>
              </div>
              <textarea
                rows={3}
                value={doc.summary}
                onChange={(e) => setDoc({ ...doc, summary: e.target.value })}
                className={fieldCls}
              />
              {tips.length > 0 && (
                <ul className="text-[11px] text-slate-500 dark:text-slate-400 space-y-0.5 pt-1">
                  {tips.map((t, i) => (
                    <li key={i}>• {t}</li>
                  ))}
                </ul>
              )}
            </div>

            <textarea
              rows={2}
              placeholder="Skills (comma separated)"
              value={doc.skills}
              onChange={(e) => setDoc({ ...doc, skills: e.target.value })}
              className={fieldCls}
            />
            <textarea
              rows={2}
              placeholder="Education"
              value={doc.education}
              onChange={(e) => setDoc({ ...doc, education: e.target.value })}
              className={fieldCls}
            />
            <textarea
              rows={2}
              placeholder="Languages & Job Preferences"
              value={`${doc.languages}`}
              onChange={(e) => setDoc({ ...doc, languages: e.target.value })}
              className={fieldCls}
            />

            <div className="space-y-2.5 pt-3 border-t border-slate-200/70 dark:border-white/[0.08]">
              <div className="flex items-center justify-between">
                <span className="text-slate-800 dark:text-slate-200 font-semibold">Real Work Experience (never invented)</span>
                <button
                  type="button"
                  onClick={addWorkEntry}
                  className="inline-flex items-center gap-1 font-medium text-emerald-600 dark:text-emerald-300 hover:underline cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add role
                </button>
              </div>
              {doc.workExperience.map((w, idx) => (
                <div key={w.id} className="p-3 rounded-xl hs-glass space-y-2">
                  <div className="flex gap-2 items-center">
                    <input
                      placeholder="Role"
                      value={w.role}
                      onChange={(e) => {
                        const next = [...doc.workExperience];
                        next[idx] = { ...w, role: e.target.value };
                        setDoc({ ...doc, workExperience: next });
                      }}
                      className={`flex-1 ${fieldCls}`}
                    />
                    <input
                      placeholder="Company"
                      value={w.company}
                      onChange={(e) => {
                        const next = [...doc.workExperience];
                        next[idx] = { ...w, company: e.target.value };
                        setDoc({ ...doc, workExperience: next });
                      }}
                      className={`flex-1 ${fieldCls}`}
                    />
                    <button
                      type="button"
                      onClick={() => setDoc({ ...doc, workExperience: doc.workExperience.filter((x) => x.id !== w.id) })}
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                      aria-label="Remove role"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <input
                    placeholder="Period (e.g. 2024 – Present)"
                    value={w.period}
                    onChange={(e) => {
                      const next = [...doc.workExperience];
                      next[idx] = { ...w, period: e.target.value };
                      setDoc({ ...doc, workExperience: next });
                    }}
                    className={fieldCls}
                  />
                  <textarea
                    rows={2}
                    placeholder="Honest responsibilities or achievements"
                    value={w.highlights}
                    onChange={(e) => {
                      const next = [...doc.workExperience];
                      next[idx] = { ...w, highlights: e.target.value };
                      setDoc({ ...doc, workExperience: next });
                    }}
                    className={fieldCls}
                  />
                </div>
              ))}
            </div>
          </GlassCard>

          {/* Crisp White Print-Safe Resume Preview */}
          <div className="p-8 rounded-2xl bg-white text-zinc-900 space-y-5 shadow-xl border border-slate-200/80 print:shadow-none print:border-0 print:rounded-none">
            <div className="border-b border-zinc-200 pb-4">
              <h2 className="text-2xl font-bold tracking-tight">{doc.fullName || 'Your Name'}</h2>
              <p className="text-sm font-semibold text-emerald-700">{doc.rolePreset}</p>
              <p className="text-xs text-zinc-600 mt-1">
                {[doc.location, doc.email, doc.phone, doc.languages].filter(Boolean).join(' · ') || 'Add your contact details on the left'}
              </p>
            </div>
            {doc.summary && (
              <div className="space-y-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">Summary</p>
                <p className="text-xs leading-relaxed text-zinc-800">{doc.summary}</p>
              </div>
            )}
            <div className="space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">Skills</p>
              <p className="text-xs text-zinc-800">{doc.skills}</p>
            </div>
            {doc.workExperience.length > 0 && (
              <div className="space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">Work Experience</p>
                {doc.workExperience.map((w) => (
                  <div key={w.id} className="text-xs">
                    <p className="font-semibold">
                      {w.role} — {w.company} <span className="font-normal text-zinc-500">({w.period})</span>
                    </p>
                    <p className="text-zinc-700 mt-0.5">{w.highlights}</p>
                  </div>
                ))}
              </div>
            )}
            <div className="space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">Sales Training & Simulated Practice</p>
              <p className="text-xs text-zinc-700">{doc.training}</p>
              <p className="text-xs text-zinc-600 tabular-nums">
                Documented practice record: {stats.totalSessions} completed roleplay sessions (Avg score: {stats.averageScore}/100) — clearly noted as simulated training, not paid employment.
              </p>
            </div>
            {doc.education && (
              <div className="space-y-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">Education</p>
                <p className="text-xs text-zinc-800">{doc.education}</p>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <LiquidGlassPanel accent="emerald" className="p-5 sm:p-6">
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              Verified Practice Portfolio (Simulated Roleplays Only)
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
              All entries below pull strictly from your real saved sessions inside HumanSales AI. Always present these honestly to recruiters as structured training practice.
            </p>
          </LiquidGlassPanel>
          {sessions.length === 0 ? (
            <GlassCard className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
              Complete roleplays to populate your sales portfolio automatically.
            </GlassCard>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {sessions.slice(0, 12).map((s) => (
                <GlassCard key={s.id} lift elevated className="p-0 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => onOpenSession(s)}
                    className="w-full p-5 text-left space-y-1.5 cursor-pointer"
                  >
                    <p className="text-xs text-emerald-600 dark:text-emerald-300">
                      {getModeLabel(s.mode)} · {s.difficulty} · Simulated Practice
                    </p>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {s.title || s.prospect.fullName} — <span className="font-mono tabular-nums">{s.report.totalScore}/100</span>
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">{s.report.executiveSummary}</p>
                  </button>
                </GlassCard>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
