import {
  ConversationIntelMetrics,
  SavedSession,
  SkillDnaDimension,
} from '../types';
import { SKILL_DNA_MAP } from '../data/enterpriseConstants';

const FILLER_WORDS = [
  'um',
  'uh',
  'like',
  'basically',
  'actually',
  'literally',
  'honestly',
  'sort of',
  'kind of',
  'you know',
];

const OPEN_STARTERS = [
  'what',
  'how',
  'why',
  'tell me',
  'walk me',
  'could you describe',
  'can you share',
  'where do you',
  'when you say',
  'which part',
];

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

/**
 * Computes strictly verifiable metrics from an actual saved conversation transcript.
 * Never fabricates audio measurements (pace/pauses) unless real audio metadata exists.
 */
export function computeTranscriptMetrics(session: SavedSession): ConversationIntelMetrics {
  const realMessages = session.messages.filter((m) => !m.isSystemNote && m.text.trim().length > 0);
  const userMessages = realMessages.filter((m) => m.sender === 'user');
  const prospectMessages = realMessages.filter((m) => m.sender === 'prospect');

  const userWordCount = userMessages.reduce((sum, m) => sum + countWords(m.text), 0);
  const prospectWordCount = prospectMessages.reduce((sum, m) => sum + countWords(m.text), 0);
  const totalWords = userWordCount + prospectWordCount;
  const talkToListenUserPct = totalWords > 0 ? Math.round((userWordCount / totalWords) * 100) : 0;

  let questionsAsked = 0;
  let openEndedQuestions = 0;
  let closedEndedQuestions = 0;

  for (const m of userMessages) {
    const sentences = m.text.split(/(?<=[.?!])\s+/);
    for (const s of sentences) {
      if (s.includes('?')) {
        questionsAsked += 1;
        const lower = s.trim().toLowerCase();
        const isOpen = OPEN_STARTERS.some((starter) => lower.includes(starter));
        if (isOpen) openEndedQuestions += 1;
        else closedEndedQuestions += 1;
      }
    }
  }

  const combinedUserText = userMessages.map((m) => m.text.toLowerCase()).join(' ');
  const fillerWordsFound: { word: string; count: number }[] = [];
  let fillerWordCount = 0;
  for (const fw of FILLER_WORDS) {
    const regex = new RegExp(`\\b${fw.replace(/\s+/g, '\\s+')}\\b`, 'gi');
    const matches = combinedUserText.match(regex);
    if (matches && matches.length > 0) {
      fillerWordsFound.push({ word: fw, count: matches.length });
      fillerWordCount += matches.length;
    }
  }
  fillerWordsFound.sort((a, b) => b.count - a.count);

  const avgUserWordsPerTurn =
    userMessages.length > 0 ? Math.round((userWordCount / userMessages.length) * 10) / 10 : 0;

  const extra = session.extraMeta || {};
  const audioWpm = typeof extra.avgWordsPerMinute === 'number' ? extra.avgWordsPerMinute : undefined;
  const longestPause = typeof extra.longestPauseSeconds === 'number' ? extra.longestPauseSeconds : undefined;
  const audioDataAvailable = Boolean(
    session.mode === 'tonality' ||
      (session.mode === 'live_call' && (audioWpm !== undefined || longestPause !== undefined))
  );

  return {
    userWordCount,
    prospectWordCount,
    talkToListenUserPct,
    questionsAsked,
    openEndedQuestions,
    closedEndedQuestions,
    fillerWordCount,
    fillerWordsFound,
    avgUserWordsPerTurn,
    userTurnCount: userMessages.length,
    prospectTurnCount: prospectMessages.length,
    avgWordsPerMinute: audioWpm,
    longestPauseSeconds: longestPause,
    audioDataAvailable,
  };
}

/**
 * Computes Sales IQ & 12-dimension Skill DNA strictly from actual saved evaluation categories.
 * Returns null score when zero supporting evidence exists for a dimension.
 */
export function computeSkillDna(sessions: SavedSession[]): {
  salesIq: number | null;
  dimensions: SkillDnaDimension[];
  evidenceSessions: number;
  strengths: SkillDnaDimension[];
  weaknesses: SkillDnaDimension[];
  timeline: { date: string; label: string; score: number; mode: string }[];
  nextMilestone: string;
} {
  const buckets = new Map<string, number[]>();
  for (const dim of SKILL_DNA_MAP) {
    buckets.set(dim.key, []);
  }

  for (const s of sessions) {
    for (const cat of s.report.categories || []) {
      const lower = cat.name.toLowerCase();
      // normalize 0-10 or 0-20 scales gracefully to 0-100 if needed
      const normalized = cat.score <= 10 ? cat.score * 10 : cat.score <= 25 ? cat.score * 4 : cat.score;
      const clamped = Math.max(0, Math.min(100, Math.round(normalized)));
      for (const dim of SKILL_DNA_MAP) {
        if (dim.keywords.some((k) => lower.includes(k))) {
          buckets.get(dim.key)!.push(clamped);
        }
      }
    }
    // Also map mode-specific evidence cleanly when category name is broad
    if (s.mode === 'tonality' && s.report.totalScore) {
      buckets.get('tonality')!.push(s.report.totalScore);
    }
    if ((s.mode === 'english' || s.mode === 'accent_lab') && s.report.totalScore) {
      buckets.get('communication')!.push(s.report.totalScore);
    }
    if (s.mode === 'follow_up' && s.report.totalScore) {
      buckets.get('follow_up')!.push(s.report.totalScore);
    }
    if (s.mode === 'negotiation' && s.report.totalScore) {
      buckets.get('negotiation')!.push(s.report.totalScore);
    }
    if ((s.mode === 'discovery_lab' || s.mode === 'buyer_psychology') && s.report.totalScore) {
      buckets.get('discovery')!.push(s.report.totalScore);
      buckets.get('eq')!.push(s.report.totalScore);
    }
    if ((s.mode === 'deal_room' || s.mode === 'ethics_lab') && s.report.totalScore) {
      buckets.get('adaptability')!.push(s.report.totalScore);
    }
  }

  const dimensions: SkillDnaDimension[] = SKILL_DNA_MAP.map((dim) => {
    const scores = buckets.get(dim.key) || [];
    const avg = scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;
    return {
      key: dim.key,
      label: dim.label,
      score: avg,
      evidenceCount: scores.length,
      recommendedRoute: dim.recommendedRoute,
    };
  });

  const measured = dimensions.filter((d): d is SkillDnaDimension & { score: number } => d.score !== null);
  const salesIq =
    measured.length > 0
      ? Math.round(measured.reduce((sum, d) => sum + d.score, 0) / measured.length)
      : null;

  const strengths = [...measured].sort((a, b) => b.score - a.score).slice(0, 3);
  const weaknesses = [...measured].sort((a, b) => a.score - b.score).slice(0, 3);

  const timeline = [...sessions]
    .slice(0, 16)
    .reverse()
    .map((s, idx) => ({
      label: `#${idx + 1}`,
      date: new Date(s.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
      score: s.report.totalScore || 0,
      mode: s.mode,
    }));

  let nextMilestone = 'Complete your first evaluated roleplay to unlock your Skill DNA baseline.';
  if (measured.length > 0 && measured.length < 6) {
    nextMilestone = `Measure ${6 - measured.length} more skill dimensions by practising Discovery, Negotiation, or Voice calls.`;
  } else if (salesIq !== null && salesIq < 65) {
    nextMilestone = 'Reach a 65+ average Sales IQ across measured skills by targeting your lowest dimension.';
  } else if (salesIq !== null && salesIq < 78) {
    nextMilestone = 'Reach a 78+ Sales IQ and pass a certification exam in the Assessment Centre.';
  } else if (salesIq !== null) {
    nextMilestone = 'Maintain 78+ performance on Elite difficulty, Enterprise Deal Rooms, and No Mercy Mode.';
  }

  return {
    salesIq,
    dimensions,
    evidenceSessions: sessions.length,
    strengths,
    weaknesses,
    timeline,
    nextMilestone,
  };
}
