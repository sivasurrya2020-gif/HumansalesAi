import React, { useState } from 'react';
import { Loader2, MailCheck, Send } from 'lucide-react';
import { EvaluationReport, MarketCountry, SavedSession } from '../types';
import { FOLLOW_UP_SCENARIOS, FOLLOW_UP_TYPES, getCurrencyForMarket, INDUSTRIES, MARKETS, OFFER_PRICES } from '../data/constants';
import { sendFollowUpTurn } from '../utils/api';
import { ComparisonBars, GlassButton, GlassCard, GlassModuleHero, GlassProgressRing, LiquidGlassPanel } from './ui';

interface FollowUpMasteryViewProps {
  defaultIndustry: string;
  defaultMarket: MarketCountry;
  defaultOfferPrice: number;
  onSessionSaved: (session: SavedSession) => void;
}

export const FollowUpMasteryView: React.FC<FollowUpMasteryViewProps> = ({
  defaultIndustry,
  defaultMarket,
  defaultOfferPrice,
  onSessionSaved,
}) => {
  const [scenario, setScenario] = useState(FOLLOW_UP_SCENARIOS[0]);
  const [messageType, setMessageType] = useState(FOLLOW_UP_TYPES[0]);
  const [industry, setIndustry] = useState(defaultIndustry);
  const [market, setMarket] = useState<MarketCountry>(defaultMarket);
  const [offerPrice, setOfferPrice] = useState(defaultOfferPrice);
  const [draft, setDraft] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    prospectReply: string;
    replyStatus: string;
    evaluation: EvaluationReport;
    saved: SavedSession;
  } | null>(null);

  const handleSubmit = async () => {
    const text = draft.trim();
    if (!text || isLoading) return;
    setIsLoading(true);
    setError(null);
    setResult(null);
    try {
      const currency = getCurrencyForMarket(market);
      const res = await sendFollowUpTurn({
        scenario,
        messageType,
        industry,
        market,
        offerPrice,
        currency,
        userMessage: text,
      });
      const now = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
      const saved: SavedSession = {
        id: `hs-fu-${Date.now()}`,
        title: `Follow-up · ${messageType}`,
        createdAt: new Date().toISOString(),
        durationSeconds: 30,
        mode: 'follow_up',
        industry,
        market,
        currency,
        offerPrice,
        personality: scenario,
        difficulty: 'Intermediate',
        scenario: `${messageType}: ${scenario}`,
        objective: 'Write a natural, respectful, non-spammy follow-up message.',
        prospect: {
          fullName: 'Follow-up Prospect',
          handle: '@prospect',
          age: 35,
          location: market,
          occupation: 'Buyer',
          bio: scenario,
          followerCount: '—',
          onlineStatus: res.replyStatus,
          personalitySummary: scenario,
          communicationStyle: 'Busy, dislikes spam',
          storyCaption: '',
          storyTimeAgo: '',
          preCallNotes: '',
          openingLineForCloser: '',
          startingEmotion: 'Hesitant',
          startingTrust: 45,
          startingInterest: 45,
          personalGoals: [],
          personalProblems: [scenario],
          financialConcerns: '',
          buyingMotivations: [],
          hiddenBackstory: '',
          hiddenObjections: [],
          avatarUrl: '',
        },
        messages: [
          { id: `u-${Date.now()}`, sender: 'user', text, timestamp: now },
          { id: `p-${Date.now()}`, sender: 'prospect', text: res.replyStatus === 'left_on_read' ? '(Left on read — no reply)' : res.prospectReply, timestamp: now },
        ],
        finalState: {
          emotion: res.replyStatus === 'reengaged' ? 'Interested' : 'Hesitant',
          privateThought: '',
          trustScore: res.evaluation.totalScore,
          interestScore: res.evaluation.totalScore,
          stage: messageType,
          revealedFacts: [],
          turnCount: 1,
          outcome: res.replyStatus === 'reengaged' ? 'follow_up' : 'completed',
          leftOnReadActive: res.replyStatus === 'left_on_read',
          emotionHistory: [],
        },
        report: res.evaluation,
      };
      onSessionSaved(saved);
      setResult({ ...res, saved });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not evaluate follow-up.');
    } finally {
      setIsLoading(false);
    }
  };

  const selectClass =
    'w-full px-3 py-2 rounded-xl hs-neu-inset text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-violet-500/70 bg-transparent';

  return (
    <div className="max-w-5xl mx-auto px-5 sm:px-8 py-8 space-y-6 animate-fade-up">
      <GlassModuleHero
        accent="violet"
        kicker="Zero Spam · Respectful Timing"
        title="Follow-up Mastery"
        description="Practise natural follow-ups for silent leads, missed calls, and postponed decisions. Graded on timing restraint, relevance, clarity, professionalism, and non-pushy tone."
      />

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-4">
          <GlassCard className="p-5 space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs text-slate-500 dark:text-slate-400">Follow-up scenario</label>
              <select value={scenario} onChange={(e) => setScenario(e.target.value)} className={selectClass}>
                {FOLLOW_UP_SCENARIOS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs text-slate-500 dark:text-slate-400">Message type</label>
              <select value={messageType} onChange={(e) => setMessageType(e.target.value)} className={selectClass}>
                {FOLLOW_UP_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] text-slate-500 dark:text-slate-400">Industry</label>
                <select value={industry} onChange={(e) => setIndustry(e.target.value)} className={selectClass}>
                  {INDUSTRIES.map((i) => <option key={i} value={i}>{i}</option>)}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-slate-500 dark:text-slate-400">Country</label>
                <select value={market} onChange={(e) => setMarket(e.target.value as MarketCountry)} className={selectClass}>
                  {MARKETS.map((m) => <option key={m.code} value={m.code}>{m.label}</option>)}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-slate-500 dark:text-slate-400">Offer</label>
                <select value={offerPrice} onChange={(e) => setOfferPrice(Number(e.target.value))} className={selectClass}>
                  {OFFER_PRICES.map((p) => <option key={p} value={p}>{p.toLocaleString('en-GB')}</option>)}
                </select>
              </div>
            </div>
          </GlassCard>

          <GlassCard elevated className="p-5 space-y-3">
            <label className="text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
              <MailCheck className="w-3.5 h-3.5 text-violet-500" />
              Write your follow-up message
            </label>
            <textarea
              rows={5}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Write naturally — keep it short, relevant, and pressure-free..."
              className="w-full p-3.5 rounded-xl hs-neu-inset text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-violet-500/70 resize-none"
            />
            {error && <p className="text-xs text-rose-500 dark:text-rose-400">{error}</p>}
            <GlassButton
              variant="primary"
              disabled={!draft.trim() || isLoading}
              onClick={handleSubmit}
              className="w-full"
            >
              {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              {isLoading ? 'Evaluating...' : 'Send & score follow-up'}
            </GlassButton>
          </GlassCard>
        </div>

        <div className="space-y-4">
          {!result ? (
            <GlassCard className="h-full min-h-[280px] p-6 border-dashed flex flex-col items-center justify-center text-center space-y-2">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                Prospect reaction &amp; scorecard appear here
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs">
                Write your follow-up on the left to test whether a real buyer would reply, ignore it, or politely pass.
              </p>
            </GlassCard>
          ) : (
            <LiquidGlassPanel accent="violet" className="p-6 space-y-5">
              <div className="flex items-center justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <p className="text-xs text-slate-500 dark:text-slate-400 capitalize">
                    Outcome: {result.replyStatus.replace(/_/g, ' ')}
                  </p>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    {result.evaluation.outcomeVerdict}
                  </h2>
                </div>
                <GlassProgressRing
                  value={result.evaluation.totalScore}
                  size={84}
                  strokeWidth={7}
                  color="violet"
                  label={`${result.evaluation.totalScore}`}
                  sublabel="/100"
                />
              </div>

              <div className="p-3.5 rounded-xl hs-neu-inset space-y-1">
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Simulated prospect reply
                </p>
                <p className="text-sm text-slate-800 dark:text-slate-100 leading-relaxed">
                  {result.replyStatus === 'left_on_read' ? 'Seen — no reply.' : `“${result.prospectReply}”`}
                </p>
              </div>

              <ComparisonBars
                items={result.evaluation.categories.map((cat) => ({
                  label: cat.name,
                  value: cat.score,
                  max: 10,
                  color: '#8b5cf6',
                  display: `${cat.score}/10`,
                }))}
              />

              {result.evaluation.betterResponses[0] && (
                <div className="p-3.5 rounded-xl bg-violet-500/10 border border-violet-500/25 space-y-1 text-xs">
                  <p className="font-semibold text-violet-700 dark:text-violet-300">Stronger rewrite</p>
                  <p className="text-slate-900 dark:text-slate-100 leading-relaxed">
                    “{result.evaluation.betterResponses[0].betterMessage}”
                  </p>
                  <p className="text-slate-600 dark:text-slate-400">
                    {result.evaluation.betterResponses[0].whyItWorks}
                  </p>
                </div>
              )}
            </LiquidGlassPanel>
          )}
        </div>
      </section>
    </div>
  );
};
