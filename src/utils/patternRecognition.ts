import { PatternFinding } from '../types/psychologyAcademy';

export interface AnalyzableTurn {
  turn: number;
  speaker: 'Rep' | 'Buyer';
  text: string;
}

const OBJECTION_TERMS = [
  { key: 'price', re: /\b(expensive|too much|cost|price|budget|afford|cheaper|fee|investment)\b/i },
  { key: 'timing', re: /\b(later|next quarter|next month|not now|busy|bad time|timing|wait|rush)\b/i },
  { key: 'approval', re: /\b(partner|boss|manager|cfo|finance|team|committee|spouse|board|talk it over|run it by)\b/i },
  { key: 'trust', re: /\b(guarantee|proof|burned|skeptic|sceptic|not sure if|trust|work for us|too good|risk)\b/i },
];

const BUDGET_RE = /\b(budget|expensive|too much|afford|cash flow|price|cost|spend|funding|cheaper|discount|quote|£|\$)\b/i;
const TIMELINE_RE = /\b(next month|next quarter|q[1-4]|timeline|deadline|wait|later|this week|busy|bandwidth|schedule|start date|months?)\b/i;
const TRUST_RE = /\b(guarantee|trust|burned|before|skeptic|sceptic|honest|proof|case stud|reference|worried|risk|scared|safe)\b/i;
const DELAY_RE = /\b(think about it|sleep on it|circle back|check back|ping me|get back to you|let me check|maybe later|not ready)\b/i;
const VAGUE_MOTIVATION_RE = /\b(just looking|exploring|gathering ideas|checking options|see what is out there|maybe improve|nice to have|curious)\b/i;
const UNRESOLVED_RE = /\b(still|again|frustrat|headache|pain|messy|manual|wasting|missing|slipping|struggl|chaotic|overwhelm|firefight)\b/i;
const POSITIVE_COMMIT_RE = /\b(love it|sounds great|definitely|ready to start|want to move forward|excited|urgent|need this now|asap)\b/i;
const HESITATION_CONTRA_RE = /\b(wait|hold on|not sure|too risky|cannot spend|next year|maybe later|budget is frozen|no budget)\b/i;
const DISCOVERY_TRIGGER_RE = /\b(messy|slow|lost|missed|expensive|hard|difficult|stress|issue|problem|broken|inconsistent|churn|turnover|overwhelm)\b/i;

function clipQuote(text: string, maxLen = 155): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  return clean.length <= maxLen ? clean : `${clean.slice(0, maxLen - 1)}…`;
}

function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

/**
 * Pure deterministic conversation pattern analyzer operating strictly on observable text.
 * Never claims mind-reading, guaranteed emotions, or dishonesty judgments.
 */
export function analyzeConversationPatterns(turns: AnalyzableTurn[]): PatternFinding[] {
  const findings: PatternFinding[] = [];
  const buyerTurns = turns.filter((t) => t.speaker === 'Buyer' && t.text.trim().length > 0);
  const repTurns = turns.filter((t) => t.speaker === 'Rep' && t.text.trim().length > 0);

  if (turns.length === 0) return [];

  // 1. Repeated objections
  const objCounts: Record<string, AnalyzableTurn[]> = {};
  for (const t of buyerTurns) {
    for (const group of OBJECTION_TERMS) {
      if (group.re.test(t.text)) {
        objCounts[group.key] = objCounts[group.key] || [];
        objCounts[group.key].push(t);
      }
    }
  }
  const repeatedGroup = Object.entries(objCounts).find(([, list]) => list.length >= 2);
  if (repeatedGroup) {
    const [topic, list] = repeatedGroup;
    findings.push({
      id: `pat-repeated-${topic}`,
      category: 'Repeated objections',
      signalStrength: 'Recurring',
      evidence: list.slice(0, 3).map((t) => ({ turn: t.turn, speaker: t.speaker, quote: clipQuote(t.text) })),
      possibleInterpretation: `The topic of ${topic} appeared ${list.length} times, which may indicate it remains the primary unresolved question for the buyer.`,
      alternativeExplanation: `Repetition can also happen when the buyer is clarifying internal criteria for colleagues rather than pushing back personally.`,
      recommendedQuestion: `You mentioned ${topic} a couple of times — what specifically would help you evaluate that part cleanly before deciding?`,
    });
  }

  // 2. Unanswered questions (buyer asked '?' and next rep reply contains no direct response/answer/question addressing it)
  for (let i = 0; i < turns.length - 1; i++) {
    const curr = turns[i];
    const next = turns[i + 1];
    if (curr.speaker === 'Buyer' && curr.text.includes('?') && next.speaker === 'Rep') {
      const qWords = curr.text
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter((w) => w.length >= 5 && !['would', 'could', 'about', 'there', 'their', 'which', 'where', 'think'].includes(w));
      const nextLower = next.text.toLowerCase();
      const matched = qWords.some((w) => nextLower.includes(w));
      if (qWords.length >= 1 && !matched && wordCount(next.text) > 0) {
        findings.push({
          id: `pat-unanswered-${curr.turn}`,
          category: 'Unanswered questions',
          signalStrength: 'Observed',
          evidence: [
            { turn: curr.turn, speaker: curr.speaker, quote: clipQuote(curr.text) },
            { turn: next.turn, speaker: next.speaker, quote: clipQuote(next.text) },
          ],
          possibleInterpretation: 'The buyer’s specific question may have been bypassed or pivoted away from before being fully addressed.',
          alternativeExplanation: 'The rep may have answered indirectly using a synonym or planned to cover it later on the call.',
          recommendedQuestion: 'Earlier you asked about that specific detail — did my answer cover it clearly, or would you like me to clarify anything directly?',
        });
        break;
      }
    }
  }

  // 3. Changes in engagement (buyer message length drops sharply from early half to late half)
  if (buyerTurns.length >= 4) {
    const mid = Math.floor(buyerTurns.length / 2);
    const earlyAvg = buyerTurns.slice(0, mid).reduce((s, t) => s + wordCount(t.text), 0) / mid;
    const lateAvg = buyerTurns.slice(mid).reduce((s, t) => s + wordCount(t.text), 0) / (buyerTurns.length - mid);
    if (earlyAvg >= 12 && lateAvg <= earlyAvg * 0.55) {
      const sampleEarly = buyerTurns[0];
      const sampleLate = buyerTurns[buyerTurns.length - 1];
      findings.push({
        id: 'pat-engagement-drop',
        category: 'Changes in engagement',
        signalStrength: 'Observed',
        evidence: [
          { turn: sampleEarly.turn, speaker: sampleEarly.speaker, quote: clipQuote(sampleEarly.text) },
          { turn: sampleLate.turn, speaker: sampleLate.speaker, quote: clipQuote(sampleLate.text) },
        ],
        possibleInterpretation: `Average buyer reply length shifted from ${Math.round(earlyAvg)} words to ${Math.round(lateAvg)} words, which can sometimes reflect lower engagement or growing fatigue.`,
        alternativeExplanation: 'Shorter answers may also mean the buyer simply feels clear already, is multitasking, or is running out of scheduled meeting time.',
        recommendedQuestion: 'I noticed your answers got briefer — are we still covering the part most useful to you, or is your calendar getting tight?',
      });
    }
  }

  // 4. Unclear buying motivations
  const vagueHit = buyerTurns.find((t) => VAGUE_MOTIVATION_RE.test(t.text));
  if (vagueHit) {
    findings.push({
      id: `pat-motivation-${vagueHit.turn}`,
      category: 'Unclear buying motivations',
      signalStrength: 'Observed',
      evidence: [{ turn: vagueHit.turn, speaker: vagueHit.speaker, quote: clipQuote(vagueHit.text) }],
      possibleInterpretation: 'The stated reason for engaging sounds exploratory, so the specific catalyst or priority may not be confirmed yet.',
      alternativeExplanation: 'Some cautious buyers keep motivations private early in a conversation until they feel comfortable with the rep.',
      recommendedQuestion: 'What prompted putting this on your radar now instead of leaving things as they were for another six months?',
    });
  }

  // 5. Contradictory statements (positive urgency/commitment phrasing paired with strong deferral/no-budget phrasing)
  const posTurn = buyerTurns.find((t) => POSITIVE_COMMIT_RE.test(t.text));
  const contraTurn = buyerTurns.find((t) => HESITATION_CONTRA_RE.test(t.text) && (!posTurn || t.turn !== posTurn.turn));
  if (posTurn && contraTurn) {
    findings.push({
      id: `pat-contradiction-${posTurn.turn}-${contraTurn.turn}`,
      category: 'Contradictory statements',
      signalStrength: 'Observed',
      evidence: [
        { turn: posTurn.turn, speaker: posTurn.speaker, quote: clipQuote(posTurn.text) },
        { turn: contraTurn.turn, speaker: contraTurn.speaker, quote: clipQuote(contraTurn.text) },
      ],
      possibleInterpretation: 'These two statements pull in different directions—positive interest alongside caution—which can reflect competing priorities rather than dishonesty.',
      alternativeExplanation: 'The buyer may genuinely like the concept while facing a real external constraint (such as budget freeze or team bandwidth) that surfaced mid-conversation.',
      recommendedQuestion: 'Earlier this sounded urgent, and just now you mentioned needing to hold off — what shifted or feels hardest to line up right now?',
    });
  }

  // 6. Budget concerns
  const budgetHits = buyerTurns.filter((t) => BUDGET_RE.test(t.text));
  if (budgetHits.length > 0) {
    findings.push({
      id: `pat-budget-${budgetHits[0].turn}`,
      category: 'Budget concerns',
      signalStrength: budgetHits.length >= 2 ? 'Recurring' : 'Observed',
      evidence: budgetHits.slice(0, 2).map((t) => ({ turn: t.turn, speaker: t.speaker, quote: clipQuote(t.text) })),
      possibleInterpretation: 'Pricing or financial allocation appears active in the buyer’s evaluation.',
      alternativeExplanation: 'Mentioning budget can reflect either genuine cash constraints or simply wanting clearer proof of return before requesting approval.',
      recommendedQuestion: 'When you think about the investment, is it mainly total cash available right now or feeling confident in the payback timeline?',
    });
  }

  // 7. Timeline concerns
  const timeHits = buyerTurns.filter((t) => TIMELINE_RE.test(t.text));
  if (timeHits.length > 0) {
    findings.push({
      id: `pat-timeline-${timeHits[0].turn}`,
      category: 'Timeline concerns',
      signalStrength: timeHits.length >= 2 ? 'Recurring' : 'Observed',
      evidence: timeHits.slice(0, 2).map((t) => ({ turn: t.turn, speaker: t.speaker, quote: clipQuote(t.text) })),
      possibleInterpretation: 'Implementation timing or calendar bandwidth may be shaping readiness.',
      alternativeExplanation: 'A future date may simply align with a real renewal cycle, hiring start, or audit schedule rather than hesitation.',
      recommendedQuestion: 'What happens in your calendar between now and then that makes that timing feel more realistic?',
    });
  }

  // 8. Trust concerns
  const trustHits = buyerTurns.filter((t) => TRUST_RE.test(t.text));
  if (trustHits.length > 0) {
    findings.push({
      id: `pat-trust-${trustHits[0].turn}`,
      category: 'Trust concerns',
      signalStrength: trustHits.length >= 2 ? 'Recurring' : 'Observed',
      evidence: trustHits.slice(0, 2).map((t) => ({ turn: t.turn, speaker: t.speaker, quote: clipQuote(t.text) })),
      possibleInterpretation: 'The phrasing suggests the buyer may want stronger reliability, realism, or proof before feeling comfortable.',
      alternativeExplanation: 'Asking about risk and proof is standard due diligence for experienced operators and does not necessarily indicate distrust of you.',
      recommendedQuestion: 'What specific detail or real peer example would make evaluating this feel genuinely safe?',
    });
  }

  // 9. Repeated delays
  const delayHits = buyerTurns.filter((t) => DELAY_RE.test(t.text));
  if (delayHits.length >= 2 || (delayHits.length === 1 && turns.length >= 5)) {
    findings.push({
      id: `pat-delay-${delayHits[0].turn}`,
      category: 'Repeated delays',
      signalStrength: delayHits.length >= 2 ? 'Recurring' : 'Observed',
      evidence: delayHits.slice(0, 2).map((t) => ({ turn: t.turn, speaker: t.speaker, quote: clipQuote(t.text) })),
      possibleInterpretation: 'Deferred commitment wording may signal an unresolved question, competing priority, or decision fatigue.',
      alternativeExplanation: 'Polite deferrals also happen when someone genuinely needs to coordinate calendars or consult stakeholders.',
      recommendedQuestion: 'Before we leave things open-ended, what single question will you want resolved before feeling ready to decide one way or the other?',
    });
  }

  // 10. Unresolved problems
  const problemHit = buyerTurns.find((t) => UNRESOLVED_RE.test(t.text));
  if (problemHit) {
    findings.push({
      id: `pat-unresolved-${problemHit.turn}`,
      category: 'Unresolved problems',
      signalStrength: 'Observed',
      evidence: [{ turn: problemHit.turn, speaker: problemHit.speaker, quote: clipQuote(problemHit.text) }],
      possibleInterpretation: 'The buyer named ongoing operational friction that may still be costing time or team focus.',
      alternativeExplanation: 'A problem can be annoying without yet being high enough priority to replace current workflows.',
      recommendedQuestion: 'How long has that friction been sitting there, and what have you already tried to ease it?',
    });
  }

  // 11. Missed discovery opportunities (buyer drops pain word and rep reply contains NO question mark)
  for (let i = 0; i < turns.length - 1; i++) {
    const curr = turns[i];
    const next = turns[i + 1];
    if (
      curr.speaker === 'Buyer' &&
      DISCOVERY_TRIGGER_RE.test(curr.text) &&
      next.speaker === 'Rep' &&
      !next.text.includes('?') &&
      repTurns.length > 0
    ) {
      findings.push({
        id: `pat-missed-discovery-${curr.turn}`,
        category: 'Missed discovery opportunities',
        signalStrength: 'Observed',
        evidence: [
          { turn: curr.turn, speaker: curr.speaker, quote: clipQuote(curr.text) },
          { turn: next.turn, speaker: next.speaker, quote: clipQuote(next.text) },
        ],
        possibleInterpretation: 'The buyer shared a concrete friction word, and the next reply moved forward without a clarifying follow-up question.',
        alternativeExplanation: 'The rep may have paused intentionally to acknowledge briefly before returning to the topic later.',
        recommendedQuestion: 'When that issue happens, how often does it come up — and what tends to get delayed as a result?',
      });
      break;
    }
  }

  return findings;
}

/**
 * Parses a pasted transcript formatted as lines like "Buyer: ..." or "Rep: ..." / "Prospect: ..." / "You: ...".
 */
export function parseRawTranscript(raw: string): AnalyzableTurn[] {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const turns: AnalyzableTurn[] = [];
  let idx = 1;
  for (const line of lines) {
    const match = line.match(/^(buyer|prospect|client|lead|customer|rep|seller|me|you|agent)\s*[:\-]\s*(.+)$/i);
    if (match) {
      const role = match[1].toLowerCase();
      const speaker: 'Rep' | 'Buyer' = ['rep', 'seller', 'me', 'you', 'agent'].includes(role)
        ? 'Rep'
        : 'Buyer';
      turns.push({ turn: idx++, speaker, text: match[2].trim() });
    } else if (turns.length > 0) {
      turns[turns.length - 1].text += ` ${line}`;
    } else {
      turns.push({ turn: idx++, speaker: 'Buyer', text: line });
    }
  }
  return turns;
}
