import React, { useState } from 'react';
import { Loader2, Mic, Send } from 'lucide-react';
import { AccentCode, EvaluationReport, SavedSession, SessionConfig } from '../types';
import { ENGLISH_PRACTICE_AREAS } from '../data/constants';
import { evaluateEnglishPractice } from '../utils/api';
import { GlassButton, GlassCard, GlassModuleHero, GlassProgressRing, GlassTabs, LiquidGlassPanel } from './ui/glass';

interface EnglishFluencyViewProps {
  defaultAccent: AccentCode;
  onStartLiveVoice: (config: SessionConfig) => void;
  onSessionSaved: (session: SavedSession) => void;
}

export const EnglishFluencyView: React.FC<EnglishFluencyViewProps> = ({
  defaultAccent,
  onStartLiveVoice,
  onSessionSaved,
}) => {
  const [accent, setAccent] = useState<'british' | 'american'>(defaultAccent === 'american' ? 'american' : 'british');
  const [areaId, setAreaId] = useState(ENGLISH_PRACTICE_AREAS[0].id);
  const [draft, setDraft] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    report: EvaluationReport;
    corrections: { original: string; corrected: string; explanation: string }[];
    naturalAlternatives: string[];
  } | null>(null);

  const area = ENGLISH_PRACTICE_AREAS.find((a) => a.id === areaId) || ENGLISH_PRACTICE_AREAS[0];

  const handleVoiceTutor = () => {
    onStartLiveVoice({
      mode: 'english',
      industry: 'English Sales Communication',
      market: accent === 'american' ? 'US' : 'UK',
      currency: accent === 'american' ? 'USD' : 'GBP',
      offerPrice: 0,
      personality: 'Friendly prospect',
      difficulty: 'Beginner',
      scenario: `${area.label}: ${area.prompt}`,
      objective: 'Speak naturally. Corrections are given after the session ends — zero mid-sentence interruptions.',
      gender: 'any',
      ageRange: 'any',
      accent,
      voicePersonality: 'Friendly',
      objectionType: 'Natural mix',
      drillFocus: 'english_tutor',
    });
  };

  const handleEvaluate = async () => {
    const text = draft.trim();
    if (!text || isLoading) return;
    setIsLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await evaluateEnglishPractice({
        accent,
        areaLabel: area.label,
        prompt: area.prompt,
        transcript: text,
      });
      setResult(res);
      const saved: SavedSession = {
        id: `hs-eng-${Date.now()}`,
        title: `English · ${area.label} (${accent === 'american' ? 'US' : 'UK'})`,
        createdAt: new Date().toISOString(),
        durationSeconds: 30,
        mode: 'english',
        industry: 'English Fluency',
        market: accent === 'american' ? 'US' : 'UK',
        currency: accent === 'american' ? 'USD' : 'GBP',
        offerPrice: 0,
        personality: 'English Tutor',
        difficulty: 'Beginner',
        scenario: area.prompt,
        objective: `Practise ${area.label} in ${accent === 'american' ? 'American' : 'British'} English.`,
        accent,
        prospect: {
          fullName: `${accent === 'american' ? 'American' : 'British'} English Coach`,
          handle: '@english-lab',
          age: 0,
          location: accent === 'american' ? 'US' : 'UK',
          occupation: 'Sales Fluency Tutor',
          bio: area.label,
          followerCount: '—',
          onlineStatus: 'Practice',
          personalitySummary: '',
          communicationStyle: '',
          storyCaption: '',
          storyTimeAgo: '',
          preCallNotes: '',
          openingLineForCloser: '',
          startingEmotion: 'Trusting',
          startingTrust: 70,
          startingInterest: 70,
          personalGoals: [],
          personalProblems: [],
          financialConcerns: '',
          buyingMotivations: [],
          hiddenBackstory: '',
          hiddenObjections: [],
          avatarUrl: '',
        },
        messages: [
          {
            id: `u-${Date.now()}`,
            sender: 'user',
            text,
            timestamp: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
          },
        ],
        finalState: {
          emotion: 'Trusting',
          privateThought: '',
          trustScore: res.report.totalScore,
          interestScore: res.report.totalScore,
          stage: area.label,
          revealedFacts: [],
          turnCount: 1,
          outcome: 'completed',
          leftOnReadActive: false,
          emotionHistory: [],
        },
        report: res.report,
      };
      onSessionSaved(saved);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not evaluate your response.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 space-y-6 animate-fade-up">
      <GlassModuleHero
        accent="violet"
        kicker="Beginner-Friendly Explanations · Post-Exercise Corrections"
        title="English Fluency Trainer"
        description="Speak live with a patient British or American English partner without constant interruptions, or write your response for simple grammar fixes and natural sales expressions."
        rightSlot={
          <GlassTabs<'british' | 'american'>
            active={accent}
            onChange={setAccent}
            items={[
              { id: 'british', label: 'British English' },
              { id: 'american', label: 'American English' },
            ]}
          />
        }
      />

      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">10 practice areas</p>
          {ENGLISH_PRACTICE_AREAS.map((item) => {
            const active = areaId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setAreaId(item.id);
                  setResult(null);
                }}
                className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs font-medium transition-all cursor-pointer ${
                  active
                    ? 'bg-violet-600/12 dark:bg-violet-500/20 border-violet-500/45 text-slate-900 dark:text-white shadow-sm'
                    : 'hs-glass border-transparent text-slate-700 dark:text-slate-300 hover:border-slate-300/60 dark:hover:border-white/[0.12]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-2 space-y-5">
          <GlassCard elevated className="p-6 space-y-4">
            <div className="space-y-1">
              <p className="text-xs font-medium text-violet-600 dark:text-violet-400">
                {area.label} · {accent === 'american' ? 'American' : 'British'} English
              </p>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">{area.prompt}</h2>
            </div>

            <GlassButton variant="primary" size="md" onClick={handleVoiceTutor}>
              <Mic className="w-4 h-4" />
              Start live voice practice (no interruptions)
            </GlassButton>

            <div className="pt-4 border-t border-slate-200/70 dark:border-white/[0.08] space-y-2.5">
              <label className="text-xs text-slate-600 dark:text-slate-400 block">
                Or type your practice answer for instant beginner-friendly feedback
              </label>
              <textarea
                rows={4}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Type what you would say to the prospect in natural English..."
                className="w-full p-3.5 rounded-xl hs-neu-inset bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-violet-500/45"
              />
              {error && <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}
              <GlassButton variant="glass" size="sm" disabled={!draft.trim() || isLoading} onClick={handleEvaluate}>
                {isLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                Check my English
              </GlassButton>
            </div>
          </GlassCard>

          {result && (
            <LiquidGlassPanel accent="emerald" className="p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="max-w-lg">
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">Fluency &amp; Grammar Review</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{result.report.executiveSummary}</p>
                </div>
                <GlassProgressRing
                  value={result.report.totalScore}
                  size={84}
                  color="emerald"
                  label={`${result.report.totalScore}`}
                  sublabel="/100"
                />
              </div>

              {result.corrections.length > 0 && (
                <div className="space-y-2.5">
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">Simple corrections</p>
                  {result.corrections.map((c, idx) => (
                    <div key={idx} className="p-3.5 rounded-xl hs-neu-inset space-y-1 text-xs">
                      <p className="text-rose-600 dark:text-rose-300 line-through">{c.original}</p>
                      <p className="text-emerald-700 dark:text-emerald-300 font-medium">{c.corrected}</p>
                      <p className="text-slate-600 dark:text-slate-400">{c.explanation}</p>
                    </div>
                  ))}
                </div>
              )}

              {result.naturalAlternatives.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    More natural {accent === 'american' ? 'American' : 'British'} alternatives
                  </p>
                  <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-200">
                    {result.naturalAlternatives.map((alt, i) => (
                      <li key={i} className="p-2.5 rounded-xl bg-violet-500/10 border border-violet-500/20">
                        “{alt}”
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </LiquidGlassPanel>
          )}
        </div>
      </section>
    </div>
  );
};
