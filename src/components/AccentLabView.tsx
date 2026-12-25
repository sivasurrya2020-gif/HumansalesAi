import React, { useState } from 'react';
import { Loader2, Mic, Volume2 } from 'lucide-react';
import { SavedSession } from '../types';
import { ACCENT_LAB_TRACKS } from '../data/enterpriseConstants';
import { evaluateAccentPractice } from '../utils/api';
import { pickAvatarForPersonality } from '../data/constants';
import { GlassButton, GlassCard, GlassModuleHero, GlassProgressRing, LiquidGlassPanel } from './ui/glass';

interface AccentLabViewProps {
  onSessionSaved: (session: SavedSession) => Promise<void>;
}

export const AccentLabView: React.FC<AccentLabViewProps> = ({ onSessionSaved }) => {
  const [trackId, setTrackId] = useState(ACCENT_LAB_TRACKS[0].id);
  const [phraseIdx, setPhraseIdx] = useState(0);
  const [userText, setUserText] = useState('');
  const [listening, setListening] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<{
    clarityScore: number;
    naturalRewrite: string;
    simpleFeedback: string;
    vocabularyTip: string;
    fillerWarning: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const track = ACCENT_LAB_TRACKS.find((t) => t.id === trackId) || ACCENT_LAB_TRACKS[0];
  const promptPhrase = track.samplePhrases[phraseIdx % track.samplePhrases.length];

  const speakPhrase = () => {
    try {
      window.speechSynthesis?.cancel();
      const u = new SpeechSynthesisUtterance(promptPhrase);
      u.lang = track.code;
      u.rate = 0.96;
      window.speechSynthesis?.speak(u);
    } catch {
      // ignore speech synthesis errors
    }
  };

  const startDictation = () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      setError('Voice dictation is not supported in this browser — type your sentence below instead.');
      return;
    }
    setError(null);
    const rec = new SR();
    rec.lang = track.code;
    rec.interimResults = false;
    rec.onstart = () => setListening(true);
    rec.onend = () => setListening(false);
    rec.onerror = () => {
      setListening(false);
      setError('Microphone permission was denied or unavailable.');
    };
    rec.onresult = (ev: any) => {
      const spoken = ev.results?.[0]?.[0]?.transcript || '';
      if (spoken) setUserText((prev) => (prev ? `${prev} ${spoken}` : spoken));
    };
    rec.start();
  };

  const handleCheck = async () => {
    if (!userText.trim()) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await evaluateAccentPractice({
        accentLabel: track.label,
        promptPhrase,
        userText: userText.trim(),
      });
      setResult(res);
      const avatar = pickAvatarForPersonality('Friendly prospect');
      await onSessionSaved({
        id: `hs-acc-${Date.now()}`,
        createdAt: new Date().toISOString(),
        durationSeconds: 60,
        mode: 'accent_lab',
        industry: 'English Communication',
        offerPrice: 0,
        personality: track.label,
        difficulty: 'Beginner',
        scenario: promptPhrase,
        objective: 'Clear, natural sales communication',
        prospect: {
          id: 'accent-coach',
          fullName: `${track.label} Coach`,
          handle: '@accent-lab',
          age: 34,
          location: track.label,
          occupation: 'Communication Coach',
          bio: 'Supports clear international English without judging accent.',
          followerCount: '—',
          onlineStatus: 'Completed',
          personalitySummary: 'Supportive',
          communicationStyle: 'Simple English',
          storyCaption: '',
          storyTimeAgo: '',
          preCallNotes: '',
          openingLineForCloser: '',
          startingEmotion: 'Trusting',
          startingTrust: 80,
          startingInterest: 80,
          personalGoals: [],
          personalProblems: [],
          financialConcerns: '',
          buyingMotivations: [],
          hiddenBackstory: '',
          hiddenObjections: [],
          avatarUrl: avatar.url,
        },
        messages: [
          { id: `ap-${Date.now()}`, sender: 'prospect', text: promptPhrase, timestamp: 'Now' },
          { id: `au-${Date.now() + 1}`, sender: 'user', text: userText.trim(), timestamp: 'Now' },
        ],
        finalState: {
          emotion: 'Trusting',
          privateThought: '',
          trustScore: 80,
          interestScore: 80,
          stage: 'Accent Practice',
          revealedFacts: [],
          turnCount: 2,
          outcome: 'completed',
          leftOnReadActive: false,
          emotionHistory: [],
        },
        report: {
          totalScore: res.clarityScore,
          outcomeVerdict: 'Completed',
          executiveSummary: res.simpleFeedback,
          categories: [{ name: 'Communication Clarity', score: res.clarityScore, comment: res.simpleFeedback }],
          didWell: [res.vocabularyTip],
          biggestMistakes: [res.fillerWarning],
          missedOpportunities: [],
          betterResponses: [{ yourMessage: userText.trim(), betterMessage: res.naturalRewrite, whyItWorks: res.simpleFeedback }],
          exactImprovements: [],
          recommendedNextSession: {
            mode: 'accent_lab',
            industry: 'English Communication',
            difficulty: 'Beginner',
            objective: 'Practise natural rhythm',
            reason: 'Build clarity and confidence',
          },
        },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Evaluation failed.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-5 sm:px-8 py-8 space-y-6 animate-fade-up">
      <GlassModuleHero
        accent="violet"
        kicker="Elite Sales Training · Simple English feedback (never judges sales ability by accent alone)"
        title="Accent & Communication Lab"
        description="Practise natural rhythm, clear pacing, and everyday phrasing across international English accents."
      />

      <div className="flex flex-wrap gap-2">
        {ACCENT_LAB_TRACKS.map((t) => {
          const active = trackId === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTrackId(t.id);
                setPhraseIdx(0);
                setResult(null);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-medium cursor-pointer border transition-all ${
                active
                  ? 'bg-violet-600/15 dark:bg-violet-500/25 border-violet-500/50 text-slate-900 dark:text-white shadow-sm'
                  : 'hs-neu-control border-transparent text-slate-600 dark:text-slate-300'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      <GlassCard elevated className="p-5 sm:p-6 space-y-4">
        <div className="space-y-1.5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Listening &amp; pronunciation phrase ({track.label})</p>
          <p className="text-lg font-semibold text-slate-900 dark:text-white leading-relaxed">“{promptPhrase}”</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <GlassButton variant="glass" size="sm" onClick={speakPhrase}>
            <Volume2 className="w-3.5 h-3.5" /> Listen
          </GlassButton>
          <GlassButton variant={listening ? 'danger' : 'glass'} size="sm" onClick={startDictation}>
            <Mic className="w-3.5 h-3.5" /> {listening ? 'Listening...' : 'Speak (Mic)'}
          </GlassButton>
          <GlassButton variant="ghost" size="sm" onClick={() => setPhraseIdx((i) => i + 1)}>
            Next Phrase
          </GlassButton>
        </div>
        <textarea
          rows={3}
          value={userText}
          onChange={(e) => setUserText(e.target.value)}
          placeholder="Say it out loud with the mic, or write your own natural sales version here..."
          className="w-full p-3.5 rounded-xl hs-neu-inset bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 resize-none focus:outline-none focus:ring-1 focus:ring-violet-500/45"
        />
        {error && <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}
        <GlassButton variant="primary" size="md" disabled={isLoading || !userText.trim()} onClick={handleCheck}>
          {isLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          Check Clarity &amp; Phrasing
        </GlassButton>
      </GlassCard>

      {result && (
        <LiquidGlassPanel accent="emerald" className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center gap-5">
          <GlassProgressRing
            value={result.clarityScore}
            size={92}
            color="emerald"
            label={`${result.clarityScore}`}
            sublabel="/100"
          />
          <div className="space-y-2 text-xs flex-1">
            <p className="text-slate-700 dark:text-slate-200">
              <strong className="text-slate-900 dark:text-white">Simple Feedback:</strong> {result.simpleFeedback}
            </p>
            <p className="text-emerald-700 dark:text-emerald-300 font-medium">
              <strong>Natural Version:</strong> “{result.naturalRewrite}”
            </p>
            <p className="text-slate-600 dark:text-slate-400">
              <strong>Vocabulary Tip:</strong> {result.vocabularyTip}
            </p>
            <p className="text-slate-600 dark:text-slate-400">
              <strong>Filler Note:</strong> {result.fillerWarning}
            </p>
          </div>
        </LiquidGlassPanel>
      )}
    </div>
  );
};
