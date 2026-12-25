import React, { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { JobApplicationRecord, NavRoute, ProgressStats, SavedSession } from '../types';
import { CAREER_ROLES, CAREER_TRACKS } from '../data/enterpriseConstants';
import { computeSkillDna } from '../utils/conversationIntel';
import { GlassButton, GlassCard, GlassModuleHero, GlassProgressRing } from './ui';

interface CareerLaunchViewProps {
  sessions: SavedSession[];
  stats: ProgressStats;
  applications: JobApplicationRecord[];
  onSaveApplication: (rec: JobApplicationRecord) => Promise<void>;
  onDeleteApplication: (id: string) => Promise<void>;
  onNavigate: (route: NavRoute) => void;
}

const COUNTRIES = Object.keys(CAREER_TRACKS) as (keyof typeof CAREER_TRACKS)[];

export const CareerLaunchView: React.FC<CareerLaunchViewProps> = ({
  sessions,
  stats,
  applications,
  onSaveApplication,
  onDeleteApplication,
  onNavigate,
}) => {
  const [country, setCountry] = useState<keyof typeof CAREER_TRACKS>('United Kingdom');
  const [targetRole, setTargetRole] = useState(CAREER_ROLES[0]);
  const [company, setCompany] = useState('');
  const [roleTitle, setRoleTitle] = useState(CAREER_ROLES[0]);
  const [compNote, setCompNote] = useState('');

  const dna = useMemo(() => computeSkillDna(sessions), [sessions]);
  const track = CAREER_TRACKS[country];

  const handleAddApp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company.trim()) return;
    await onSaveApplication({
      id: `job-${Date.now()}`,
      company: company.trim(),
      role: roleTitle,
      country,
      status: 'Applied',
      compensationNote: compNote.trim() || 'Not specified',
      notes: '',
      updatedAt: new Date().toISOString(),
    });
    setCompany('');
    setCompNote('');
  };

  const selectClass =
    'w-full px-3 py-2.5 rounded-xl hs-neu-inset text-slate-900 dark:text-white bg-transparent text-xs';

  return (
    <div className="max-w-5xl mx-auto px-5 sm:px-8 py-8 space-y-6 animate-fade-up">
      <GlassModuleHero
        accent="emerald"
        kicker="Elite Sales Training · Career Preparation Only (No Guaranteed Job Placements)"
        title="Career Launch Command Centre"
        description="Build your country-specific market strategy, close verified skill gaps, and track applications alongside interview and audition prep."
        rightSlot={
          <GlassProgressRing
            value={stats.careerReadinessScore}
            size={92}
            strokeWidth={7}
            color="emerald"
            label={`${stats.careerReadinessScore}`}
            sublabel="readiness"
          />
        }
      />

      <div className="grid sm:grid-cols-2 gap-4 text-xs">
        <label className="space-y-1.5">
          <span className="text-slate-500 dark:text-slate-400">Target Country Track</span>
          <select value={country} onChange={(e) => setCountry(e.target.value as keyof typeof CAREER_TRACKS)} className={selectClass}>
            {COUNTRIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <label className="space-y-1.5">
          <span className="text-slate-500 dark:text-slate-400">Target Role Path</span>
          <select value={targetRole} onChange={(e) => { setTargetRole(e.target.value); setRoleTitle(e.target.value); }} className={selectClass}>
            {CAREER_ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </label>
      </div>

      <GlassCard elevated className="p-5 space-y-2 text-xs leading-relaxed">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
          {country} Market Prep — {targetRole}
        </h2>
        <p className="text-slate-600 dark:text-slate-300"><strong className="text-slate-900 dark:text-white">Communication style:</strong> {track.communicationStyle}</p>
        <p className="text-slate-600 dark:text-slate-300"><strong className="text-slate-900 dark:text-white">Interview focus:</strong> {track.interviewFocus}</p>
        <p className="text-slate-600 dark:text-slate-300"><strong className="text-slate-900 dark:text-white">Typical entry roles:</strong> {track.typicalEntryRoles.join(' · ')}</p>
        <p className="text-slate-500 dark:text-slate-400">Mock scenario: {track.prepScenario}</p>
      </GlassCard>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
        {[
          { label: 'Resume & Portfolio', route: 'resume_portfolio' as NavRoute },
          { label: 'Mock Interview', route: 'interview' as NavRoute },
          { label: 'Sales Audition', route: 'audition' as NavRoute },
          { label: 'Salary Negotiation', route: 'salary_negotiation' as NavRoute },
          { label: 'Commission Calc', route: 'commission_calc' as NavRoute },
          { label: 'Certifications', route: 'certifications' as NavRoute },
        ].map((btn) => (
          <button
            key={btn.route}
            type="button"
            onClick={() => onNavigate(btn.route)}
            className="px-3 py-3 rounded-xl hs-glass hs-surface-lift hover:border-emerald-500/40 text-slate-900 dark:text-white font-medium cursor-pointer text-center"
          >
            {btn.label}
          </button>
        ))}
      </div>

      <GlassCard className="p-5 space-y-2.5 text-xs">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
          Skill Gap Analysis (Based on Saved Sessions)
        </h2>
        {dna.weaknesses.length === 0 ? (
          <p className="text-slate-500 dark:text-slate-400">Complete roleplays to identify your real skill gaps.</p>
        ) : (
          <div className="space-y-1.5">
            {dna.weaknesses.map((w) => (
              <div key={w.key} className="flex items-center justify-between gap-2">
                <span className="text-slate-700 dark:text-slate-300 font-mono tabular-nums">
                  {w.label} · {w.score}/100
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate(w.recommendedRoute)}
                  className="text-emerald-600 dark:text-emerald-400 font-medium hover:underline cursor-pointer"
                >
                  Train now →
                </button>
              </div>
            ))}
          </div>
        )}
      </GlassCard>

      <GlassCard elevated className="p-5 space-y-4">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Job Application Tracker</h2>
        <form onSubmit={handleAddApp} className="grid sm:grid-cols-4 gap-2.5 text-xs">
          <input value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Company name" className="px-3 py-2 rounded-xl hs-neu-inset text-slate-900 dark:text-white placeholder:text-slate-400" />
          <input value={roleTitle} onChange={(e) => setRoleTitle(e.target.value)} placeholder="Role title" className="px-3 py-2 rounded-xl hs-neu-inset text-slate-900 dark:text-white placeholder:text-slate-400" />
          <input value={compNote} onChange={(e) => setCompNote(e.target.value)} placeholder="Salary/commission note" className="px-3 py-2 rounded-xl hs-neu-inset text-slate-900 dark:text-white placeholder:text-slate-400" />
          <GlassButton type="submit" variant="emerald" size="sm">
            <Plus className="w-3.5 h-3.5" /> Add Application
          </GlassButton>
        </form>
        {applications.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">No applications logged yet.</p>
        ) : (
          <div className="divide-y divide-slate-200/70 dark:divide-white/[0.06]">
            {applications.map((app) => (
              <div key={app.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <p className="font-medium text-slate-900 dark:text-white">{app.company} — {app.role}</p>
                  <p className="text-slate-500 dark:text-slate-400">{app.country} · {app.compensationNote}</p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={app.status}
                    onChange={(e) => onSaveApplication({ ...app, status: e.target.value as JobApplicationRecord['status'] })}
                    className="px-2.5 py-1 rounded-lg hs-neu-inset text-slate-900 dark:text-white bg-transparent"
                  >
                    {['Saved', 'Applied', 'Interview', 'Offer', 'Rejected'].map((st) => <option key={st} value={st}>{st}</option>)}
                  </select>
                  <button
                    type="button"
                    onClick={() => onDeleteApplication(app.id)}
                    className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                    aria-label="Delete application"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </GlassCard>
    </div>
  );
};
