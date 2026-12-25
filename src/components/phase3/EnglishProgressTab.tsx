import React, { useMemo } from 'react';
import { BarChart3, Globe2, Mic, TrendingUp } from 'lucide-react';
import { Phase3EnglishProgress } from '../../types/phase3English';
import { GlassCard, GlassProgressRing } from '../ui';

interface EnglishProgressTabProps {
  progress: Phase3EnglishProgress;
}

export const EnglishProgressTab: React.FC<EnglishProgressTabProps> = ({ progress }) => {
  const stats = useMemo(() => {
    const records = progress.sessionRecords;
    const avgOf = (vals: number[]) =>
      vals.length > 0 ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : null;

    const avgGrammar = avgOf(records.map((r) => r.grammarScore));
    const avgVocab = avgOf(records.map((r) => r.vocabularyScore));
    const avgFluency = avgOf(records.map((r) => r.fluencyScore));
    const listeningScores = records
      .map((r) => r.listeningScore)
      .filter((n): n is number => typeof n === 'number');
    const avgListening = avgOf(listeningScores);

    const confRatings = records
      .map((r) => r.confidenceRating)
      .filter((n): n is number => typeof n === 'number');
    const avgConfidence =
      confRatings.length > 0
        ? (confRatings.reduce((a, b) => a + b, 0) / confRatings.length).toFixed(1)
        : null;

    const fluencyDelta =
      records.length >= 2
        ? Math.round(records[records.length - 1].fluencyScore - records[0].fluencyScore)
        : null;

    const ukSessions = records.filter((r) => r.track === 'british').length;
    const usSessions = records.filter((r) => r.track === 'american').length;

    const ukPct = Math.round((progress.completedBritishModules.length / 10) * 100);
    const usPct = Math.round((progress.completedAmericanModules.length / 10) * 100);

    return {
      totalSessions: records.length,
      pronunciationCount: progress.practicedComparisons.length,
      avgGrammar,
      avgVocab,
      avgFluency,
      avgListening,
      avgConfidence,
      fluencyDelta,
      ukSessions,
      usSessions,
      ukPct,
      usPct,
    };
  }, [progress]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <GlassCard className="p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-[#64748B]">
            <span>Speaking sessions</span>
            <Mic className="w-4 h-4 text-[#2563EB]" />
          </div>
          <p className="font-mono text-2xl font-bold tabular-nums text-[#0F172A]">
            {stats.totalSessions}
          </p>
          <p className="text-[11px] text-[#64748B]">Real completed reviews</p>
        </GlassCard>

        <GlassCard className="p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-[#64748B]">
            <span>Pronunciation drills</span>
            <Globe2 className="w-4 h-4 text-[#4F46E5]" />
          </div>
          <p className="font-mono text-2xl font-bold tabular-nums text-[#0F172A]">
            {stats.pronunciationCount}/10
          </p>
          <p className="text-[11px] text-[#64748B]">Recorded comparisons</p>
        </GlassCard>

        <GlassCard className="p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-[#64748B]">
            <span>Fluency trend</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="font-mono text-2xl font-bold tabular-nums text-[#0F172A]">
            {stats.fluencyDelta === null
              ? '—'
              : `${stats.fluencyDelta >= 0 ? '+' : ''}${stats.fluencyDelta}`}
          </p>
          <p className="text-[11px] text-[#64748B]">First vs latest session</p>
        </GlassCard>

        <GlassCard className="p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-[#64748B]">
            <span>Self-rated confidence</span>
            <BarChart3 className="w-4 h-4 text-[#2563EB]" />
          </div>
          <p className="font-mono text-2xl font-bold tabular-nums text-[#0F172A]">
            {stats.avgConfidence === null ? '—' : `${stats.avgConfidence}/5`}
          </p>
          <p className="text-[11px] text-[#64748B]">From your check-ins</p>
        </GlassCard>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <GlassCard className="p-6 space-y-4">
          <h3 className="font-display text-base font-bold text-[#0F172A]">
            Skill Averages (Measured Only)
          </h3>
          <div className="space-y-3.5">
            {[
              { label: 'Grammar accuracy', value: stats.avgGrammar },
              { label: 'Vocabulary progress', value: stats.avgVocab },
              { label: 'Listening performance', value: stats.avgListening },
              { label: 'Fluency', value: stats.avgFluency },
            ].map((row) => (
              <div key={row.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#334155]">{row.label}</span>
                  <span className="font-mono font-bold tabular-nums text-[#0F172A]">
                    {row.value === null ? '—' : `${row.value}%`}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-200/80 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#2563EB] to-[#4F46E5] transition-all"
                    style={{ width: `${row.value ?? 0}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
          <p className="text-xs text-[#64748B] leading-relaxed">
            Real communication fluency builds steadily through consistent speaking practice — scores
            appear only after you complete real reviews or listening drills.
          </p>
        </GlassCard>

        <GlassCard className="p-6 space-y-4">
          <h3 className="font-display text-base font-bold text-[#0F172A]">
            Track Progress (UK vs US)
          </h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF]/65 p-4 flex flex-col items-center text-center gap-2">
              <GlassProgressRing value={stats.ukPct} size={68} strokeWidth={6} />
              <div>
                <p className="text-xs font-bold text-[#1E3A8A]">British English</p>
                <p className="text-[11px] text-[#475569]">
                  {progress.completedBritishModules.length}/10 modules · {stats.ukSessions} sessions
                </p>
              </div>
            </div>
            <div className="rounded-xl border border-[#C7D2FE] bg-[#EEF2FF]/65 p-4 flex flex-col items-center text-center gap-2">
              <GlassProgressRing value={stats.usPct} size={68} strokeWidth={6} />
              <div>
                <p className="text-xs font-bold text-[#312E81]">American English</p>
                <p className="text-[11px] text-[#475569]">
                  {progress.completedAmericanModules.length}/10 modules · {stats.usSessions} sessions
                </p>
              </div>
            </div>
          </div>
        </GlassCard>
      </div>

      <GlassCard className="p-6 space-y-3">
        <h3 className="font-display text-base font-bold text-[#0F172A]">Recent Scored Sessions</h3>
        {progress.sessionRecords.length === 0 ? (
          <p className="text-xs text-[#64748B]">
            No completed reviews yet. Finish a Daily Training drill or Conversation Simulator review
            to see your measured history here.
          </p>
        ) : (
          <div className="divide-y divide-slate-200/70">
            {[...progress.sessionRecords]
              .reverse()
              .slice(0, 8)
              .map((rec) => (
                <div
                  key={rec.id}
                  className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <p className="font-semibold text-[#0F172A]">{rec.title}</p>
                    <p className="text-[#64748B]">
                      {rec.track === 'american' ? 'American' : 'British'} · Level {rec.level} ·{' '}
                      {new Date(rec.completedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-4 font-mono tabular-nums">
                    <span className="text-[#475569]">Fillers: {rec.fillerCount}</span>
                    {rec.wpm ? <span className="text-[#475569]">{rec.wpm} wpm</span> : null}
                    <span className="font-bold text-[#2563EB]">{rec.overallScore}/100</span>
                  </div>
                </div>
              ))}
          </div>
        )}
      </GlassCard>
    </div>
  );
};
