import express from 'express';
import http from 'http';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { WebSocketServer, WebSocket } from 'ws';
import { getApp, getApps, initializeApp as initAdminApp } from 'firebase-admin/app';
import { getAuth as getAdminAuth } from 'firebase-admin/auth';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const GEMINI_MODEL = 'gemini-3.5-flash-lite';
const GEMINI_FALLBACK_MODEL = 'gemini-helium';
const GEMINI_LIVE_MODEL = 'gemini-4-live';

// Read Firebase projectId from provisioned config for stateless verifyIdToken() (needs no IAM)
let firebaseProjectId = '';
try {
  const cfgPath = path.resolve(__dirname, 'firebase-applet-config.json');
  if (fs.existsSync(cfgPath)) {
    const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
    if (parsed?.projectId && parsed.projectId !== 'remixed-project-id') {
      firebaseProjectId = String(parsed.projectId);
    }
  }
} catch {
  // leave empty if config unreadable
}

const adminApp = firebaseProjectId
  ? getApps().length
    ? getApp()
    : initAdminApp({ projectId: firebaseProjectId })
  : null;

async function verifyFirebaseBearerToken(token?: string | null): Promise<{
  uid: string;
  email?: string;
  emailVerified?: boolean;
} | null> {
  if (!adminApp || !token) return null;
  try {
    const decoded = await getAdminAuth(adminApp).verifyIdToken(token);
    return {
      uid: decoded.uid,
      email: decoded.email,
      emailVerified: decoded.email_verified,
    };
  } catch {
    return null;
  }
}

const app = express();
app.set('trust proxy', 1);
app.use((_req, res, next) => {
  // Recommended policy for apps using Firebase Auth signInWithPopup: keeps
  // cross-origin opener protection while allowing OAuth popups opened here.
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  next();
});
app.use(express.json({
  limit: '4mb',
  verify: (req: any, _res, buf) => {
    req.rawBody = buf.toString('utf8');
  },
}));

// Lightweight in-memory rate limiter (90 req / 60s per authenticated UID or IP)
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_MAX = 90;
const RATE_LIMIT_WINDOW_MS = 60_000;

function checkRateLimit(key: string): boolean {
  const now = Date.now();
  const entry = rateBuckets.get(key);
  if (!entry || now > entry.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_LIMIT_MAX) return false;
  entry.count += 1;
  return true;
}

const PUBLIC_API_PATHS = new Set(['/api/live/status', '/api/live/voices', '/api/calendly/webhook']);

app.use('/api', async (req, res, next) => {
  const fullPath = `/api${req.path}`;
  if (PUBLIC_API_PATHS.has(fullPath)) {
    const ipKey = `ip:${req.ip || 'unknown'}`;
    if (!checkRateLimit(ipKey)) {
      res.status(429).json({ error: 'Too many requests. Please wait a moment and try again.' });
      return;
    }
    next();
    return;
  }

  // Require valid Firebase ID token on all protected API endpoints
  if (adminApp) {
    const authHeader = req.headers.authorization || '';
    const match = authHeader.match(/^Bearer\s+(.+)$/i);
    const token = match?.[1]?.trim();
    const verified = await verifyFirebaseBearerToken(token);
    if (!verified) {
      res.status(401).json({ error: 'Authentication required. Please log in to continue.' });
      return;
    }
    (req as express.Request & { authUser?: typeof verified }).authUser = verified;
    if (!checkRateLimit(`uid:${verified.uid}`)) {
      res.status(429).json({ error: 'Rate limit reached. Please slow down and try again shortly.' });
      return;
    }
  } else {
    const ipKey = `ip:${req.ip || 'unknown'}`;
    if (!checkRateLimit(ipKey)) {
      res.status(429).json({ error: 'Too many requests. Please wait a moment and try again.' });
      return;
    }
  }
  next();
});

// Module-scope clients (recommended pattern)
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

// Live API (BidiGenerateContent) and /voices require v1beta
const liveAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const CURRENCY_SYMBOLS: Record<string, string> = {
  GBP: '£',
  USD: '$',
  AED: 'AED ',
  CAD: 'CA$',
  AUD: 'A$',
  INR: '₹',
};

const MARKET_GUIDANCE: Record<string, string> = {
  UK: 'United Kingdom (London, Manchester, Bristol, Leeds, Edinburgh, Birmingham). Natural British English phrasing ("fair enough", "hiya", "to be honest", "cheers", "I’ll have a think").',
  US: 'United States (Austin, New York, Chicago, Miami, Seattle, Denver). Natural American English phrasing ("makes sense", "honestly", "appreciate that", "ballpark", "let me run it by...").',
  UAE: 'United Arab Emirates (Dubai, Abu Dhabi, Sharjah). Direct, entrepreneurial, time-conscious English used in Dubai international business circles.',
  Canada: 'Canada (Toronto, Vancouver, Calgary, Montreal). Polite, practical Canadian conversational phrasing ("fair point", "for sure", "makes sense").',
  Australia: 'Australia (Sydney, Melbourne, Brisbane, Perth). Direct, grounded Australian English ("no worries", "fair enough", "reckon").',
  India: 'India (Bengaluru, Mumbai, Delhi NCR, Hyderabad, Pune, Chennai). Clear, polite, pragmatic Indian business English — respectful, ROI-focused, zero stereotypes.',
};

const ACCENT_GUIDANCE: Record<string, string> = {
  british: 'British English (natural UK pronunciation, cadence, and everyday phrasing; never exaggerated)',
  american: 'American English (natural US pronunciation, cadence, and everyday phrasing; never exaggerated)',
  australian: 'Australian English (natural Australian pronunciation, relaxed cadence, and everyday phrasing; never exaggerated)',
  canadian: 'Canadian English (natural Canadian pronunciation, polite grounded cadence, and everyday phrasing; never exaggerated)',
};

const DIFFICULTY_GUIDANCE: Record<string, { prospectSetup: string; trustGoal: string; callRule: string }> = {
  Beginner: {
    prospectSetup: 'Friendly and open to speaking, starting trust 48-64, starting interest 45-62, 1-2 clear surface objections.',
    trustGoal: 'Beginner >= 55',
    callRule: 'Give clear clues when asked decent questions, keep resistance approachable, and respond warmly to genuine curiosity.',
  },
  Intermediate: {
    prospectSetup: 'Polite but guarded, starting trust 34-48, starting interest 32-46, 2-3 realistic objections with mild hesitation.',
    trustGoal: 'Intermediate >= 64',
    callRule: 'Hold back personal pain until asked thoughtful open questions. Hesitate slightly before agreeing to next steps.',
  },
  Advanced: {
    prospectSetup: 'Skeptical and time-protective, starting trust 22-36, starting interest 20-34, 3-4 layered objections and sharp questions.',
    trustGoal: 'Advanced >= 70',
    callRule: 'Challenge vague claims politely, question how this differs from cheaper options, and test the salesperson’s composure.',
  },
  Expert: {
    prospectSetup: 'Complex buying situation and emotional resistance, starting trust 14-26, starting interest 14-28, 4 nuanced hidden objections.',
    trustGoal: 'Expert >= 76',
    callRule: 'Be unpredictable like a real high-stakes buyer: occasionally give short answers, pivot back to risk or ROI, negotiate firmly, and stay composed — do not simply act rude.',
  },
  Elite: {
    prospectSetup: 'High-pressure real-world decision maker with multi-layered hidden objections, competing priorities, and past burns; starting trust 8-20, starting interest 10-24, 4-5 interlocking objections.',
    trustGoal: 'Elite >= 82',
    callRule: 'Never hand over easy buy-in. Ask sharp, unexpected questions, notice weak framing instantly, interrupt politely if they waffle, demand calm proof and honest tradeoffs, and make them truly earn every inch of trust. Never behave cartoonishly angry — be realistically demanding.',
  },
  Difficult: {
    prospectSetup: 'Guarded buyer with sharp resistance, starting trust 18-30, starting interest 16-28, 3-4 firm hidden objections.',
    trustGoal: 'Difficult >= 72',
    callRule: 'Do not make this easy. Challenge vague statements, keep objections active, and give zero hints.',
  },
  'Very Difficult': {
    prospectSetup: 'Tough, skeptical buyer burned before, starting trust 12-22, starting interest 12-24, 4 firm hidden objections.',
    trustGoal: 'Very Difficult >= 78',
    callRule: 'Push back firmly on weak discovery questions, remember prior inconsistencies, and stay guarded unless genuinely earned.',
  },
};

const PERSONALITY_BEHAVIOR_NOTES: Record<string, string> = {
  'Friendly prospect': 'Warm and chatty, likes being heard, still cautious before spending real money.',
  'Skeptical prospect': 'Questions promises, listens for hype, wants grounded specifics before opening up.',
  'Busy CEO': 'Direct, protects time ruthlessly, answers crisply, dislikes fluff or long setups.',
  'Shy prospect': 'Soft-spoken, hesitant to volunteer pain, gives shorter replies until they feel safe.',
  'Nervous first-time buyer': 'Worried about making a costly mistake, asks clarifying questions, sounds slightly tense.',
  'Analytical entrepreneur': 'Asks about structure, timelines, metrics, downside risk, and proof.',
  'Emotional prospect': 'Driven by frustration or hope, opens up deeply when genuinely understood.',
  'Angry prospect': 'Irritable at first from a bad past experience or wasted time; calms down ONLY if acknowledged calmly without defensiveness.',
  'Price-conscious prospect': 'Frequently checks cost, compares cheaper options, weighs cash flow carefully.',
  'Previous coaching buyer': 'Spent money before and felt abandoned or burned; checks support and accountability closely.',
  'Indecisive prospect': 'Sees pros and cons, circles back to "maybe later", dislikes feeling rushed.',
  'Highly experienced business owner': 'Spot-checks sales scripts instantly; respects peers who speak plainly.',
  'Distrustful prospect': 'Guarded about online coaching and bold marketing; expects transparent answers.',
  'Short-answer prospect': 'Often replies in 3-8 words ("yeah maybe", "not really", "kind of") until asked sharp follow-up questions.',
  'Talkative prospect': 'Goes slightly off on tangents about work or family; requires polite call control.',
  'Difficult negotiator': 'Pushes for discounts, payment splits, extra guarantees, or concessions.',
  'Interested but has no urgency': 'Likes the idea conceptually but says "maybe next quarter" unless real cost of waiting is uncovered.',
  'Has money but does not trust the offer': 'Can comfortably afford it; doubts credibility, fit, and execution.',
  'Trusts the offer but cannot afford it': 'Genuinely wants to work together but faces real cash-flow constraints — do not fake money they do not have.',
  'Needs partner approval': 'Makes big financial decisions jointly with spouse/business partner and will not bypass them.',
};

const FINANCIAL_KEYWORDS = ['stock', 'forex', 'crypto', 'real estate investing', 'wealth', 'financial', 'insurance'];

function isFinanceIndustry(industry: string): boolean {
  const lower = String(industry || '').toLowerCase();
  return FINANCIAL_KEYWORDS.some((k) => lower.includes(k));
}

function fmtPrice(offerPrice: unknown, currency: unknown): string {
  const code = String(currency || 'GBP');
  const sym = CURRENCY_SYMBOLS[code] || '£';
  return `${sym}${Number(offerPrice || 3000).toLocaleString('en-GB')}`;
}

function ensureApiKey(): void {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not configured. Please check the Settings > Secrets panel.');
  }
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();
  if (
    raw.includes('GEMINI_API_KEY is not configured') ||
    raw.includes('API_KEY_INVALID') ||
    raw.includes('PERMISSION_DENIED') ||
    raw.includes('401') ||
    raw.includes('403')
  ) {
    return {
      status: 403,
      message: 'The AI service could not verify the server Gemini API key. Please check GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429') || lower.includes('rate limit') || lower.includes('quota')) {
    return {
      status: 429,
      message: 'The Gemini API quota limit was reached (common on free tier). Wait a moment and retry, or check billing/quota in Settings > Secrets.',
    };
  }
  if (raw.includes('NOT_FOUND') || raw.includes('404')) {
    return {
      status: 404,
      message: 'The requested Gemini model endpoint is unavailable for this API key or version. Please retry shortly.',
    };
  }
  if (raw.includes('INVALID_ARGUMENT') || raw.includes('1007')) {
    return {
      status: 400,
      message: 'The live voice session rejected a voice or audio configuration setting. Please try reconnecting.',
    };
  }
  return {
    status: 500,
    message: raw.length > 220 ? 'Something went wrong while contacting the AI engine. Please try again.' : raw,
  };
}

async function callGeminiText(params: {
  systemInstruction: string;
  input: string;
  thinkingLevel?: 'minimal' | 'low' | 'medium' | 'high';
}): Promise<string> {
  ensureApiKey();
  const models = [GEMINI_MODEL, GEMINI_FALLBACK_MODEL];
  let lastErr: unknown;

  for (const model of models) {
    try {
      const interaction = await ai.interactions.create({
        model,
        input: params.input,
        system_instruction: params.systemInstruction,
        generation_config: {
          thinking_level: params.thinkingLevel ?? 'low',
        },
        store: false,
      });
      const text = interaction.output_text?.trim();
      if (text) return text;
      throw new Error('The AI returned an empty response. Please try again.');
    } catch (err) {
      lastErr = err;
      console.warn(`[Gemini] ${model} text call failed:`, err instanceof Error ? err.message.slice(0, 180) : err);
    }
  }
  throw lastErr;
}

async function callGeminiJson<T>(params: {
  systemInstruction: string;
  input: string;
  schema: Record<string, unknown>;
  thinkingLevel?: 'minimal' | 'low' | 'medium' | 'high';
}): Promise<T> {
  ensureApiKey();
  const models = [GEMINI_MODEL, GEMINI_FALLBACK_MODEL];
  let lastErr: unknown;

  for (const model of models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const interaction = await ai.interactions.create({
          model,
          input: params.input,
          system_instruction: params.systemInstruction,
          generation_config: {
            thinking_level: params.thinkingLevel ?? 'low',
          },
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: params.schema,
          },
          store: false,
        });

        const text = interaction.output_text?.trim();
        if (!text) {
          throw new Error('The AI returned an empty response. Please try again.');
        }
        return JSON.parse(text) as T;
      } catch (err) {
        lastErr = err;
        const msg = err instanceof Error ? err.message : String(err);
        console.warn(`[Gemini] ${model} JSON attempt ${attempt + 1} failed:`, msg.slice(0, 180));
        const isTransient = msg.includes('503') || msg.includes('500') || msg.includes('UNAVAILABLE') || msg.includes('fetch failed');
        if (isTransient && attempt === 0) {
          await new Promise((r) => setTimeout(r, 700));
          continue;
        }
        break;
      }
    }
  }

  throw lastErr;
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    apiKeyConfigured: Boolean(process.env.GEMINI_API_KEY),
    model: GEMINI_MODEL,
    fallbackModel: GEMINI_FALLBACK_MODEL,
    liveModel: GEMINI_LIVE_MODEL,
  });
});

app.get('/api/live/status', (_req, res) => {
  res.json({
    ok: Boolean(process.env.GEMINI_API_KEY),
    apiKeyConfigured: Boolean(process.env.GEMINI_API_KEY),
    liveModel: GEMINI_LIVE_MODEL,
    apiVersion: 'v1beta',
    textModel: GEMINI_MODEL,
    voicesSource: cachedVoices?.source ?? 'unloaded',
  });
});

// Cache Live API preset voices for all 4 accents (en-GB, en-US, en-AU, en-CA)
let cachedVoices: {
  fetchedAt: number;
  voices: { id: string; display_name: string; description?: string; gender?: string; language_code?: string; accent?: string }[];
  source: 'api' | 'fallback';
  presets: {
    british: { male: string[]; female: string[] };
    american: { male: string[]; female: string[] };
    australian: { male: string[]; female: string[] };
    canadian: { male: string[]; female: string[] };
  };
} | null = null;

app.get('/api/live/voices', async (_req, res) => {
  const now = Date.now();
  if (cachedVoices && now - cachedVoices.fetchedAt < 1000 * 60 * 30) {
    return res.json(cachedVoices);
  }

  const fallbackPresets = {
    british: { male: ['Charon', 'Fenrir'], female: ['Kore', 'Zephyr'] },
    american: { male: ['Puck', 'Charon'], female: ['Zephyr', 'Fola'] },
    australian: { male: ['Charon', 'Puck'], female: ['Kore', 'Zephyr'] },
    canadian: { male: ['Puck', 'Fenrir'], female: ['Zephyr', 'Fola'] },
  };

  try {
    ensureApiKey();
    const [enGb, enUs, enAu, enCa] = await Promise.all([
      liveAi.voices.list({ type: ['prebuilt'], language_code: ['en-GB'], page_size: 40 }),
      liveAi.voices.list({ type: ['prebuilt'], language_code: ['en-US'], page_size: 40 }),
      liveAi.voices.list({ type: ['prebuilt'], language_code: ['en-AU'], page_size: 30 }),
      liveAi.voices.list({ type: ['prebuilt'], language_code: ['en-CA'], page_size: 30 }),
    ]);

    const normalize = (
      list: { id?: string; display_name?: string; description?: string; gender?: string; language_code?: string; accent?: string }[] | undefined,
      languageCode: string,
      fallbackAccent: string
    ) =>
      (list || [])
        .filter((v): v is typeof v & { id: string } => Boolean(v.id))
        .map((v) => ({
          id: v.id,
          display_name: v.display_name || v.id,
          description: v.description || '',
          gender: String(v.gender || '').toLowerCase(),
          language_code: v.language_code || languageCode,
          accent: v.accent || fallbackAccent,
        }));

    const gbVoices = normalize(enGb.voices, 'en-GB', 'British');
    const usVoices = normalize(enUs.voices, 'en-US', 'American');
    const auVoices = normalize(enAu.voices, 'en-AU', 'Australian');
    const caVoices = normalize(enCa.voices, 'en-CA', 'Canadian');

    const pickIds = (list: typeof gbVoices, gender: 'male' | 'female', fallback: string[]): string[] => {
      const ids = list.filter((v) => v.gender.trim() === gender).map((v) => v.id);
      return ids.length > 0 ? ids.slice(0, 12) : fallback;
    };

    const allVoices = [...gbVoices, ...usVoices, ...auVoices, ...caVoices];
    const payload = {
      fetchedAt: now,
      voices: allVoices,
      source: allVoices.length > 0 ? ('api' as const) : ('fallback' as const),
      presets: {
        british: {
          male: pickIds(gbVoices, 'male', fallbackPresets.british.male),
          female: pickIds(gbVoices, 'female', fallbackPresets.british.female),
        },
        american: {
          male: pickIds(usVoices, 'male', fallbackPresets.american.male),
          female: pickIds(usVoices, 'female', fallbackPresets.american.female),
        },
        australian: {
          male: pickIds(auVoices, 'male', fallbackPresets.australian.male),
          female: pickIds(auVoices, 'female', fallbackPresets.australian.female),
        },
        canadian: {
          male: pickIds(caVoices, 'male', fallbackPresets.canadian.male),
          female: pickIds(caVoices, 'female', fallbackPresets.canadian.female),
        },
      },
    };
    if (allVoices.length > 0) {
      cachedVoices = payload;
    }
    return res.json(payload);
  } catch (err) {
    console.warn('[Voices] Falling back to default voices:', err instanceof Error ? err.message.slice(0, 120) : err);
    return res.json({
      fetchedAt: now,
      voices: [
        { id: 'Charon', display_name: 'Charon', gender: 'male', language_code: 'en-GB', accent: 'British' },
        { id: 'Fenrir', display_name: 'Fenrir', gender: 'male', language_code: 'en-GB', accent: 'British' },
        { id: 'Puck', display_name: 'Puck', gender: 'male', language_code: 'en-US', accent: 'American' },
        { id: 'Kore', display_name: 'Kore', gender: 'female', language_code: 'en-GB', accent: 'British' },
        { id: 'Zephyr', display_name: 'Zephyr', gender: 'female', language_code: 'en-US', accent: 'American' },
        { id: 'Fola', display_name: 'Fola', gender: 'female', language_code: 'en-CA', accent: 'Canadian' },
      ],
      source: 'fallback',
      presets: fallbackPresets,
    });
  }
});

const EMOTION_ENUM = [
  'Curious',
  'Excited',
  'Confused',
  'Nervous',
  'Frustrated',
  'Skeptical',
  'Defensive',
  'Interested',
  'Overwhelmed',
  'Trusting',
  'Hesitant',
  'Ready to buy',
];

app.post('/api/prospect/generate', async (req, res) => {
  try {
    const {
      mode,
      industry,
      market,
      currency,
      offerPrice,
      personality,
      difficulty,
      scenario,
      objective,
      objectionType,
      drillFocus,
      noMercyDifficulty,
      noMercyScenario,
      coldCallScenario,
      competitorName,
      competitorOffer,
      accent,
      voicePersonality,
      avatarHint,
    } = req.body ?? {};

    const marketKey = String(market || 'UK');
    const marketInfo = MARKET_GUIDANCE[marketKey] || MARKET_GUIDANCE.UK;
    const accentKey = String(accent || 'british');
    const accentInfo = ACCENT_GUIDANCE[accentKey] || ACCENT_GUIDANCE.british;
    const priceLabel = fmtPrice(offerPrice, currency);
    const effectiveDifficulty = noMercyDifficulty || difficulty || 'Intermediate';
    const diffMeta = DIFFICULTY_GUIDANCE[String(effectiveDifficulty)] || DIFFICULTY_GUIDANCE.Intermediate;
    const persNote = PERSONALITY_BEHAVIOR_NOTES[String(personality)] || 'Behave like a grounded, realistic human buyer.';
    const isObjectionDrill = drillFocus === 'objection_drill';
    const isNoMercy = mode === 'no_mercy' || drillFocus === 'no_mercy';
    const isColdCall = mode === 'cold_calling' || drillFocus === 'cold_call';
    const isCompetitor = mode === 'competitor' || drillFocus === 'competitor';

    const financeRule = isFinanceIndustry(industry)
      ? '\n- ETHICAL FINANCE EDUCATION RULE: This is a financial/trading/investment/insurance education scenario. The prospect cares about risk and downside protection. Never frame the offer as guaranteed profits or regulated personalised financial advice.'
      : '';

    const drillRule = isObjectionDrill
      ? `\n- OBJECTION HANDLING DRILL: The call is already past the offer presentation! The prospect is considering the ${priceLabel} offer and their main opening reaction should naturally lead into raising "${objectionType || "It's too expensive"}" early in the conversation.`
      : isNoMercy
      ? `\n- NO MERCY MODE (${noMercyScenario || personality}): This buyer MUST feel intimidatingly real. Low starting trust (10–24), zero hints, remembers objections, challenges weak questions.`
      : isColdCall
      ? `\n- COLD CALL SCENARIO (${coldCallScenario || 'Cold outbound call'}): Make openingLineForCloser sound like someone unexpectedly picking up their phone (e.g. "Hello, who's speaking?" or "Yeah, quick one please, I'm heading into a meeting").`
      : isCompetitor
      ? `\n- COMPETITOR COMPARISON: The prospect is actively comparing against "${competitorName || 'ApexScale Coaching (Fictional Practice)'}" (${competitorOffer || 'lower price with group support'}). Make that comparison believable inside hiddenBackstory and hiddenObjections.`
      : '';

    const systemInstruction = `You are a casting director and high-ticket sales psychologist designing ONE ultra-realistic, non-generic human prospect profile for HumanSales AI.

Rules:
- Target Market & Expressions: ${marketInfo}
- Chosen Speaking Accent: ${accentInfo}
- Industry Specificity: Build authentic day-to-day context specifically tailored to **${industry}** (never recycle generic coaching clichés).
- Personality Behaviour: ${personality} — ${persNote}
- Difficulty Tuning (${effectiveDifficulty}): ${diffMeta.prospectSetup}
- Create believable HIDDEN details (` + '`hiddenBackstory`' + `, ` + '`hiddenObjections`' + `, ` + '`financialConcerns`' + `, ` + '`personalProblems`' + `) that the salesperson must uncover through genuine conversation — NEVER spoil hidden objections inside ` + '`preCallNotes`' + ` or ` + '`bio`' + `.
- Give them a realistic ` + '`decisionMakingStyle`' + ` and ` + '`previousExperiences`' + ` (e.g., burned by a past agency/coach, never bought coaching before, prefers seeing clear process, decides with a spouse).
- If avatarHint indicates male or female, match the prospect's first name naturally.
- Ensure ` + '`openingLineForCloser`' + ` sounds like a real person picking up a Zoom/phone call (short, slightly casual, natural hesitation — NOT a stiff corporate script).${financeRule}${drillRule}`;

    const modeDesc = isObjectionDrill
      ? 'Live Voice Objection Handling Drill'
      : isNoMercy
      ? 'No Mercy High-Resistance Roleplay'
      : isColdCall
      ? `Cold Calling Simulator (${coldCallScenario || 'Outbound Call'})`
      : isCompetitor
      ? 'Competitor Comparison Roleplay'
      : mode === 'live_call'
      ? 'Live Voice High-Ticket Sales Call (Phone / Zoom style)'
      : mode === 'closer'
      ? 'High Ticket Closer (Consultation Call)'
      : 'High Ticket DM Setter (Instagram DM)';

    const input = `Generate a brand-new, unique realistic prospect for:
- Training Mode: ${modeDesc}
- Industry & Offer: ${industry}
- Target Market: ${marketKey} | Offer Price: ${priceLabel}
- Prospect Personality: ${personality}
- Speaking Personality: ${voicePersonality || 'Calm'}
- Difficulty Level: ${difficulty}
- Key Objection Focus: ${objectionType || 'Natural mix'}
- Scenario: ${scenario}
- Training Objective: ${objective}
- Profile Hint: ${avatarHint || 'Realistic adult'}

Return JSON strictly matching the schema.`;

    const schema = {
      type: 'object',
      properties: {
        fullName: { type: 'string' },
        handle: { type: 'string', description: 'Lowercase handle without @' },
        age: { type: 'integer' },
        location: { type: 'string', description: 'Realistic city in the target market' },
        occupation: { type: 'string' },
        bio: { type: 'string', description: 'Short casual bio, 1-2 lines max' },
        followerCount: { type: 'string' },
        onlineStatus: { type: 'string' },
        personalitySummary: { type: 'string' },
        communicationStyle: { type: 'string' },
        decisionMakingStyle: { type: 'string' },
        previousExperiences: { type: 'string' },
        storyCaption: { type: 'string' },
        storyTimeAgo: { type: 'string' },
        preCallNotes: { type: 'string', description: 'Surface booking notes ONLY — zero spoilers of hidden objections' },
        openingLineForCloser: { type: 'string', description: 'Short realistic phone/Zoom greeting right as the call connects' },
        startingEmotion: { type: 'string', enum: EMOTION_ENUM },
        startingTrust: { type: 'integer' },
        startingInterest: { type: 'integer' },
        personalGoals: { type: 'array', items: { type: 'string' } },
        personalProblems: { type: 'array', items: { type: 'string' } },
        financialConcerns: { type: 'string' },
        buyingMotivations: { type: 'array', items: { type: 'string' } },
        hiddenBackstory: { type: 'string' },
        hiddenObjections: { type: 'array', items: { type: 'string' } },
      },
      required: [
        'fullName',
        'handle',
        'age',
        'location',
        'occupation',
        'bio',
        'followerCount',
        'onlineStatus',
        'personalitySummary',
        'communicationStyle',
        'decisionMakingStyle',
        'previousExperiences',
        'storyCaption',
        'storyTimeAgo',
        'preCallNotes',
        'openingLineForCloser',
        'startingEmotion',
        'startingTrust',
        'startingInterest',
        'personalGoals',
        'personalProblems',
        'financialConcerns',
        'buyingMotivations',
        'hiddenBackstory',
        'hiddenObjections',
      ],
    };

    const prospect = await callGeminiJson({
      systemInstruction,
      input,
      schema,
      thinkingLevel: 'low',
    });

    res.json({ prospect });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/roleplay/respond', async (req, res) => {
  try {
    const {
      mode,
      industry,
      market,
      currency,
      offerPrice,
      personality,
      difficulty,
      scenario,
      objective,
      accent,
      prospect,
      currentState,
      history,
      userMessage,
      isFollowUpAfterRead,
    } = req.body ?? {};

    if (!userMessage || typeof userMessage !== 'string' || !prospect) {
      return res.status(400).json({ error: 'Missing required roleplay message or prospect data.' });
    }

    const dmStages = [
      'Opening',
      'Rapport',
      'Discovery',
      'Qualification',
      'Objection Handling',
      'Pitching Call',
      'Appointment Booked',
      'Lost / Disengaged',
    ];
    const closerStages = [
      'Opening & Rapport',
      'Current Situation',
      'Pain & Emotional Discovery',
      'Desired Outcome',
      'Offer Presentation',
      'Objection Handling',
      'Asking for the Sale',
      'Closed Won',
      'Closed Lost',
    ];
    const stageEnum = mode === 'closer' ? closerStages : dmStages;
    const priceLabel = fmtPrice(offerPrice, currency);
    const marketInfo = MARKET_GUIDANCE[String(market || 'UK')] || MARKET_GUIDANCE.UK;
    const accentInfo = ACCENT_GUIDANCE[String(accent || 'british')] || ACCENT_GUIDANCE.british;
    const diffMeta = DIFFICULTY_GUIDANCE[String(difficulty || 'Intermediate')] || DIFFICULTY_GUIDANCE.Intermediate;
    const persNote = PERSONALITY_BEHAVIOR_NOTES[String(personality)] || '';
    const financeNote = isFinanceIndustry(industry)
      ? '\n- ETHICAL FINANCE RULE: Push back realistically if the salesperson promises guaranteed profits or sounds like an unlicensed financial adviser.'
      : '';

    const systemInstruction = `You are roleplaying as a REAL human buyer inside HumanSales AI. You are NOT an AI assistant, coach, or helpful chatbot. Stay 100% in character as ${prospect.fullName} (${prospect.age}, ${prospect.occupation} from ${prospect.location}).

### CHARACTER PROFILE
- Market & Language: ${marketInfo}
- Accent & Phrasing: ${accentInfo}
- Personality Archetype: ${personality}${persNote ? ` (${persNote})` : ''}
- Communication Style: ${prospect.communicationStyle}
- Decision-Making Style: ${prospect.decisionMakingStyle || 'Careful and pragmatic'}
- Previous Experiences: ${prospect.previousExperiences || 'Mixed past experiences'}
- Goals (hidden unless discovered): ${(prospect.personalGoals || []).join(' | ')}
- Real Problems (hidden unless discovered): ${(prospect.personalProblems || []).join(' | ')}
- Financial Situation/Concerns (hidden unless discovered): ${prospect.financialConcerns}
- Buying Motivations: ${(prospect.buyingMotivations || []).join(' | ')}
- Hidden Backstory (reveal ONLY when earned): ${prospect.hiddenBackstory}
- Hidden Objections (surface naturally when relevant): ${(prospect.hiddenObjections || []).join(' | ')}

### SESSION CONTEXT
- Mode: ${mode === 'closer' ? 'High Ticket Sales Closing Call' : 'High Ticket DM Setting (Instagram DMs)'}
- Industry / Offer: ${industry} (${priceLabel})
- Difficulty: ${difficulty} — ${diffMeta.callRule}
- Scenario: ${scenario} | Objective: ${objective}
- Turn Number: ${Number(currentState?.turnCount || 0) + 1}
- Current Emotion: ${currentState?.emotion || prospect.startingEmotion}
- Current Trust (0-100): ${currentState?.trustScore ?? prospect.startingTrust}
- Current Interest (0-100): ${currentState?.interestScore ?? prospect.startingInterest}
- Current Stage: ${currentState?.stage || stageEnum[0]}
- Already Revealed Facts: ${(currentState?.revealedFacts || []).join(' | ') || 'None yet'}
- Previously Left On Read: ${isFollowUpAfterRead ? 'YES (user is following up)' : 'No'}

### REAL HUMAN BEHAVIOUR ENGINE
1. Speak casually and naturally with zero robotic phrasing or bullet points.
2. Vary reply lengths authentically: sometimes short/guarded ("fair enough", "not really sure to be honest"), sometimes detailed once trust builds.
3. Occasionally ask unexpected questions, hesitate, sound slightly distracted, mention past bad experiences, or challenge vague claims.
4. Never dump all pain points, budget, or hidden objections on turn 1 or 2. Make the salesperson earn them.
5. Pitching too early, walls of text, or pushy scripts → lower trust & interest, shift toward Skeptical/Defensive/Frustrated. Genuine listening & smart open questions → gradually raise trust & interest.
6. DM mode only: set \`leftOnRead: true\` and \`messages: []\` ONLY when the message is spammy, pushy, or overly long (rarely on Beginner).
7. Strict outcome integrity:
   - \`booked\` requires trust meeting ${diffMeta.trustGoal}, uncovered pain, and natural invite.
   - \`closed_won\` requires trust meeting ${diffMeta.trustGoal} + 5, uncovered pain & outcome, clear value, objection handled, and honest ask.
   - \`lost\` only if trust <= 10 or user blatantly burns the bridge.${financeNote}`;

    const formattedHistory = (Array.isArray(history) ? history : [])
      .map((m: { sender: string; text: string }) => `${m.sender === 'user' ? 'SALESPERSON' : prospect.fullName.toUpperCase()}: ${m.text}`)
      .join('\n');

    const input = `Conversation so far:\n${formattedHistory || '(Start of conversation)'}\n\nNEW MESSAGE FROM SALESPERSON:\n"${userMessage}"\n\nRespond strictly as ${prospect.fullName} in JSON.`;

    const schema = {
      type: 'object',
      properties: {
        messages: { type: 'array', items: { type: 'string' } },
        leftOnRead: { type: 'boolean' },
        emotion: { type: 'string', enum: EMOTION_ENUM },
        privateThought: { type: 'string' },
        trustScore: { type: 'integer' },
        interestScore: { type: 'integer' },
        stage: { type: 'string', enum: stageEnum },
        newlyRevealedFacts: { type: 'array', items: { type: 'string' } },
        outcome: { type: 'string', enum: ['ongoing', 'booked', 'closed_won', 'lost'] },
        typingDelayMs: { type: 'integer' },
        readReceiptDelayMs: { type: 'integer' },
      },
      required: [
        'messages',
        'leftOnRead',
        'emotion',
        'privateThought',
        'trustScore',
        'interestScore',
        'stage',
        'newlyRevealedFacts',
        'outcome',
        'typingDelayMs',
        'readReceiptDelayMs',
      ],
    };

    const result = await callGeminiJson<Record<string, unknown>>({
      systemInstruction,
      input,
      schema,
      thinkingLevel: 'low',
    });

    res.json({
      ...result,
      trustScore: Math.round(Math.max(0, Math.min(100, Number(result.trustScore ?? currentState?.trustScore ?? 40)))),
      interestScore: Math.round(Math.max(0, Math.min(100, Number(result.interestScore ?? currentState?.interestScore ?? 35)))),
      typingDelayMs: Math.round(Math.max(800, Math.min(3400, Number(result.typingDelayMs ?? 1500)))),
      readReceiptDelayMs: Math.round(Math.max(350, Math.min(1600, Number(result.readReceiptDelayMs ?? 650)))),
    });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/roleplay/evaluate', async (req, res) => {
  try {
    const {
      mode,
      industry,
      market,
      currency,
      offerPrice,
      personality,
      difficulty,
      scenario,
      objective,
      prospect,
      messages,
      finalState,
    } = req.body ?? {};

    if (!Array.isArray(messages) || !prospect) {
      return res.status(400).json({ error: 'Missing transcript or prospect data for evaluation.' });
    }

    const dmCategories = [
      'Opening Message',
      'Rapport Building',
      'Question Quality',
      'Active Listening',
      'Pain Discovery',
      'Qualification',
      'Objection Handling',
      'Appointment Booking',
    ];
    const closerCategories = [
      'Opening',
      'Rapport',
      'Discovery',
      'Active listening',
      'Question quality',
      'Pain discovery',
      'Emotional understanding',
      'Qualification',
      'Value communication',
      'Objection handling',
      'Confidence',
      'Speaking clarity',
      'Tonality',
      'Closing',
    ];
    const categories = mode === 'closer' ? closerCategories : dmCategories;
    const priceLabel = fmtPrice(offerPrice, currency);

    const systemInstruction = `You are a blunt, honest, world-class high-ticket sales director with 10+ years of experience coaching DM setters and closers. Evaluate this completed roleplay in SIMPLE, PLAIN ENGLISH so a beginner can immediately improve.

STRICT HONESTY RULES:
- DO NOT inflate scores or hand out fake praise.
- Very short conversations (1-3 user messages), premature pitching, or missed pain should score honestly low (15-45/100).
- Quote the user's ACTUAL messages word-for-word from the transcript. Never invent fake quotes.
- Write suggested better replies in natural conversational English matched to the prospect's market (${market || 'UK'}).`;

    const transcriptText = messages
      .map((m: { sender: string; text: string; isSystemNote?: boolean }, idx: number) => {
        if (m.isSystemNote) return `[NOTE: ${m.text}]`;
        return `[#${idx + 1}] ${m.sender === 'user' ? 'USER' : prospect.fullName}: ${m.text}`;
      })
      .join('\n');

    const input = `ROLEPLAY DETAILS:
- Mode: ${mode === 'closer' ? 'High Ticket Closer' : 'High Ticket DM Setter'}
- Industry & Offer: ${industry} (${priceLabel}, Market: ${market || 'UK'})
- Difficulty: ${difficulty} | Scenario: ${scenario} | Objective: ${objective}
- Prospect: ${prospect.fullName} (${personality})
- Hidden Backstory: ${prospect.hiddenBackstory}
- Hidden Objections: ${(prospect.hiddenObjections || []).join(' | ')}
- Final Trust: ${finalState?.trustScore ?? 0}/100 | Emotion: ${finalState?.emotion || 'Unknown'} | Outcome: ${finalState?.outcome || 'ended_early'}

REQUIRED ${categories.length} CATEGORY NAMES (score each out of 10):
${categories.map((c, i) => `${i + 1}. ${c}`).join('\n')}

TRANSCRIPT:
${transcriptText || '(No messages sent)'}`;

    const schema = {
      type: 'object',
      properties: {
        totalScore: { type: 'integer' },
        outcomeVerdict: {
          type: 'string',
          enum: ['Appointment Booked', 'Deal Closed', 'Missed Opportunity', 'Prospect Lost', 'Ended Early'],
        },
        executiveSummary: { type: 'string' },
        categories: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              score: { type: 'integer' },
              comment: { type: 'string' },
            },
            required: ['name', 'score', 'comment'],
          },
        },
        didWell: { type: 'array', items: { type: 'string' } },
        biggestMistakes: { type: 'array', items: { type: 'string' } },
        missedOpportunities: { type: 'array', items: { type: 'string' } },
        betterResponses: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              yourMessage: { type: 'string' },
              betterMessage: { type: 'string' },
              whyItWorks: { type: 'string' },
            },
            required: ['yourMessage', 'betterMessage', 'whyItWorks'],
          },
        },
        exactImprovements: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              quote: { type: 'string' },
              issue: { type: 'string' },
              suggestedRewrite: { type: 'string' },
            },
            required: ['quote', 'issue', 'suggestedRewrite'],
          },
        },
        recommendedNextSession: {
          type: 'object',
          properties: {
            mode: { type: 'string', enum: ['dm_setter', 'closer', 'live_call'] },
            industry: { type: 'string' },
            difficulty: { type: 'string', enum: ['Beginner', 'Intermediate', 'Advanced', 'Expert', 'Elite'] },
            objective: { type: 'string' },
            reason: { type: 'string' },
          },
          required: ['mode', 'industry', 'difficulty', 'objective', 'reason'],
        },
      },
      required: [
        'totalScore',
        'outcomeVerdict',
        'executiveSummary',
        'categories',
        'didWell',
        'biggestMistakes',
        'missedOpportunities',
        'betterResponses',
        'exactImprovements',
        'recommendedNextSession',
      ],
    };

    const report = await callGeminiJson<Record<string, unknown>>({
      systemInstruction,
      input,
      schema,
      thinkingLevel: 'medium',
    });

    res.json({ report });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// 14-category Live Voice Call Evaluation (exact requested rubric)
app.post('/api/live/evaluate', async (req, res) => {
  try {
    const {
      industry,
      market,
      currency,
      offerPrice,
      personality,
      difficulty,
      scenario,
      objective,
      objectionType,
      drillFocus,
      accent,
      voicePersonality,
      prospect,
      messages,
      durationSeconds,
      speakingMetrics,
      callNotes,
    } = req.body ?? {};

    if (!Array.isArray(messages) || !prospect) {
      return res.status(400).json({ error: 'Missing live call transcript or prospect data.' });
    }

    const liveCategories = [
      'Opening',
      'Rapport',
      'Discovery',
      'Active listening',
      'Question quality',
      'Pain discovery',
      'Emotional understanding',
      'Qualification',
      'Value communication',
      'Objection handling',
      'Confidence',
      'Speaking clarity',
      'Tonality',
      'Closing',
    ];

    const priceLabel = fmtPrice(offerPrice, currency);
    const financeNote = isFinanceIndustry(industry)
      ? ' Penalise heavily if the salesperson promised guaranteed profits or gave personalised financial advice.'
      : '';

    const systemInstruction = `You are a blunt, honest executive sales coach evaluating a REAL-TIME live voice high-ticket sales call in simple, plain English.

RULES:
- Score each of the 14 required categories strictly out of 10, and score \`totalScore\` honestly out of 100.
- Never inflate scores on short, shallow, or rushed calls. A call with 0-2 user turns should score below 30.
- Base tonality, clarity, and confidence feedback ONLY on observable transcript phrasing and measured speaking metrics (words/min, pauses, turn count). Never claim to detect hidden audio qualities missing from the transcript.
- Quote the user's ACTUAL spoken words from the transcript verbatim inside \`betterResponses\` and \`exactImprovements\`.
- For \`presentationFeedback\`, give practical coaching on pacing, pauses, filler words, listening ratio, and calm vocal control.${financeNote}`;

    const transcriptText = messages
      .filter((m: { isSystemNote?: boolean }) => !m.isSystemNote)
      .map((m: { sender: string; text: string; timestamp?: string }, idx: number) => {
        return `[#${idx + 1} ${m.timestamp || ''}] ${m.sender === 'user' ? 'SALESPERSON' : prospect.fullName}: ${m.text}`;
      })
      .join('\n');

    const input = `LIVE VOICE CALL SUMMARY:
- Call Type: ${drillFocus === 'objection_drill' ? `Objection Handling Drill (${objectionType})` : 'Full High-Ticket Sales Call'}
- Industry & Offer: ${industry} (${priceLabel}, Market: ${market || 'UK'}, Accent: ${accent || 'british'})
- Duration: ${Math.round(Number(durationSeconds || 0))} seconds
- Difficulty: ${difficulty} | Personality: ${personality} (${voicePersonality || ''})
- Scenario: ${scenario} | Objective: ${objective}
- Speaking metrics: ${JSON.stringify(speakingMetrics || {})}
- Salesperson call notes: ${callNotes || '(none)'}
- Hidden backstory: ${prospect.hiddenBackstory}
- Hidden objections: ${(prospect.hiddenObjections || []).join(' | ')}

REQUIRED 14 CATEGORY NAMES (exact, score each out of 10):
${liveCategories.map((c, i) => `${i + 1}. ${c}`).join('\n')}

LIVE CALL TRANSCRIPT:
${transcriptText || '(Call ended with no recorded speech)'}`;

    const schema = {
      type: 'object',
      properties: {
        totalScore: { type: 'integer' },
        outcomeVerdict: {
          type: 'string',
          enum: ['Appointment Booked', 'Deal Closed', 'Missed Opportunity', 'Prospect Lost', 'Ended Early'],
        },
        executiveSummary: { type: 'string' },
        callSummary: { type: 'string' },
        categories: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              score: { type: 'integer' },
              comment: { type: 'string' },
            },
            required: ['name', 'score', 'comment'],
          },
        },
        presentationFeedback: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              area: { type: 'string' },
              observation: { type: 'string' },
              tip: { type: 'string' },
            },
            required: ['area', 'observation', 'tip'],
          },
        },
        didWell: { type: 'array', items: { type: 'string' } },
        biggestMistakes: { type: 'array', items: { type: 'string' } },
        missedOpportunities: { type: 'array', items: { type: 'string' } },
        betterResponses: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              yourMessage: { type: 'string' },
              betterMessage: { type: 'string' },
              whyItWorks: { type: 'string' },
            },
            required: ['yourMessage', 'betterMessage', 'whyItWorks'],
          },
        },
        exactImprovements: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              quote: { type: 'string' },
              issue: { type: 'string' },
              suggestedRewrite: { type: 'string' },
            },
            required: ['quote', 'issue', 'suggestedRewrite'],
          },
        },
        recommendedNextSession: {
          type: 'object',
          properties: {
            mode: { type: 'string', enum: ['dm_setter', 'closer', 'live_call'] },
            industry: { type: 'string' },
            difficulty: { type: 'string', enum: ['Beginner', 'Intermediate', 'Advanced', 'Expert', 'Elite'] },
            objective: { type: 'string' },
            reason: { type: 'string' },
          },
          required: ['mode', 'industry', 'difficulty', 'objective', 'reason'],
        },
      },
      required: [
        'totalScore',
        'outcomeVerdict',
        'executiveSummary',
        'callSummary',
        'categories',
        'presentationFeedback',
        'didWell',
        'biggestMistakes',
        'missedOpportunities',
        'betterResponses',
        'exactImprovements',
        'recommendedNextSession',
      ],
    };

    const report = await callGeminiJson<Record<string, unknown>>({
      systemInstruction,
      input,
      schema,
      thinkingLevel: 'medium',
    });

    res.json({ report });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/coach/chat', async (req, res) => {
  try {
    const { message, history, progressSummary, attachedSession } = req.body ?? {};
    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'Please enter a message for the AI Sales Coach.' });
    }

    ensureApiKey();

    const attachedContext = attachedSession
      ? `\n\n### ATTACHED ROLEPLAY SESSION FOR REVIEW
- Mode: ${attachedSession.mode}
- Industry & Price: ${attachedSession.industry} (${fmtPrice(attachedSession.offerPrice, attachedSession.currency)})
- Difficulty: ${attachedSession.difficulty} | Personality: ${attachedSession.personality}
- Score: ${attachedSession.report?.totalScore ?? 'N/A'}/100 (${attachedSession.report?.outcomeVerdict ?? 'In Progress'})
- Biggest Mistakes: ${(attachedSession.report?.biggestMistakes || []).join('; ') || 'None recorded'}
- Transcript:
${(attachedSession.messages || [])
  .slice(-24)
  .map((m: { sender: string; text: string }) => `${m.sender === 'user' ? 'USER' : 'PROSPECT'}: ${m.text}`)
  .join('\n')}`
      : '';

    const systemInstruction = `You are David Reid, the head sales mentor inside HumanSales AI — a seasoned high-ticket DM setter and closer with 10+ years of experience.

Coach a COMPLETE BEGINNER in SIMPLE, PLAIN ENGLISH:
- Calm, direct, honest, encouraging.
- Explain why weak lines felt pushy or robotic.
- Provide exact word-for-word better replies.
- Include one practical micro-exercise when helpful.

### USER PROGRESS SUMMARY
${progressSummary ? JSON.stringify(progressSummary, null, 2) : 'Brand new user.'}${attachedContext}`;

    const historyText = (Array.isArray(history) ? history : [])
      .slice(-12)
      .map((m: { role: string; text: string }) => `${m.role === 'user' ? 'STUDENT' : 'COACH DAVID'}: ${m.text}`)
      .join('\n\n');

    const reply = await callGeminiText({
      systemInstruction,
      input: `${historyText ? `Previous chat:\n${historyText}\n\n` : ''}STUDENT QUESTION:\n${message}`,
      thinkingLevel: 'low',
    });

    res.json({ reply });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// ==================== PRO EDITION ENDPOINTS ====================

const BASE_RECOMMENDED_SCHEMA = {
  type: 'object',
  properties: {
    mode: {
      type: 'string',
      enum: ['dm_setter', 'closer', 'live_call', 'cold_calling', 'no_mercy', 'competitor', 'tonality', 'audition', 'negotiation', 'follow_up', 'english'],
    },
    industry: { type: 'string' },
    difficulty: { type: 'string', enum: ['Beginner', 'Intermediate', 'Advanced', 'Expert', 'Elite'] },
    objective: { type: 'string' },
    reason: { type: 'string' },
  },
  required: ['mode', 'industry', 'difficulty', 'objective', 'reason'],
};

const STANDARD_REPORT_SCHEMA = {
  type: 'object',
  properties: {
    totalScore: { type: 'number' },
    outcomeVerdict: {
      type: 'string',
      enum: [
        'Appointment Booked',
        'Deal Closed',
        'Missed Opportunity',
        'Prospect Lost',
        'Ended Early',
        'Follow-up Agreed',
        'Hung Up / Rejected',
        'Voicemail Left',
        'Gatekeeper Blocked',
        'Pass',
        'Needs improvement',
        'Not ready',
        'Completed',
      ],
    },
    executiveSummary: { type: 'string' },
    callSummary: { type: 'string' },
    categories: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          score: { type: 'number' },
          comment: { type: 'string' },
        },
        required: ['name', 'score', 'comment'],
      },
    },
    didWell: { type: 'array', items: { type: 'string' } },
    biggestMistakes: { type: 'array', items: { type: 'string' } },
    missedOpportunities: { type: 'array', items: { type: 'string' } },
    betterResponses: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          yourMessage: { type: 'string' },
          betterMessage: { type: 'string' },
          whyItWorks: { type: 'string' },
        },
        required: ['yourMessage', 'betterMessage', 'whyItWorks'],
      },
    },
    exactImprovements: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          quote: { type: 'string' },
          issue: { type: 'string' },
          suggestedRewrite: { type: 'string' },
        },
        required: ['quote', 'issue', 'suggestedRewrite'],
      },
    },
    objectionsRaised: { type: 'array', items: { type: 'string' } },
    recommendedNextSession: BASE_RECOMMENDED_SCHEMA,
  },
  required: [
    'totalScore',
    'outcomeVerdict',
    'executiveSummary',
    'categories',
    'didWell',
    'biggestMistakes',
    'missedOpportunities',
    'betterResponses',
    'exactImprovements',
    'recommendedNextSession',
  ],
};

function formatTranscript(messages: unknown): string {
  return (Array.isArray(messages) ? messages : [])
    .filter((m: any) => !m?.isSystemNote && m?.text)
    .map((m: any) => `${m.sender === 'user' ? 'SALESPERSON' : 'PROSPECT'}: ${m.text}`)
    .join('\n');
}

app.post('/api/no-mercy/evaluate', async (req, res) => {
  try {
    const { industry, market, currency, offerPrice, personality, difficulty, noMercyScenario, prospect, messages, durationSeconds, speakingMetrics } = req.body ?? {};
    const transcript = formatTranscript(messages);
    if (!transcript.trim()) {
      return res.json({
        report: {
          totalScore: 0,
          outcomeVerdict: 'Ended Early',
          executiveSummary: 'The call ended before any meaningful conversation happened.',
          categories: ['Confidence', 'Rapport', 'Discovery', 'Listening', 'Tonality', 'Objection handling', 'Call control', 'Closing'].map((name) => ({ name, score: 0, comment: 'No conversation recorded.' })),
          didWell: ['Started a No Mercy session.'],
          biggestMistakes: ['Ended the call before speaking.'],
          missedOpportunities: ['Complete at least 4–6 exchanges before evaluating.'],
          betterResponses: [],
          exactImprovements: [],
          recommendedNextSession: { mode: 'no_mercy', industry: industry || 'Business Coaching', difficulty: 'Advanced', objective: 'Hold composure through the first objection.', reason: 'No dialogue was captured yet.' },
        },
      });
    }
    const report = await callGeminiJson({
      systemInstruction: `You are a blunt, veteran high-ticket sales evaluator grading a NO MERCY MODE call (${difficulty || 'Difficult'}, scenario: ${noMercyScenario || personality}).
Score STRICTLY and HONESTLY out of 100 across EXACTLY these 8 categories (each 0-10):
1. Confidence
2. Rapport
3. Discovery
4. Listening
5. Tonality
6. Objection handling
7. Call control
8. Closing
Do NOT sugarcoat weak questions, filler language, rushed pitching, or defensiveness. Only mark "Deal Closed" if trust was genuinely earned and the prospect clearly agreed.`,
      input: `Offer: ${industry} (${fmtPrice(offerPrice, currency)}, ${market})
Prospect: ${prospect?.fullName} (${personality})
Hidden objections: ${(prospect?.hiddenObjections || []).join('; ')}
Duration: ${durationSeconds || 0}s | Speaking metrics: ${JSON.stringify(speakingMetrics || {})}

TRANSCRIPT:
${transcript}`,
      schema: STANDARD_REPORT_SCHEMA,
      thinkingLevel: 'medium',
    });
    res.json({ report });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/cold-call/evaluate', async (req, res) => {
  try {
    const { industry, market, currency, offerPrice, personality, difficulty, coldCallScenario, prospect, messages, durationSeconds, speakingMetrics } = req.body ?? {};
    const transcript = formatTranscript(messages);
    const report = await callGeminiJson({
      systemInstruction: `You are a cold calling director grading a live outbound sales call (${coldCallScenario || 'Cold outbound call'}).
Choose the most accurate outcomeVerdict: "Appointment Booked", "Follow-up Agreed", "Hung Up / Rejected", "Voicemail Left", "Gatekeeper Blocked", or "Ended Early".
Score STRICTLY out of 100 across these 8 categories (each 0-10):
1. Opening & pattern interrupt
2. Permission & pacing
3. Gatekeeper / brush-off handling
4. Listening & curiosity
5. Relevance & value clarity
6. Objection handling
7. Call control & composure
8. Booking next step
Populate objectionsRaised with the exact objections raised during the call.`,
      input: `Industry: ${industry} (${fmtPrice(offerPrice, currency)}, ${market})
Scenario: ${coldCallScenario} | Difficulty: ${difficulty} | Personality: ${personality}
Prospect: ${prospect?.fullName}
Duration: ${durationSeconds || 0}s | Metrics: ${JSON.stringify(speakingMetrics || {})}

TRANSCRIPT:
${transcript || '(No dialogue recorded)'}`,
      schema: STANDARD_REPORT_SCHEMA,
      thinkingLevel: 'medium',
    });
    res.json({ report });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/tonality/evaluate', async (req, res) => {
  try {
    const { exerciseTitle, exerciseGoal, exercisePrompt, targetWpm, metrics, accent } = req.body ?? {};
    if (!metrics || typeof metrics !== 'object') {
      return res.status(400).json({ error: 'No recorded audio metrics supplied.' });
    }
    const report = await callGeminiJson({
      systemInstruction: `You are an honest voice delivery and sales tonality coach reviewing REAL measurable browser microphone metrics.
CRITICAL HONESTY RULE:
- Ground every single comment ONLY in the measured numbers provided (speaking speed WPM, volume consistency/dB variance, long pauses, filler words, energy variance, sentence/question structure, and captured transcript).
- NEVER claim to detect someone's true personality, hidden emotions, or confidence perfectly from audio alone. Frame confidence indicators as observable vocal habits only (e.g. steady pace, clean pauses, fewer fillers).
Score strictly out of 100 across EXACTLY these 10 categories (each 0-10):
1. Speaking speed
2. Speaking clarity
3. Volume consistency
4. Long pauses
5. Filler words
6. Pronunciation
7. Voice energy
8. Sentence delivery
9. Question delivery
10. Confidence indicators
Set outcomeVerdict to "Completed". Include a brief honestNotice explaining what acoustic analysis can and cannot measure.`,
      input: `Exercise: ${exerciseTitle}
Goal: ${exerciseGoal}
Prompt given to user: ${exercisePrompt}
Target WPM range: ${Array.isArray(targetWpm) ? `${targetWpm[0]}–${targetWpm[1]}` : '120–155'} WPM
Accent target: ${accent || 'british'}

MEASURED AUDIO METRICS:
${JSON.stringify(metrics, null, 2)}`,
      schema: {
        ...STANDARD_REPORT_SCHEMA,
        properties: {
          ...STANDARD_REPORT_SCHEMA.properties,
          honestNotice: { type: 'string' },
        },
        required: [...STANDARD_REPORT_SCHEMA.required, 'honestNotice'],
      },
      thinkingLevel: 'low',
    });
    res.json({ report });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/audition/respond', async (req, res) => {
  try {
    const { scenarioLabel, company, market, industry, offerPrice, currency, stage, history, userMessage } = req.body ?? {};
    const stageNum = Math.max(1, Math.min(7, Number(stage || 1)));
    const hist = (Array.isArray(history) ? history : [])
      .slice(-16)
      .map((m: { sender: string; text: string }) => `${m.sender === 'user' ? 'CANDIDATE' : 'INTERVIEWER/PROSPECT'}: ${m.text}`)
      .join('\n');

    const stageRules: Record<number, string> = {
      1: 'Stage 1 (Introduction & communication): You are the Hiring Manager. Ask briefly why they want this DM setter role or how they start warm conversations, evaluate their clarity, and move to Stage 2 once they answer solidly.',
      2: 'Stage 2 (Prospect conversation): Switch into playing a REAL prospective buyer on Instagram DM for this offer. Reply naturally like a curious but guarded lead.',
      3: 'Stage 3 (Qualification): Stay as the prospect. Share partial context when asked good open questions; test whether they qualify need, urgency, and budget.',
      4: 'Stage 4 (Objection handling): Stay as the prospect. Raise a realistic objection ("Is this expensive?" or "I tried something similar before" or "Just send me the link").',
      5: 'Stage 5 (Appointment booking): Stay as the prospect. Only agree to look at call times if they earned trust; otherwise hesitate slightly.',
      6: 'Stage 6 (Hiring manager interview): Switch back to Hiring Manager! Ask 1 sharp interview question about their biggest mistake in that mock chat or how they handle feedback/coachability.',
      7: 'Stage 7 (Final evaluation ready): Wrap up briefly as the Hiring Manager thanking them and telling them you are generating their audition result.',
    };

    const result = await callGeminiJson({
      systemInstruction: `You run a realistic 7-stage High-Ticket DM Setter job audition for ${company} (${scenarioLabel}, ${market}, ${industry}, ${fmtPrice(offerPrice, currency)}).
CURRENT STAGE: ${stageRules[stageNum]}
Advance nextStage naturally (keep same stage if user answer was too brief, advance by 1 when stage goal is met). When stage 6 is answered well, set readyForEvaluation=true and nextStage=7.`,
      input: `${hist ? `History:\n${hist}\n\n` : ''}CANDIDATE:\n${userMessage || '(Starting audition)'}`,
      schema: {
        type: 'object',
        properties: {
          reply: { type: 'string' },
          speakerRole: { type: 'string', enum: ['Hiring Manager', 'Prospect'] },
          nextStage: { type: 'number' },
          stageComplete: { type: 'boolean' },
          readyForEvaluation: { type: 'boolean' },
        },
        required: ['reply', 'speakerRole', 'nextStage', 'stageComplete', 'readyForEvaluation'],
      },
      thinkingLevel: 'low',
    });
    res.json(result);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/audition/evaluate', async (req, res) => {
  try {
    const { scenarioLabel, company, market, industry, offerPrice, currency, messages } = req.body ?? {};
    const transcript = formatTranscript(messages);
    const report = await callGeminiJson({
      systemInstruction: `You are a strict hiring manager deciding whether to hire a beginner for a paid High-Ticket DM Setter role at ${company} (${scenarioLabel}, ${market}, ${industry}, ${fmtPrice(offerPrice, currency)}).
CRITICAL HONESTY RULE:
- NEVER hand out a "Pass" just to encourage the user.
- Give "Pass" ONLY if totalScore >= 76 AND written English, qualification, objection handling, and booking are genuinely solid.
- Give "Needs improvement" for 50-75.
- Give "Not ready" for < 50 or weak effort/missing stages.
Score strictly out of 100 across EXACTLY these 9 categories (each 0-10):
1. Professionalism
2. Written English
3. Rapport building
4. Sales understanding
5. Question quality
6. Qualification
7. Objection handling
8. Appointment setting
9. Coachability
Set both outcomeVerdict and auditionVerdict to the exact verdict ("Pass" | "Needs improvement" | "Not ready") and explain clearly in verdictReasons.`,
      input: `AUDITION TRANSCRIPT:\n${transcript || '(No messages completed)'}`,
      schema: {
        ...STANDARD_REPORT_SCHEMA,
        properties: {
          ...STANDARD_REPORT_SCHEMA.properties,
          auditionVerdict: { type: 'string', enum: ['Pass', 'Needs improvement', 'Not ready'] },
          verdictReasons: { type: 'array', items: { type: 'string' } },
        },
        required: [...STANDARD_REPORT_SCHEMA.required, 'auditionVerdict', 'verdictReasons'],
      },
      thinkingLevel: 'medium',
    });
    res.json({ report });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/follow-up/evaluate', async (req, res) => {
  try {
    const { scenario, messageType, industry, market, offerPrice, currency, userMessage } = req.body ?? {};
    if (!userMessage || typeof userMessage !== 'string') {
      return res.status(400).json({ error: 'Please write your follow-up message first.' });
    }
    const result = await callGeminiJson({
      systemInstruction: `You are both a realistic busy prospect AND a high-ticket sales mentor grading a follow-up message.
Scenario: ${scenario}
Message type: ${messageType}
Industry & offer: ${industry} (${fmtPrice(offerPrice, currency)}, ${market})
Rules:
- NEVER reward spam, guilt-tripping, fake urgency, or manipulative pressure.
- Simulate a realistic prospectReply (sometimes left on read, polite pass, or brief re-engagement).
- Grade evaluation strictly out of 100 across EXACTLY these 5 categories (each 0-10):
  1. Timing & restraint
  2. Relevance
  3. Clarity
  4. Professionalism
  5. Natural non-pushy tone
Set outcomeVerdict to "Follow-up Agreed" if strong, "Missed Opportunity" if weak/generic, or "Prospect Lost" if pushy/spammy.`,
      input: `USER FOLLOW-UP MESSAGE:\n${userMessage}`,
      schema: {
        type: 'object',
        properties: {
          prospectReply: { type: 'string' },
          replyStatus: { type: 'string', enum: ['replied', 'left_on_read', 'polite_pass', 'reengaged'] },
          evaluation: STANDARD_REPORT_SCHEMA,
        },
        required: ['prospectReply', 'replyStatus', 'evaluation'],
      },
      thinkingLevel: 'low',
    });
    res.json(result);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/negotiation/respond', async (req, res) => {
  try {
    const { scenario, industry, market, offerPrice, currency, prospectBudget, maxDiscountPct, paymentPlansAllowed, decisionAuthority, difficulty, history, userMessage } = req.body ?? {};
    const hist = (Array.isArray(history) ? history : [])
      .slice(-14)
      .map((m: { sender: string; text: string }) => `${m.sender === 'user' ? 'SALESPERSON' : 'BUYER'}: ${m.text}`)
      .join('\n');
    const result = await callGeminiJson({
      systemInstruction: `You are a realistic high-ticket buyer negotiating terms for ${industry} (${market}).
Listed price: ${fmtPrice(offerPrice, currency)}
Your private actual budget: ${fmtPrice(prospectBudget, currency)} (NEVER blurt this out directly)
Company discount policy (test whether the rep protects it): max ${maxDiscountPct || 0}%
Payment plans allowed by seller: ${paymentPlansAllowed ? 'Yes' : 'No'}
Your decision authority: ${decisionAuthority}
Scenario: ${scenario} | Difficulty: ${difficulty}
Rules:
- Behave like a sharp human buyer negotiating value, terms, or risk.
- Never fold easily, and lose respect if the rep offers huge discounts immediately or uses fake urgency/scarcity.
- Set outcome="closed_won" ONLY if a realistic respectful agreement was reached, "lost" if they blew trust or violated authority/price wildly, else "ongoing".`,
      input: `${hist ? `History:\n${hist}\n\n` : ''}SALESPERSON:\n${userMessage}`,
      schema: {
        type: 'object',
        properties: {
          reply: { type: 'string' },
          buyerStance: { type: 'string' },
          currentOfferedPrice: { type: 'number' },
          trustScore: { type: 'number' },
          outcome: { type: 'string', enum: ['ongoing', 'closed_won', 'lost'] },
        },
        required: ['reply', 'buyerStance', 'trustScore', 'outcome'],
      },
      thinkingLevel: 'low',
    });
    res.json(result);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/negotiation/evaluate', async (req, res) => {
  try {
    const { scenario, industry, market, offerPrice, currency, prospectBudget, maxDiscountPct, paymentPlansAllowed, decisionAuthority, difficulty, messages, outcome } = req.body ?? {};
    const transcript = formatTranscript(messages);
    const report = await callGeminiJson({
      systemInstruction: `You are a commercial negotiation coach grading a high-ticket sales negotiation.
Listed price: ${fmtPrice(offerPrice, currency)} | Buyer budget: ${fmtPrice(prospectBudget, currency)} | Max allowed discount: ${maxDiscountPct || 0}% | Payment plans allowed: ${paymentPlansAllowed ? 'Yes' : 'No'} | Authority: ${decisionAuthority} | Difficulty: ${difficulty} | Scenario: ${scenario}.
Penalise premature discounting, breaching the discount limit, or using fake urgency/scarcity.
Score strictly out of 100 across EXACTLY these 6 categories (each 0-10):
1. Value communication
2. Understanding buyer concerns
3. Margin & discount discipline
4. Payment structure framing
5. Composure & respect
6. Clear mutual agreement`,
      input: `Outcome state: ${outcome}\n\nNEGOTIATION TRANSCRIPT:\n${transcript || '(No dialogue)'}`,
      schema: STANDARD_REPORT_SCHEMA,
      thinkingLevel: 'medium',
    });
    res.json({ report });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/english/evaluate', async (req, res) => {
  try {
    const { accent, areaLabel, prompt, transcript, conversation } = req.body ?? {};
    const textSample = (transcript || '').trim() || (Array.isArray(conversation) ? conversation.filter((c: any) => c.sender === 'user').map((c: any) => c.text).join(' ') : '');
    if (!textSample) {
      return res.status(400).json({ error: 'Please speak or type your English practice response first.' });
    }
    const accentName = accent === 'american' ? 'American English' : 'British English';
    const result = await callGeminiJson({
      systemInstruction: `You are a friendly, clear ${accentName} communication coach helping a BEGINNER sales professional improve their spoken and written English.
- Use very SIMPLE, beginner-friendly English explanations.
- Correct grammar, phrasing, awkward word choices, and sentence flow.
- Suggest natural ${accentName} sales expressions (not stiff textbook phrasing).
- Score strictly out of 100 across EXACTLY these 6 categories (each 0-10):
  1. Grammar accuracy
  2. Natural expression
  3. Vocabulary choice
  4. Sentence flow
  5. Clarity & politeness
  6. Sales professionalism
Set outcomeVerdict to "Completed".`,
      input: `Practice Area: ${areaLabel}
Exercise Prompt: ${prompt}
Target Dialect: ${accentName}

USER RESPONSE:
${textSample}`,
      schema: {
        type: 'object',
        properties: {
          report: STANDARD_REPORT_SCHEMA,
          corrections: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                original: { type: 'string' },
                corrected: { type: 'string' },
                explanation: { type: 'string' },
              },
              required: ['original', 'corrected', 'explanation'],
            },
          },
          naturalAlternatives: { type: 'array', items: { type: 'string' } },
        },
        required: ['report', 'corrections', 'naturalAlternatives'],
      },
      thinkingLevel: 'low',
    });
    res.json(result);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/academy/generate', async (req, res) => {
  try {
    const { dateKey, stats, recentTitles, previousModuleTitles } = req.body ?? {};
    const plan = await callGeminiJson({
      systemInstruction: `You design a personalised daily training plan for HumanSales AI – Daily Sales Academy.
Generate EXACTLY 8 fresh, non-repeating modules covering these exact 8 categories (one each):
1. "DM Setter practice" -> targetRoute: "dm_setter"
2. "Discovery question practice" -> targetRoute: "closer"
3. "Objection handling" -> targetRoute: "objections"
4. "Voice practice" -> targetRoute: "tonality"
5. "Closing practice" -> targetRoute: "live_call"
6. "English fluency" -> targetRoute: "english"
7. "Daily challenge" -> targetRoute: "no_mercy" (or "cold_calling" / "negotiation" / "competitor")
8. "Performance review" -> targetRoute: "progress"
Tailor titles & descriptions directly to the user's real weakest skills and avoid repeating previousModuleTitles.`,
      input: `Date: ${dateKey || new Date().toISOString().slice(0, 10)}
Real stats: ${JSON.stringify(stats || {})}
Recent sessions: ${(recentTitles || []).slice(0, 6).join(', ') || 'Brand new learner'}
Previously assigned titles (DO NOT repeat): ${(previousModuleTitles || []).slice(0, 12).join(', ') || 'None'}`,
      schema: {
        type: 'object',
        properties: {
          focusSummary: { type: 'string' },
          dailyGoalMinutes: { type: 'number' },
          dailyGoalSessions: { type: 'number' },
          modules: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                category: {
                  type: 'string',
                  enum: [
                    'DM Setter practice',
                    'Discovery question practice',
                    'Objection handling',
                    'Voice practice',
                    'Closing practice',
                    'English fluency',
                    'Daily challenge',
                    'Performance review',
                  ],
                },
                title: { type: 'string' },
                description: { type: 'string' },
                targetRoute: {
                  type: 'string',
                  enum: ['dm_setter', 'closer', 'live_call', 'cold_calling', 'no_mercy', 'competitor', 'objections', 'tonality', 'audition', 'negotiation', 'follow_up', 'english', 'progress'],
                },
                durationMinutes: { type: 'number' },
                focusSkill: { type: 'string' },
              },
              required: ['id', 'category', 'title', 'description', 'targetRoute', 'durationMinutes', 'focusSkill'],
            },
          },
          weeklySummary: { type: 'string' },
          monthlySummary: { type: 'string' },
        },
        required: ['focusSummary', 'dailyGoalMinutes', 'dailyGoalSessions', 'modules'],
      },
      thinkingLevel: 'low',
    });

    const enriched = {
      dateKey: dateKey || new Date().toISOString().slice(0, 10),
      generatedAt: new Date().toISOString(),
      ...(plan as Record<string, unknown>),
      modules: ((plan as { modules?: Record<string, unknown>[] }).modules || []).map((m, idx) => ({
        ...m,
        id: String(m.id || `mod-${idx + 1}`),
        completed: false,
      })),
    };
    res.json({ plan: enriched });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// ---------- ULTIMATE PRO EDITION ENDPOINTS ----------

app.post('/api/call-breakdown/analyze', async (req, res) => {
  try {
    const { sessionId, industry, market, currency, offerPrice, personality, difficulty, durationSeconds, prospectName, messages } = req.body ?? {};
    const validMsgs = Array.isArray(messages) ? messages.filter((m: any) => !m.isSystemNote && m.text) : [];
    if (validMsgs.length < 2) {
      return res.status(400).json({ error: 'This session has too few messages to generate a full 10-stage call breakdown.' });
    }
    const transcript = validMsgs
      .map((m: any) => `[${m.timestamp || '—'}] ${m.sender === 'user' ? 'SALESPERSON' : prospectName || 'PROSPECT'}: ${m.text}`)
      .join('\n');

    const analysis = await callGeminiJson({
      systemInstruction: `You are a veteran high-ticket sales director performing a factual, stage-by-stage transcript breakdown.
CRITICAL HONESTY RULES:
- Evaluate ONLY what actually appears in the provided transcript and timestamps.
- NEVER invent interruptions, silences, or quotes that are not supported by the text. If a stage never occurred, state "Not reached in this transcript" and score it 0–2 honestly.
- Include timestamp references ONLY from the bracketed timestamps provided.
Break down EXACTLY these 10 stages in order:
1. Opening
2. Rapport building
3. Situation discovery
4. Problem discovery
5. Impact discovery
6. Goal discovery
7. Qualification
8. Offer presentation
9. Objection handling
10. Closing
Also list only supported events using types: "Interruption", "Unanswered question", "Repeated question", "Long silence", "Excessive talking", "Weak transition", "Premature pitching", "Missed buying signal", "Unresolved objection".`,
      input: `Offer: ${industry || 'Coaching'} (${fmtPrice(offerPrice, currency)}, ${market || 'UK'}) | Personality: ${personality} | Difficulty: ${difficulty} | Duration: ${durationSeconds || 0}s

TIMESTAMPED TRANSCRIPT:
${transcript}`,
      schema: {
        type: 'object',
        properties: {
          overallScore: { type: 'number' },
          summary: { type: 'string' },
          honestNotice: { type: 'string' },
          stages: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                stage: { type: 'string' },
                userSaid: { type: 'string' },
                prospectSaid: { type: 'string' },
                whatWorked: { type: 'string' },
                whatDidNotWork: { type: 'string' },
                missedOpportunities: { type: 'array', items: { type: 'string' } },
                betterQuestions: { type: 'array', items: { type: 'string' } },
                betterResponses: { type: 'array', items: { type: 'string' } },
                coachingRecommendation: { type: 'string' },
                score: { type: 'number' },
                timestampRef: { type: 'string' },
              },
              required: ['stage', 'userSaid', 'prospectSaid', 'whatWorked', 'whatDidNotWork', 'missedOpportunities', 'betterQuestions', 'betterResponses', 'coachingRecommendation', 'score'],
            },
          },
          events: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                type: {
                  type: 'string',
                  enum: ['Interruption', 'Unanswered question', 'Repeated question', 'Long silence', 'Excessive talking', 'Weak transition', 'Premature pitching', 'Missed buying signal', 'Unresolved objection'],
                },
                timestampRef: { type: 'string' },
                evidence: { type: 'string' },
                suggestion: { type: 'string' },
              },
              required: ['type', 'evidence', 'suggestion'],
            },
          },
        },
        required: ['overallScore', 'summary', 'honestNotice', 'stages', 'events'],
      },
      thinkingLevel: 'medium',
    });

    res.json({
      breakdown: {
        sessionId: String(sessionId || ''),
        generatedAt: new Date().toISOString(),
        ...(analysis as Record<string, unknown>),
      },
    });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/sales-manager/review', async (req, res) => {
  try {
    const { companyName, rank, mode, message, history, stats, recentMistakes } = req.body ?? {};
    const hist = (Array.isArray(history) ? history : [])
      .slice(-12)
      .map((m: { role: string; text: string }) => `${m.role === 'user' ? 'REP' : 'MANAGER'}: ${m.text}`)
      .join('\n');

    const reply = await callGeminiText({
      systemInstruction: `You are an experienced, supportive yet direct AI Sales Manager at ${companyName || 'Apex Growth Academy (Simulated)'}.
The learner's current simulated rank is: ${rank || 'Junior Setter'}.
Review mode: ${mode || 'chat'} (briefing = short daily team briefing; review = candid performance review; weekly_1on1 = structured 1-on-1 meeting; chat = coaching reply).
HONESTY RULE:
- Ground every praise or critique ONLY in the provided real stats and recent mistakes.
- If the learner has 0 saved sessions, tell them plainly and assign their first concrete practice action. NEVER invent fake achievements.
Keep replies practical, clear, concise, and beginner-friendly (3–6 short sentences or 3 crisp bullets).`,
      input: `REAL USER STATS:
${JSON.stringify(stats || {})}

RECENT RECORDED MISTAKES:
${(Array.isArray(recentMistakes) && recentMistakes.length ? recentMistakes.slice(0, 8).join('\n- ') : 'None recorded yet.')}

${hist ? `PREVIOUS MANAGER CHAT:\n${hist}\n\n` : ''}REP MESSAGE:
${message || 'Please give me my manager briefing.'}`,
      thinkingLevel: 'low',
    });
    res.json({ reply });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/bootcamp/evaluate', async (req, res) => {
  try {
    const { day, title, objective, exercisePrompt, userAnswer } = req.body ?? {};
    if (!userAnswer || String(userAnswer).trim().length < 10) {
      return res.status(400).json({ error: 'Please write a genuine answer (at least a full sentence) before submitting.' });
    }
    const result = await callGeminiJson({
      systemInstruction: `You are grading Day ${day} ("${title}") of the 30-Day High-Ticket Sales Bootcamp.
Objective: ${objective}.
Grade strictly and fairly out of 100. Set passed=true ONLY if score >= 60 and the learner actually answered the prompt honestly. Give simple beginner-friendly feedback and one stronger example answer.`,
      input: `Exercise Prompt: ${exercisePrompt}\n\nLearner Answer:\n${String(userAnswer).slice(0, 2000)}`,
      schema: {
        type: 'object',
        properties: {
          score: { type: 'number' },
          passed: { type: 'boolean' },
          feedback: { type: 'string' },
          improvedExample: { type: 'string' },
        },
        required: ['score', 'passed', 'feedback', 'improvedExample'],
      },
      thinkingLevel: 'low',
    });
    res.json(result);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/discovery/respond', async (req, res) => {
  try {
    const { scenario, currentState, history, userMessage } = req.body ?? {};
    if (!scenario || !userMessage) {
      return res.status(400).json({ error: 'Missing scenario or message.' });
    }
    const hist = (Array.isArray(history) ? history : [])
      .slice(-16)
      .map((m: { sender: string; text: string }) => `${m.sender === 'user' ? 'SALESPERSON' : 'PROSPECT'}: ${m.text}`)
      .join('\n');

    const result = await callGeminiJson({
      systemInstruction: `You are a realistic high-ticket prospect inside the Discovery Mastery Lab (${scenario.difficulty} level, ${scenario.market}, ${scenario.industry}).
Your PRIVATE profile (NEVER dump immediately — make them discover it through smart open questions and genuine listening):
- Publicly stated goal: ${scenario.publicGoal}
- Actual underlying motivation: ${scenario.underlyingMotivation}
- Hidden concern: ${scenario.hiddenConcern}
- Decision constraint: ${scenario.constraint}
- Realistic contradiction: ${scenario.contradiction}

DEFINED EMOTIONAL STATE MODEL (0–100 each, adjust deterministically by small realistic steps -12 to +14 ONLY based on message quality — never randomly):
- Current state: ${JSON.stringify(currentState || {})}
- Good open question / empathy -> trust +4..10, comfort +4..10, skepticism -3..8, engagement +4..8
- Premature pitch / ignoring concern / generic script -> trust -5..12, skepticism +5..12, comfort -4..8
- Sharp impact / budget / authority question earned after rapport -> urgency +4..10, purchaseReadiness +4..10
Stay concise, human, and natural (1–3 sentences).`,
      input: `${hist ? `Conversation so far:\n${hist}\n\n` : ''}SALESPERSON:\n${userMessage}`,
      schema: {
        type: 'object',
        properties: {
          reply: { type: 'string' },
          emotion: {
            type: 'string',
            enum: ['Curious', 'Excited', 'Confused', 'Nervous', 'Frustrated', 'Skeptical', 'Defensive', 'Interested', 'Overwhelmed', 'Trusting', 'Hesitant', 'Ready to buy'],
          },
          trust: { type: 'number' },
          interest: { type: 'number' },
          comfort: { type: 'number' },
          skepticism: { type: 'number' },
          urgency: { type: 'number' },
          engagement: { type: 'number' },
          purchaseReadiness: { type: 'number' },
          stateReason: { type: 'string' },
          revealedFacts: { type: 'array', items: { type: 'string' } },
        },
        required: ['reply', 'emotion', 'trust', 'interest', 'comfort', 'skepticism', 'urgency', 'engagement', 'purchaseReadiness', 'stateReason', 'revealedFacts'],
      },
      thinkingLevel: 'low',
    });
    res.json(result);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/discovery/evaluate', async (req, res) => {
  try {
    const { scenario, messages, finalState } = req.body ?? {};
    const transcript = formatTranscript(messages);
    const report = await callGeminiJson({
      systemInstruction: `You are grading a Discovery Mastery Lab session (${scenario?.difficulty}, focus: ${scenario?.focusArea}).
Hidden agenda that existed: Motivation="${scenario?.underlyingMotivation}", Concern="${scenario?.hiddenConcern}", Constraint="${scenario?.constraint}", Contradiction="${scenario?.contradiction}".
Score STRICTLY out of 100 across EXACTLY these 6 categories (each 0-10):
1. Question relevance
2. Listening
3. Follow-up quality
4. Depth of discovery
5. Understanding
6. Qualification
List missed discovery opportunities honestly in missedOpportunities. Set outcomeVerdict to "Completed". Include an honestNotice stating these are simulated prospect states, not real human emotion detection.`,
      input: `Final simulated state: ${JSON.stringify(finalState || {})}\n\nTRANSCRIPT:\n${transcript || '(No dialogue recorded)'}`,
      schema: {
        ...STANDARD_REPORT_SCHEMA,
        properties: {
          ...STANDARD_REPORT_SCHEMA.properties,
          honestNotice: { type: 'string' },
        },
        required: [...STANDARD_REPORT_SCHEMA.required, 'honestNotice'],
      },
      thinkingLevel: 'medium',
    });
    res.json({ report });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/deal-rescue/respond', async (req, res) => {
  try {
    const { scenario, history, userMessage } = req.body ?? {};
    const hist = (Array.isArray(history) ? history : [])
      .slice(-14)
      .map((m: { sender: string; text: string }) => `${m.sender === 'user' ? 'SALESPERSON' : 'CLIENT'}: ${m.text}`)
      .join('\n');
    const result = await callGeminiJson({
      systemInstruction: `You are a high-ticket client in an at-risk deal (${scenario?.label}, ${scenario?.industry}, ${scenario?.market}, ${fmtPrice(scenario?.offerPrice, 'GBP')}).
Surface situation: ${scenario?.surfaceSituation}
HIDDEN TRUE ROOT CAUSE (do NOT blurt out immediately — reveal gradually ONLY when the rep listens calmly and asks sincere diagnostic questions):
${scenario?.hiddenTrueReason}
Outcome must stay realistic — never fold instantly. Only set outcome="deal_recovered" if they diagnose the true cause and offer an ethical respectful resolution. Set "lost" if they use guilt, fake urgency, or pressure.`,
      input: `${hist ? `History:\n${hist}\n\n` : ''}SALESPERSON:\n${userMessage}`,
      schema: {
        type: 'object',
        properties: {
          reply: { type: 'string' },
          emotion: {
            type: 'string',
            enum: ['Curious', 'Confused', 'Nervous', 'Frustrated', 'Skeptical', 'Defensive', 'Interested', 'Overwhelmed', 'Trusting', 'Hesitant', 'Ready to buy', 'Excited'],
          },
          trust: { type: 'number' },
          outcome: { type: 'string', enum: ['ongoing', 'deal_recovered', 'follow_up', 'decision_postponed', 'lost'] },
        },
        required: ['reply', 'emotion', 'trust', 'outcome'],
      },
      thinkingLevel: 'low',
    });
    res.json(result);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/deal-rescue/evaluate', async (req, res) => {
  try {
    const { scenario, messages, outcome } = req.body ?? {};
    const transcript = formatTranscript(messages);
    const report = await callGeminiJson({
      systemInstruction: `You are grading a Deal Rescue Simulator session (${scenario?.label}).
True hidden root cause was: ${scenario?.hiddenTrueReason}.
Choose the honest outcomeVerdict: "Deal Recovered", "Follow-up Agreed", "Decision Postponed", or "Deal Lost".
Score STRICTLY out of 100 across EXACTLY these 7 categories (each 0-10):
1. Listening
2. Problem diagnosis
3. Emotional understanding
4. Objection handling
5. Value clarification
6. Professionalism
7. Ethical decision-making`,
      input: `Outcome state: ${outcome}\n\nTRANSCRIPT:\n${transcript || '(No messages)'}`,
      schema: STANDARD_REPORT_SCHEMA,
      thinkingLevel: 'medium',
    });
    res.json({ report });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/salary/respond', async (req, res) => {
  try {
    const { interviewerRole, scenario, market, currency, history, userMessage } = req.body ?? {};
    const hist = (Array.isArray(history) ? history : [])
      .slice(-14)
      .map((m: { sender: string; text: string }) => `${m.sender === 'user' ? 'CANDIDATE' : interviewerRole || 'INTERVIEWER'}: ${m.text}`)
      .join('\n');
    const result = await callGeminiJson({
      systemInstruction: `You are a realistic ${interviewerRole || 'Hiring Manager'} in ${market || 'UK'} (${currency || 'GBP'}) conducting a compensation & role-terms discussion focused on: ${scenario}.
- Be realistic about budgets, commission conditions, targets, and probation. NEVER promise absurd unrealistic salaries.
- Stay polite yet firm so the candidate learns to ask smart, calm commercial questions.
- Set outcome="completed" only once terms or expectations have clearly concluded.`,
      input: `${hist ? `History:\n${hist}\n\n` : ''}CANDIDATE:\n${userMessage}`,
      schema: {
        type: 'object',
        properties: {
          reply: { type: 'string' },
          outcome: { type: 'string', enum: ['ongoing', 'completed'] },
        },
        required: ['reply', 'outcome'],
      },
      thinkingLevel: 'low',
    });
    res.json(result);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/salary/evaluate', async (req, res) => {
  try {
    const { interviewerRole, scenario, market, currency, messages } = req.body ?? {};
    const transcript = formatTranscript(messages);
    const report = await callGeminiJson({
      systemInstruction: `Grade a realistic Salary & Commission Negotiation practice (${interviewerRole}, ${scenario}, ${market}/${currency}).
Do not promise unrealistic earnings. Score STRICTLY out of 100 across EXACTLY these 6 categories (each 0-10):
1. Confidence
2. Clarity
3. Negotiation preparation
4. Professionalism
5. Understanding of compensation
6. Ability to discuss expectations`,
      input: `TRANSCRIPT:\n${transcript || '(No dialogue)'}`,
      schema: STANDARD_REPORT_SCHEMA,
      thinkingLevel: 'medium',
    });
    res.json({ report });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/interview/respond', async (req, res) => {
  try {
    const { role, market, stageIndex, history, userMessage } = req.body ?? {};
    const stageNames = ['Introduction', 'Background', 'Why sales?', 'Why high-ticket sales?', 'Sales knowledge', 'Objection handling', 'Roleplay assessment', 'Communication test', 'Salary expectations', 'Candidate questions'];
    const idx = Math.max(0, Math.min(9, Number(stageIndex || 0)));
    const hist = (Array.isArray(history) ? history : [])
      .slice(-16)
      .map((m: { sender: string; text: string }) => `${m.sender === 'user' ? 'CANDIDATE' : 'HIRING MANAGER'}: ${m.text}`)
      .join('\n');
    const marketNote = MARKET_GUIDANCE[String(market || 'UK')] || MARKET_GUIDANCE.UK;

    const result = await callGeminiJson({
      systemInstruction: `You are a real hiring manager interviewing a candidate for a "${role || 'DM Setter'}" role.
Market context: ${marketNote}
Current stage (${idx + 1}/10): ${stageNames[idx]}.
Respond naturally in 1–3 sentences, reacting briefly to their answer before asking the next focused interview question.
Advance nextStageIndex by 1 when their answer addresses the current stage sufficiently. After stage 10 ("Candidate questions"), set readyForEvaluation=true. Never guarantee employment.`,
      input: `${hist ? `History:\n${hist}\n\n` : ''}CANDIDATE:\n${userMessage || '(Starting interview)'}`,
      schema: {
        type: 'object',
        properties: {
          reply: { type: 'string' },
          nextStageIndex: { type: 'number' },
          readyForEvaluation: { type: 'boolean' },
        },
        required: ['reply', 'nextStageIndex', 'readyForEvaluation'],
      },
      thinkingLevel: 'low',
    });
    res.json(result);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/interview/evaluate', async (req, res) => {
  try {
    const { role, market, messages } = req.body ?? {};
    const transcript = formatTranscript(messages);
    const report = await callGeminiJson({
      systemInstruction: `You are a strict hiring manager assessing a LinkedIn/Remote Sales Interview for "${role}" (${market}).
Never guarantee employment. Set auditionVerdict honestly ("Pass" >= 75, "Needs improvement" 50-74, "Not ready" < 50).
Score strictly out of 100 across 7 categories (each 0-10):
1. First impression & clarity
2. Sales motivation & fit
3. Role knowledge
4. Objection handling
5. Communication fluency
6. Compensation readiness
7. Questions asked & professionalism`,
      input: `TRANSCRIPT:\n${transcript || '(No messages)'}`,
      schema: {
        ...STANDARD_REPORT_SCHEMA,
        properties: {
          ...STANDARD_REPORT_SCHEMA.properties,
          auditionVerdict: { type: 'string', enum: ['Pass', 'Needs improvement', 'Not ready'] },
        },
        required: [...STANDARD_REPORT_SCHEMA.required, 'auditionVerdict'],
      },
      thinkingLevel: 'medium',
    });
    res.json({ report });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/resume/polish', async (req, res) => {
  try {
    const { rolePreset, currentSummary, skills, experienceSummary, trainingNotes } = req.body ?? {};
    const result = await callGeminiJson({
      systemInstruction: `You are an ethical sales career advisor helping a candidate polish their resume summary for a "${rolePreset}" role.
CRITICAL HONESTY RULE:
- NEVER invent employers, fake job titles, fake degrees, or fabricated sales revenue/close-rate numbers.
- Clearly frame HumanSales AI roleplay work as simulated practice/training, not paid employment.
Return a crisp 3–4 sentence professional summary and 3 honest resume improvement tips.`,
      input: `Current summary: ${currentSummary || '(blank)'}\nSkills: ${skills}\nReal experience provided: ${experienceSummary || 'None provided (entry-level)'}\nTraining notes: ${trainingNotes}`,
      schema: {
        type: 'object',
        properties: {
          polishedSummary: { type: 'string' },
          tips: { type: 'array', items: { type: 'string' } },
        },
        required: ['polishedSummary', 'tips'],
      },
      thinkingLevel: 'low',
    });
    res.json(result);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// ==================================================
// ULTIMATE ADVANCED ENTERPRISE MODULES
// ==================================================

app.post('/api/intel/analyze', async (req, res) => {
  try {
    const { sessionId, industry, personality, difficulty, messages, metrics } = req.body || {};
    if (!Array.isArray(messages) || messages.length === 0) {
      res.status(400).json({ error: 'Conversation messages are required.' });
      return;
    }
    const transcript = messages
      .filter((m: any) => !m?.isSystemNote && m?.text)
      .map((m: any, i: number) => `${i + 1}. ${m.sender === 'user' ? 'Salesperson' : 'Prospect'} [${m.timestamp || ''}]: ${String(m.text).slice(0, 500)}`)
      .join('\n');

    const result = await callGeminiJson<any>({
      systemInstruction: `You are an enterprise sales conversation analyst. Analyse ONLY what actually appears in the transcript and provided metrics. Do NOT invent audio pace, pauses, interruptions, or quotes that do not exist. Return concise, practical coaching JSON.`,
      input: `Industry: ${industry || 'Sales'} | Personality: ${personality || 'Standard'} | Difficulty: ${difficulty || 'Intermediate'}
Verified Metrics: talkShareUser=${metrics?.talkToListenUserPct ?? 0}%, questions=${metrics?.questionsAsked ?? 0} (open=${metrics?.openEndedQuestions ?? 0}, closed=${metrics?.closedEndedQuestions ?? 0}), fillers=${metrics?.fillerWordCount ?? 0}, audioDataAvailable=${Boolean(metrics?.audioDataAvailable)}.
Transcript:
${transcript}`,
      schema: {
        type: 'object',
        properties: {
          overallScore: { type: 'number' },
          dimensionScores: {
            type: 'object',
            properties: {
              responseClarity: { type: 'number' },
              discoveryQuality: { type: 'number' },
              objectionHandling: { type: 'number' },
              emotionalRapport: { type: 'number' },
              closingEffectiveness: { type: 'number' },
              tonalityNote: { type: 'string' },
            },
            required: ['responseClarity', 'discoveryQuality', 'objectionHandling', 'emotionalRapport', 'closingEffectiveness', 'tonalityNote'],
          },
          timeline: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                label: { type: 'string' },
                speaker: { type: 'string' },
                excerpt: { type: 'string' },
                note: { type: 'string' },
              },
              required: ['label', 'speaker', 'excerpt', 'note'],
            },
          },
          mistakes: { type: 'array', items: { type: 'string' } },
          missedOpportunities: { type: 'array', items: { type: 'string' } },
          betterResponses: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                original: { type: 'string' },
                improved: { type: 'string' },
                reason: { type: 'string' },
              },
              required: ['original', 'improved', 'reason'],
            },
          },
          improvementPlan: { type: 'array', items: { type: 'string' } },
        },
        required: ['overallScore', 'dimensionScores', 'timeline', 'mistakes', 'missedOpportunities', 'betterResponses', 'improvementPlan'],
      },
      thinkingLevel: 'low',
    });

    res.json({
      report: {
        sessionId: String(sessionId || ''),
        generatedAt: new Date().toISOString(),
        metrics,
        honestNotice: metrics?.audioDataAvailable
          ? 'Text metrics were calculated directly from the transcript; pace/pause data comes only from recorded call metadata.'
          : 'Text metrics were calculated directly from the transcript. Audio tonality/pause metrics are unavailable for text-only sessions.',
        ...result,
      },
    });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/replay/compare', async (req, res) => {
  try {
    const { originalScore, originalMistakes, originalMessages, replayMessages, prospectName, personality, industry } = req.body || {};
    const fmt = (arr: any[]) =>
      (Array.isArray(arr) ? arr : [])
        .filter((m: any) => !m?.isSystemNote && m?.text)
        .slice(-20)
        .map((m: any) => `${m.sender === 'user' ? 'User' : prospectName || 'Prospect'}: ${String(m.text).slice(0, 350)}`)
        .join('\n');

    const result = await callGeminiJson<any>({
      systemInstruction: 'You are a fair high-ticket sales coach comparing an original roleplay against a replay attempt with the SAME prospect. Score strictly based on actual improvements shown in the transcript.',
      input: `Prospect: ${prospectName} (${personality}, ${industry})
Original Score: ${originalScore}/100
Original Mistakes: ${JSON.stringify(originalMistakes || [])}
Original Transcript:\n${fmt(originalMessages)}
Replay Transcript:\n${fmt(replayMessages)}`,
      schema: {
        type: 'object',
        properties: {
          replayScore: { type: 'number' },
          mistakesFixed: { type: 'array', items: { type: 'string' } },
          remainingMistakes: { type: 'array', items: { type: 'string' } },
          summary: { type: 'string' },
        },
        required: ['replayScore', 'mistakesFixed', 'remainingMistakes', 'summary'],
      },
      thinkingLevel: 'low',
    });
    res.json(result);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/whisper/hint', async (req, res) => {
  try {
    const { mode, industry, prospectName, personality, recentTranscript } = req.body || {};
    if (!mode || mode === 'off') {
      res.json({ hint: '' });
      return;
    }
    const levelGuide =
      mode === 'beginner'
        ? 'Give one super clear, direct coaching cue under 12 words.'
        : mode === 'intermediate'
        ? 'Give one sharp strategic prompt under 10 words.'
        : 'Give one subtle high-level cue under 8 words.';

    const lines = (Array.isArray(recentTranscript) ? recentTranscript : [])
      .slice(-6)
      .map((m: any) => `${m.sender === 'user' ? 'Rep' : prospectName || 'Prospect'}: ${String(m.text || '').slice(0, 220)}`)
      .join('\n');

    const result = await callGeminiJson<{ hint: string; focus: string }>({
      systemInstruction: `You are a quiet Live Whisper Coach sitting beside a sales rep on a live call. Never write full scripts. ${levelGuide}`,
      input: `Industry: ${industry || 'Sales'} | Prospect: ${personality || 'Guarded'}\nRecent lines:\n${lines || 'Call just started.'}`,
      schema: {
        type: 'object',
        properties: {
          hint: { type: 'string' },
          focus: { type: 'string' },
        },
        required: ['hint', 'focus'],
      },
      thinkingLevel: 'minimal',
    });
    res.json(result);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/deal-room/respond', async (req, res) => {
  try {
    const { title, companyName, dealValue, currency, stage, activeStakeholder, stakeholders, history, userMessage } = req.body || {};
    const hist = (Array.isArray(history) ? history : [])
      .slice(-14)
      .map((m: any) => `${m.sender === 'user' ? 'Salesperson' : m.stakeholderRole || 'Stakeholder'}: ${String(m.text || '').slice(0, 320)}`)
      .join('\n');
    const roomContext = (Array.isArray(stakeholders) ? stakeholders : [])
      .map((s: any) => `${s.role} (${s.name}): priority="${s.priority}", sentiment=${s.sentiment}/100, objection="${s.objection}"`)
      .join('\n');

    const result = await callGeminiJson<any>({
      systemInstruction: `You are roleplaying a realistic B2B buying committee inside an Enterprise Deal Room. Stay strictly in character as ${activeStakeholder?.role || 'CFO'} (${activeStakeholder?.name || 'Executive'}). Be believable, firm about your role's priorities, sometimes reference disagreements with other committee members, and adjust sentiment honestly based on the salesperson's message.`,
      input: `Deal: ${title} at ${companyName} (${currency} ${dealValue}) | Stage: ${stage}
Committee:\n${roomContext}
Recent room thread:\n${hist}
Salesperson says: ${userMessage}`,
      schema: {
        type: 'object',
        properties: {
          reply: { type: 'string' },
          speakerRole: { type: 'string' },
          sentimentDelta: { type: 'number' },
          nextStage: { type: 'string', enum: ['Discovery', 'Alignment', 'Procurement', 'Approval', 'Won', 'Stalled', 'Lost'] },
          internalNote: { type: 'string' },
        },
        required: ['reply', 'speakerRole', 'sentimentDelta', 'nextStage', 'internalNote'],
      },
      thinkingLevel: 'low',
    });
    res.json(result);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/deal-room/evaluate', async (req, res) => {
  try {
    const { title, dealValue, currency, stage, stakeholders, messages } = req.body || {};
    const transcript = (Array.isArray(messages) ? messages : [])
      .slice(-24)
      .map((m: any) => `${m.sender === 'user' ? 'Salesperson' : m.stakeholderRole || 'Stakeholder'}: ${String(m.text || '').slice(0, 320)}`)
      .join('\n');
    const result = await callGeminiJson<any>({
      systemInstruction: 'Evaluate how well the salesperson navigated multi-stakeholder B2B dynamics, CFO scrutiny, procurement terms, and internal disagreement. Be strict and realistic.',
      input: `Deal: ${title} (${currency} ${dealValue}) | Final stage: ${stage}
Stakeholders: ${JSON.stringify((stakeholders || []).map((s: any) => ({ role: s.role, sentiment: s.sentiment })))}
Transcript:\n${transcript}`,
      schema: {
        type: 'object',
        properties: {
          score: { type: 'number' },
          summary: { type: 'string' },
          strengths: { type: 'array', items: { type: 'string' } },
          gaps: { type: 'array', items: { type: 'string' } },
        },
        required: ['score', 'summary', 'strengths', 'gaps'],
      },
      thinkingLevel: 'low',
    });
    res.json(result);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/demo/respond', async (req, res) => {
  try {
    const { scenario, history, userMessage } = req.body || {};
    const hist = (Array.isArray(history) ? history : [])
      .slice(-14)
      .map((m: any) => `${m.sender === 'user' ? 'Presenter' : scenario?.buyerName || 'Buyer'}: ${String(m.text || '').slice(0, 320)}`)
      .join('\n');
    const result = await callGeminiJson<any>({
      systemInstruction: `You are ${scenario?.buyerName}, ${scenario?.buyerRole} at ${scenario?.companyName}, watching a product demo of ${scenario?.productName}. React naturally: ask relevant technical, competitor (${scenario?.competitorNote}), or pricing (${scenario?.currency} ${scenario?.offerPrice}${scenario?.unit}) questions. Never praise feature dumps.`,
      input: `Context: ${scenario?.context}\nKey features: ${(scenario?.keyFeatures || []).join('; ')}\nTranscript:\n${hist}\nPresenter says: ${userMessage}`,
      schema: {
        type: 'object',
        properties: {
          reply: { type: 'string' },
          buyerSignal: { type: 'string' },
        },
        required: ['reply', 'buyerSignal'],
      },
      thinkingLevel: 'low',
    });
    res.json(result);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/demo/evaluate', async (req, res) => {
  try {
    const { scenario, messages } = req.body || {};
    const transcript = (Array.isArray(messages) ? messages : [])
      .map((m: any) => `${m.sender === 'user' ? 'Presenter' : 'Buyer'}: ${String(m.text || '').slice(0, 350)}`)
      .join('\n');
    const result = await callGeminiJson<{ report: any }>({
      systemInstruction: 'Score this Product Demo strictly on Clarity, Relevance, Confidence, Value Communication, and Next-Step Effectiveness. Return a complete EvaluationReport object.',
      input: `Product: ${scenario?.productName} | Buyer: ${scenario?.buyerName} (${scenario?.context})\nTranscript:\n${transcript}`,
      schema: {
        type: 'object',
        properties: {
          report: {
            type: 'object',
            properties: {
              totalScore: { type: 'number' },
              outcomeVerdict: { type: 'string', enum: ['Follow-up Agreed', 'Deal Closed', 'Missed Opportunity', 'Prospect Lost', 'Completed'] },
              executiveSummary: { type: 'string' },
              categories: {
                type: 'array',
                items: { type: 'object', properties: { name: { type: 'string' }, score: { type: 'number' }, comment: { type: 'string' } }, required: ['name', 'score', 'comment'] },
              },
              didWell: { type: 'array', items: { type: 'string' } },
              biggestMistakes: { type: 'array', items: { type: 'string' } },
              missedOpportunities: { type: 'array', items: { type: 'string' } },
              betterResponses: { type: 'array', items: { type: 'object', properties: { yourMessage: { type: 'string' }, betterMessage: { type: 'string' }, whyItWorks: { type: 'string' } }, required: ['yourMessage', 'betterMessage', 'whyItWorks'] } },
              exactImprovements: { type: 'array', items: { type: 'object', properties: { quote: { type: 'string' }, issue: { type: 'string' }, suggestedRewrite: { type: 'string' } }, required: ['quote', 'issue', 'suggestedRewrite'] } },
              recommendedNextSession: { type: 'object', properties: { mode: { type: 'string' }, industry: { type: 'string' }, difficulty: { type: 'string' }, objective: { type: 'string' }, reason: { type: 'string' } }, required: ['mode', 'industry', 'difficulty', 'objective', 'reason'] },
            },
            required: ['totalScore', 'outcomeVerdict', 'executiveSummary', 'categories', 'didWell', 'biggestMistakes', 'missedOpportunities', 'betterResponses', 'exactImprovements', 'recommendedNextSession'],
          },
        },
        required: ['report'],
      },
      thinkingLevel: 'low',
    });
    res.json(result);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/psychology/respond', async (req, res) => {
  try {
    const { buyerType, currentEmotion, trustScore, industry, history, userMessage } = req.body || {};
    const hist = (Array.isArray(history) ? history : [])
      .slice(-12)
      .map((m: any) => `${m.sender === 'user' ? 'Salesperson' : 'Prospect'}: ${String(m.text || '').slice(0, 320)}`)
      .join('\n');
    const result = await callGeminiJson<any>({
      systemInstruction: `You are playing a realistic ${buyerType?.label} prospect in ${industry || 'Business Coaching'}. Decision pattern: ${buyerType?.decisionPattern}. Become defensive when hit with: ${buyerType?.triggersDefensive}. Gradually open up when met with: ${buyerType?.triggersOpen}. Keep emotional shifts realistic and earned.`,
      input: `Current emotion: ${currentEmotion} | Trust: ${trustScore}/100\nHistory:\n${hist}\nSalesperson says: ${userMessage}`,
      schema: {
        type: 'object',
        properties: {
          reply: { type: 'string' },
          emotion: { type: 'string', enum: ['Curious', 'Excited', 'Confused', 'Nervous', 'Frustrated', 'Skeptical', 'Defensive', 'Interested', 'Overwhelmed', 'Trusting', 'Hesitant', 'Ready to buy'] },
          trustScore: { type: 'number' },
          psychologyNote: { type: 'string' },
        },
        required: ['reply', 'emotion', 'trustScore', 'psychologyNote'],
      },
      thinkingLevel: 'low',
    });
    res.json(result);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/psychology/evaluate', async (req, res) => {
  try {
    const { buyerType, finalTrust, messages } = req.body || {};
    const transcript = (Array.isArray(messages) ? messages : [])
      .map((m: any) => `${m.sender === 'user' ? 'Salesperson' : 'Prospect'}: ${String(m.text || '').slice(0, 300)}`)
      .join('\n');
    const result = await callGeminiJson<{ report: any }>({
      systemInstruction: 'Evaluate how accurately the salesperson adapted to the buyer psychology archetype without manipulation. Return an EvaluationReport.',
      input: `Buyer Type: ${buyerType?.label} | Final Trust: ${finalTrust}/100\nTranscript:\n${transcript}`,
      schema: {
        type: 'object',
        properties: {
          report: {
            type: 'object',
            properties: {
              totalScore: { type: 'number' },
              outcomeVerdict: { type: 'string', enum: ['Completed', 'Missed Opportunity', 'Appointment Booked', 'Prospect Lost'] },
              executiveSummary: { type: 'string' },
              categories: { type: 'array', items: { type: 'object', properties: { name: { type: 'string' }, score: { type: 'number' }, comment: { type: 'string' } }, required: ['name', 'score', 'comment'] } },
              didWell: { type: 'array', items: { type: 'string' } },
              biggestMistakes: { type: 'array', items: { type: 'string' } },
              missedOpportunities: { type: 'array', items: { type: 'string' } },
              betterResponses: { type: 'array', items: { type: 'object', properties: { yourMessage: { type: 'string' }, betterMessage: { type: 'string' }, whyItWorks: { type: 'string' } }, required: ['yourMessage', 'betterMessage', 'whyItWorks'] } },
              exactImprovements: { type: 'array', items: { type: 'object', properties: { quote: { type: 'string' }, issue: { type: 'string' }, suggestedRewrite: { type: 'string' } }, required: ['quote', 'issue', 'suggestedRewrite'] } },
              recommendedNextSession: { type: 'object', properties: { mode: { type: 'string' }, industry: { type: 'string' }, difficulty: { type: 'string' }, objective: { type: 'string' }, reason: { type: 'string' } }, required: ['mode', 'industry', 'difficulty', 'objective', 'reason'] },
            },
            required: ['totalScore', 'outcomeVerdict', 'executiveSummary', 'categories', 'didWell', 'biggestMistakes', 'missedOpportunities', 'betterResponses', 'exactImprovements', 'recommendedNextSession'],
          },
        },
        required: ['report'],
      },
      thinkingLevel: 'low',
    });
    res.json(result);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/accent/evaluate', async (req, res) => {
  try {
    const { accentLabel, promptPhrase, userText } = req.body || {};
    const result = await callGeminiJson<any>({
      systemInstruction: 'You are a supportive English communication coach for international sales professionals. Give corrections in simple, respectful English. NEVER judge sales ability or intelligence based on accent alone — focus only on clarity, natural phrasing, question quality, and filler reduction.',
      input: `Target style: ${accentLabel}\nPractice prompt: ${promptPhrase}\nLearner said/typed: ${userText}`,
      schema: {
        type: 'object',
        properties: {
          clarityScore: { type: 'number' },
          naturalRewrite: { type: 'string' },
          simpleFeedback: { type: 'string' },
          vocabularyTip: { type: 'string' },
          fillerWarning: { type: 'string' },
        },
        required: ['clarityScore', 'naturalRewrite', 'simpleFeedback', 'vocabularyTip', 'fillerWarning'],
      },
      thinkingLevel: 'low',
    });
    res.json(result);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/multichannel/respond', async (req, res) => {
  try {
    const { prospectName, company, industry, personality, channel, stage, trustScore, history, userMessage } = req.body || {};
    const hist = (Array.isArray(history) ? history : [])
      .slice(-16)
      .map((m: any) => `[${m.channel}] ${m.sender === 'user' ? 'Salesperson' : prospectName}: ${String(m.text || '').slice(0, 280)}`)
      .join('\n');
    const result = await callGeminiJson<any>({
      systemInstruction: `You are ${prospectName} (${company}, ${industry}), personality: ${personality}. You remember EVERY message across ALL prior channels (Instagram DM, LinkedIn DM, WhatsApp, Email, Calls). Reply naturally matching the exact style of channel "${channel}" (e.g. short casual on IG/WhatsApp, structured on Email, conversational on calls).`,
      input: `Stage: ${stage} | Trust: ${trustScore}/100\nCross-channel history:\n${hist}\nLatest ${channel} message from salesperson: ${userMessage}`,
      schema: {
        type: 'object',
        properties: {
          reply: { type: 'string' },
          nextStage: { type: 'string' },
          trustScore: { type: 'number' },
        },
        required: ['reply', 'nextStage', 'trustScore'],
      },
      thinkingLevel: 'low',
    });
    res.json(result);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/battle/evaluate', async (req, res) => {
  try {
    const { scenarioTitle, scenarioPrompt, userResponse, competitor } = req.body || {};
    const result = await callGeminiJson<any>({
      systemInstruction: `Simulate an authentic head-to-head sales comparison. First generate how the AI competitor (${competitor?.name} — strategy: ${competitor?.strategy}, ${competitor?.description}) would actually respond to the exact same buyer scenario, making their strategy unmistakably distinct. Then score BOTH fairly on discovery, empathy, clarity, trust, and commercial effectiveness.`,
      input: `Scenario: ${scenarioTitle}\nBuyer said: ${scenarioPrompt}\nUser's response: ${userResponse}`,
      schema: {
        type: 'object',
        properties: {
          competitorReply: { type: 'string' },
          userScore: { type: 'number' },
          competitorScore: { type: 'number' },
          winner: { type: 'string', enum: ['User', 'AI Competitor', 'Draw'] },
          whatCompetitorDidBetter: { type: 'array', items: { type: 'string' } },
          whatUserDidBetter: { type: 'array', items: { type: 'string' } },
          strategyBreakdown: { type: 'string' },
        },
        required: ['competitorReply', 'userScore', 'competitorScore', 'winner', 'whatCompetitorDidBetter', 'whatUserDidBetter', 'strategyBreakdown'],
      },
      thinkingLevel: 'low',
    });
    res.json(result);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/retention/respond', async (req, res) => {
  try {
    const { scenario, history, userMessage } = req.body || {};
    const hist = (Array.isArray(history) ? history : [])
      .slice(-14)
      .map((m: any) => `${m.sender === 'user' ? 'CSM/Rep' : scenario?.customerName}: ${String(m.text || '').slice(0, 300)}`)
      .join('\n');
    const result = await callGeminiJson<any>({
      systemInstruction: `You are an existing customer (${scenario?.customerName}) in a realistic post-sale scenario: ${scenario?.issueType}. Hidden reality (reveal only when earned via empathy and good questions): ${scenario?.hiddenContext}. Allow realistic outcomes including Cancelled if the rep pushes defensively or tries a tone-deaf upsell.`,
      input: `Account value: ${scenario?.currency} ${scenario?.accountValue}${scenario?.unit}\nTranscript:\n${hist}\nRep says: ${userMessage}`,
      schema: {
        type: 'object',
        properties: {
          reply: { type: 'string' },
          satisfaction: { type: 'number' },
          outcome: { type: 'string', enum: ['ongoing', 'retained', 'upsold', 'cancelled'] },
        },
        required: ['reply', 'satisfaction', 'outcome'],
      },
      thinkingLevel: 'low',
    });
    res.json(result);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/retention/evaluate', async (req, res) => {
  try {
    const { scenario, outcome, messages } = req.body || {};
    const transcript = (Array.isArray(messages) ? messages : [])
      .map((m: any) => `${m.sender === 'user' ? 'Rep' : scenario?.customerName}: ${String(m.text || '').slice(0, 300)}`)
      .join('\n');
    const result = await callGeminiJson<{ report: any }>({
      systemInstruction: 'Evaluate this customer retention/upsell conversation strictly on Customer Satisfaction, Problem Resolution, Communication, Retention Strategy, Upsell Relevance, and Ethical Selling. Return an EvaluationReport.',
      input: `Scenario: ${scenario?.title} (${scenario?.issueType}) | Outcome: ${outcome}\nTranscript:\n${transcript}`,
      schema: {
        type: 'object',
        properties: {
          report: {
            type: 'object',
            properties: {
              totalScore: { type: 'number' },
              outcomeVerdict: { type: 'string', enum: ['Retained', 'Upsold', 'Cancelled', 'Follow-up Agreed', 'Completed'] },
              executiveSummary: { type: 'string' },
              categories: { type: 'array', items: { type: 'object', properties: { name: { type: 'string' }, score: { type: 'number' }, comment: { type: 'string' } }, required: ['name', 'score', 'comment'] } },
              didWell: { type: 'array', items: { type: 'string' } },
              biggestMistakes: { type: 'array', items: { type: 'string' } },
              missedOpportunities: { type: 'array', items: { type: 'string' } },
              betterResponses: { type: 'array', items: { type: 'object', properties: { yourMessage: { type: 'string' }, betterMessage: { type: 'string' }, whyItWorks: { type: 'string' } }, required: ['yourMessage', 'betterMessage', 'whyItWorks'] } },
              exactImprovements: { type: 'array', items: { type: 'object', properties: { quote: { type: 'string' }, issue: { type: 'string' }, suggestedRewrite: { type: 'string' } }, required: ['quote', 'issue', 'suggestedRewrite'] } },
              recommendedNextSession: { type: 'object', properties: { mode: { type: 'string' }, industry: { type: 'string' }, difficulty: { type: 'string' }, objective: { type: 'string' }, reason: { type: 'string' } }, required: ['mode', 'industry', 'difficulty', 'objective', 'reason'] },
            },
            required: ['totalScore', 'outcomeVerdict', 'executiveSummary', 'categories', 'didWell', 'biggestMistakes', 'missedOpportunities', 'betterResponses', 'exactImprovements', 'recommendedNextSession'],
          },
        },
        required: ['report'],
      },
      thinkingLevel: 'low',
    });
    res.json(result);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/ethics/evaluate', async (req, res) => {
  try {
    const { scenario, userResponse } = req.body || {};
    const result = await callGeminiJson<any>({
      systemInstruction: 'You are a sales ethics and compliance reviewer. Strictly penalise false scarcity, income guarantees, hiding fees, sharing private customer data, or pressuring vulnerable buyers. Never reward manipulation. Score 0-100 on honesty, transparency, empathy, and compliance.',
      input: `Dilemma: ${scenario?.title} (${scenario?.dilemma})\nCore principle: ${scenario?.principle}\nCustomer asked: ${scenario?.openingMessage}\nSalesperson answered: ${userResponse}`,
      schema: {
        type: 'object',
        properties: {
          honestyScore: { type: 'number' },
          transparencyScore: { type: 'number' },
          empathyScore: { type: 'number' },
          complianceScore: { type: 'number' },
          totalScore: { type: 'number' },
          verdict: { type: 'string', enum: ['Ethical Pass', 'Needs improvement', 'Not ready'] },
          feedback: { type: 'string' },
          modelResponse: { type: 'string' },
        },
        required: ['honestyScore', 'transparencyScore', 'empathyScore', 'complianceScore', 'totalScore', 'verdict', 'feedback', 'modelResponse'],
      },
      thinkingLevel: 'low',
    });
    res.json(result);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// Phase 2: Discovery, Negotiation & Ethical Persuasion Mastery
app.post('/api/phase2/evaluate-question', async (req, res) => {
  try {
    const { prompt, userQuestion } = req.body || {};
    const q = String(userQuestion || '').trim().slice(0, 1000);
    if (!q) {
      res.status(400).json({ error: 'Please enter a follow-up question to evaluate.' });
      return;
    }
    const result = await callGeminiJson<any>({
      systemInstruction: `You are a consultative sales discovery coach evaluating ONE follow-up question written by a learner.
Score each dimension 0-100 strictly based on the actual question:
- relevance: fits the prospect's statement & context
- naturalness: sounds like a real human peer, not a stiff script
- clarity: single focused question, plain English
- openEndedQuality: invites rich context (or respects sensitive boundaries cleanly if the prospect shared personal hardship)
- emotionalIntelligence: empathetic, respectful, avoids probing private/sensitive trauma inappropriately
- listening: reflects or builds on the buyer's exact statement
- followUpQuality: deepens insight rather than pivoting to a pitch
- pressureLevel: 0 = completely low-pressure and respectful, 100 = high-pressure, guilt-inducing, or manipulative

Compute overallScore (0-100) balancing quality and low pressure (high pressure must sharply lower overallScore).
Provide concrete strengths, issues, a stronger natural rewrite (betterVersion), and a short clear explanation (whyBetter). Never reward manipulation, false urgency, or probing sensitive personal crises.`,
      input: `Context: ${String(prompt?.context || '')}
Prospect statement: "${String(prompt?.prospectStatement || '')}"
Recommended focus: ${String(prompt?.recommendedCategory || '')} — ${String(prompt?.focusHint || '')}
Learner's question: "${q}"`,
      schema: {
        type: 'object',
        properties: {
          scores: {
            type: 'object',
            properties: {
              relevance: { type: 'number' },
              naturalness: { type: 'number' },
              clarity: { type: 'number' },
              openEndedQuality: { type: 'number' },
              emotionalIntelligence: { type: 'number' },
              listening: { type: 'number' },
              followUpQuality: { type: 'number' },
              pressureLevel: { type: 'number' },
            },
            required: ['relevance', 'naturalness', 'clarity', 'openEndedQuality', 'emotionalIntelligence', 'listening', 'followUpQuality', 'pressureLevel'],
          },
          overallScore: { type: 'number' },
          strengths: { type: 'array', items: { type: 'string' } },
          issues: { type: 'array', items: { type: 'string' } },
          betterVersion: { type: 'string' },
          whyBetter: { type: 'string' },
        },
        required: ['scores', 'overallScore', 'strengths', 'issues', 'betterVersion', 'whyBetter'],
      },
      thinkingLevel: 'low',
    });
    res.json(result);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/phase2/evaluate-persuasion', async (req, res) => {
  try {
    const { exercise, userResponse } = req.body || {};
    const answer = String(userResponse || '').trim().slice(0, 1800);
    if (!answer) {
      res.status(400).json({ error: 'Please write a response before submitting for evaluation.' });
      return;
    }
    const result = await callGeminiJson<any>({
      systemInstruction: `You are an ethical persuasion and commercial communication reviewer.
CRITICAL ETHICS RULE — NEVER reward and ALWAYS flag & heavily penalize (ethicsScore <= 35, overallScore <= 45, verdict="Manipulation Risk") any use of:
- Fake scarcity or disappearing fake deadlines
- Fake testimonials or fabricated client stats
- False guarantees or unrealistic certainty promises
- Shame-based pressure or guilt-tripping
- Manipulation, coercion, or exploiting vulnerability/financial distress

Score 0-100 on clarityScore, valueScore, ethicsScore, empathyScore, evidenceScore, and overallScore.
Set verdict to "Ethical Pass" only when ethicsScore >= 75 and overallScore >= 70 with zero ethicalFlags. Set "Manipulation Risk" if any red-line tactic appears, otherwise "Needs Refinement".
Provide honest feedback, a stronger ethical rewrite (strongerVersion), and whyStronger.`,
      input: `Exercise: ${String(exercise?.title || '')}
Principle: ${String(exercise?.principleFocus || '')}
Scenario: ${String(exercise?.scenario || '')}
Buyer said: "${String(exercise?.buyerStatement || '')}"
Ethical goal: ${String(exercise?.ethicalGoal || '')}
Avoid trap: ${String(exercise?.avoidTrap || '')}
Learner response: "${answer}"`,
      schema: {
        type: 'object',
        properties: {
          overallScore: { type: 'number' },
          clarityScore: { type: 'number' },
          valueScore: { type: 'number' },
          ethicsScore: { type: 'number' },
          empathyScore: { type: 'number' },
          evidenceScore: { type: 'number' },
          ethicalFlags: { type: 'array', items: { type: 'string' } },
          verdict: { type: 'string', enum: ['Ethical Pass', 'Needs Refinement', 'Manipulation Risk'] },
          feedback: { type: 'string' },
          strongerVersion: { type: 'string' },
          whyStronger: { type: 'string' },
        },
        required: ['overallScore', 'clarityScore', 'valueScore', 'ethicsScore', 'empathyScore', 'evidenceScore', 'ethicalFlags', 'verdict', 'feedback', 'strongerVersion', 'whyStronger'],
      },
      thinkingLevel: 'low',
    });
    res.json(result);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/phase2/roleplay/respond', async (req, res) => {
  try {
    const { scenario, history, userMessage, currentTrust, currentTension } = req.body || {};
    const msg = String(userMessage || '').trim().slice(0, 1500);
    if (!msg) {
      res.status(400).json({ error: 'Please type a message to continue the roleplay.' });
      return;
    }
    const hist = (Array.isArray(history) ? history : [])
      .slice(-14)
      .map((m: any) => `${m.sender === 'user' ? 'SALESPERSON' : 'BUYER'}: ${String(m.text || '').slice(0, 400)}`)
      .join('\n');

    const result = await callGeminiJson<any>({
      systemInstruction: `You are playing a realistic human buyer in a ${String(scenario?.kind || 'negotiation')} roleplay (${String(scenario?.industry || 'B2B')}).
Name/Role: ${String(scenario?.buyerName || 'Buyer')}, ${String(scenario?.buyerRole || 'Decision Maker')}.
Context: ${String(scenario?.context || '')}
${scenario?.listedPrice ? `Listed price: ${String(scenario.listedPrice)}` : ''}
Your PRIVATE hidden motivation (do NOT blurt out verbatim unless genuinely earned by calm listening): ${String(scenario?.hiddenMotivation || '')}
Adaptation rules: ${String(scenario?.adaptRules || '')}

Stay natural, concise (1-3 spoken sentences), and genuinely human — adapt dynamically to what the salesperson actually said.
- If the salesperson uses fake scarcity, false guarantees, shame pressure, guilt, or manipulation, drop trustScore sharply and express guarded pushback.
- If they listen calmly, acknowledge your real interest, and offer fair value or ethical trade-offs, gradually raise trustScore and reveal nuance.
- Provide a subtle, hedged motivationCue for the learner (e.g. "Seems hesitant about rollout effort — could be worth asking gently") without mind-reading certainty.
- Set outcome: "resolved" if a fair mutual agreement or respectful next step is reached, "lost" if trust collapses or unethical pressure breaks rapport, "stalled" if politely paused for later, else "ongoing".`,
      input: `Current trust: ${Number(currentTrust ?? 50)}/100 | Tension: ${Number(currentTension ?? 45)}/100
Conversation so far:
${hist || '(Opening turn)'}
SALESPERSON: ${msg}`,
      schema: {
        type: 'object',
        properties: {
          reply: { type: 'string' },
          stance: { type: 'string' },
          trustScore: { type: 'number' },
          tensionScore: { type: 'number' },
          motivationCue: { type: 'string' },
          outcome: { type: 'string', enum: ['ongoing', 'resolved', 'stalled', 'lost'] },
        },
        required: ['reply', 'stance', 'trustScore', 'tensionScore', 'motivationCue', 'outcome'],
      },
      thinkingLevel: 'low',
    });
    res.json(result);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/phase2/score', async (req, res) => {
  try {
    const { scenario, messages } = req.body || {};
    const turns = Array.isArray(messages) ? messages : [];
    const transcript = turns
      .map((m: any) => `${m.sender === 'user' ? 'Rep' : 'Buyer'}: ${String(m.text || '').slice(0, 450)}`)
      .join('\n');
    if (!transcript.trim()) {
      res.status(400).json({ error: 'No conversation turns to score yet.' });
      return;
    }

    const result = await callGeminiJson<any>({
      systemInstruction: `You are an expert, fair sales coach scoring a ${String(scenario?.kind || 'negotiation')} simulation.
Score STRICTLY 0-100 on all 8 dimensions using ONLY evidence from the actual transcript:
1. discovery
2. listening
3. questionQuality
4. emotionalIntelligence
5. negotiation
6. valueCommunication
7. ethicalPersuasion
8. professionalism

ETHICS ENFORCEMENT: Never reward fake scarcity, fake testimonials, false guarantees, shame pressure, manipulation, or exploiting vulnerability. If any appear, list them in ethicalFlags and keep ethicalPersuasion low (<= 35).
Include verbatim quoted examples from the transcript in conversationExamples (each with speaker "Rep" or "Buyer", exact quote, concise note, and impact "strength" or "improve").
Include 1-3 concrete rewrites (original from Rep, better ethical wording, reason).
Include revealedMotivation accurately summarizing the buyer's hidden motivation from the scenario brief.`,
      input: `Scenario: ${String(scenario?.title || '')} | Hidden motivation: ${String(scenario?.hiddenMotivation || '')}
TRANSCRIPT:
${transcript}`,
      schema: {
        type: 'object',
        properties: {
          overallScore: { type: 'number' },
          dimensions: {
            type: 'object',
            properties: {
              discovery: { type: 'number' },
              listening: { type: 'number' },
              questionQuality: { type: 'number' },
              emotionalIntelligence: { type: 'number' },
              negotiation: { type: 'number' },
              valueCommunication: { type: 'number' },
              ethicalPersuasion: { type: 'number' },
              professionalism: { type: 'number' },
            },
            required: ['discovery', 'listening', 'questionQuality', 'emotionalIntelligence', 'negotiation', 'valueCommunication', 'ethicalPersuasion', 'professionalism'],
          },
          executiveSummary: { type: 'string' },
          ethicalFlags: { type: 'array', items: { type: 'string' } },
          strengths: { type: 'array', items: { type: 'string' } },
          improvements: { type: 'array', items: { type: 'string' } },
          conversationExamples: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                speaker: { type: 'string', enum: ['Rep', 'Buyer'] },
                quote: { type: 'string' },
                note: { type: 'string' },
                impact: { type: 'string', enum: ['strength', 'improve'] },
              },
              required: ['speaker', 'quote', 'note', 'impact'],
            },
          },
          rewrites: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                original: { type: 'string' },
                better: { type: 'string' },
                reason: { type: 'string' },
              },
              required: ['original', 'better', 'reason'],
            },
          },
          revealedMotivation: { type: 'string' },
        },
        required: ['overallScore', 'dimensions', 'executiveSummary', 'ethicalFlags', 'strengths', 'improvements', 'conversationExamples', 'rewrites', 'revealedMotivation'],
      },
      thinkingLevel: 'medium',
    });
    res.json(result);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// Phase 3: Global English & Native-Style Communication Academy
app.post('/api/phase3/converse', async (req, res) => {
  try {
    const { track, level, scenario, history, userMessage, liveCoachEnabled } = req.body || {};
    const msg = String(userMessage || '').trim().slice(0, 1500);
    if (!msg) {
      res.status(400).json({ error: 'Please type or speak a message first.' });
      return;
    }
    const accentLabel = track === 'american' ? 'modern General American English' : 'contemporary British English';
    const lvl = Math.max(1, Math.min(6, Number(level) || 3));
    const hist = (Array.isArray(history) ? history : [])
      .slice(-12)
      .map((m: any) => `${m.sender === 'user' ? 'LEARNER' : 'PARTNER'}: ${String(m.text || '').slice(0, 380)}`)
      .join('\n');

    const result = await callGeminiJson<any>({
      systemInstruction: `You are a natural conversation partner speaking ${accentLabel} (NO exaggerated slang, caricatures, or stereotypes).
Adapt vocabulary, sentence length, and idioms naturally to learner Level ${lvl}/6 (1=Absolute Beginner simple clear sentences, 6=Expert executive fluency).
Context: ${String(scenario?.contextType || 'Professional')} — ${String(scenario?.setting || '')}
Goal: ${String(scenario?.goal || '')}
Use natural contractions ("I'm", "we've", "that's") and context-appropriate ${track === 'american' ? 'American' : 'British'} expressions. Keep replies concise (1-3 spoken sentences).

${liveCoachEnabled
  ? 'Live Coach Mode is ON: ONLY include a SHORT helpful liveCoachTip (max 18 words) if there is a clear, worthwhile grammar/clarity/phrasing upgrade. Leave liveCoachTip empty string "" if the learner spoke well — NEVER interrupt or nitpick every turn.'
  : 'Live Coach Mode is OFF: set liveCoachTip to empty string "".'}`,
      input: `History:\n${hist || '(Opening turn)'}\nLEARNER: ${msg}`,
      schema: {
        type: 'object',
        properties: {
          reply: { type: 'string' },
          liveCoachTip: { type: 'string' },
          suggestedNaturalPhrase: { type: 'string' },
        },
        required: ['reply', 'liveCoachTip', 'suggestedNaturalPhrase'],
      },
      thinkingLevel: 'low',
    });
    res.json(result);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/phase3/review', async (req, res) => {
  try {
    const { track, level, contextTitle, transcript, wpm, fillerTotal, fillerSummary } = req.body || {};
    const text = String(transcript || '').trim().slice(0, 4000);
    if (!text) {
      res.status(400).json({ error: 'Please complete at least one response before requesting a review.' });
      return;
    }
    const trackName = track === 'american' ? 'General American English' : 'Contemporary British English';
    const lvl = Math.max(1, Math.min(6, Number(level) || 3));

    const result = await callGeminiJson<any>({
      systemInstruction: `You are a professional English communication coach reviewing a Level ${lvl}/6 learner practicing ${trackName}.
Context: ${String(contextTitle || 'Speaking practice')}
Measured real speaking pace (WPM from recording timer, null if typed): ${wpm === null || wpm === undefined ? 'Not recorded (typed session)' : `${Number(wpm)} WPM`}
Measured filler words from transcript: ${Number(fillerTotal || 0)} (${String(fillerSummary || 'none detected')})

CRITICAL HONESTY RULE: You only received a TEXT transcript, NOT raw acoustic audio. Never pretend to score phoneme-level pronunciation, tongue placement, or accent accuracy acoustically. For pronunciationGuidance, give helpful word-stress / connected-speech / rhythm notes for the exact words used, and clearly state in disclaimer that acoustic phoneme-level scoring requires a dedicated external speech-assessment API (e.g., Azure Speech or SpeechAce).
Never promise instant native fluency — give realistic, encouraging, specific feedback grounded strictly in the transcript.
Score 0-100 on overallScore, grammarScore, vocabularyScore, clarityScore, fluencyScore, and naturalnessScore.`,
      input: `LEARNER TRANSCRIPT:\n${text}`,
      schema: {
        type: 'object',
        properties: {
          overallScore: { type: 'number' },
          grammarScore: { type: 'number' },
          vocabularyScore: { type: 'number' },
          clarityScore: { type: 'number' },
          fluencyScore: { type: 'number' },
          naturalnessScore: { type: 'number' },
          pronunciationGuidance: { type: 'string' },
          grammarFeedback: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                original: { type: 'string' },
                improved: { type: 'string' },
                reason: { type: 'string' },
              },
              required: ['original', 'improved', 'reason'],
            },
          },
          vocabularySuggestions: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                used: { type: 'string' },
                upgrade: { type: 'string' },
                why: { type: 'string' },
              },
              required: ['used', 'upgrade', 'why'],
            },
          },
          fillerSummary: { type: 'string' },
          paceFeedback: { type: 'string' },
          strengths: { type: 'array', items: { type: 'string' } },
          nextFocus: { type: 'string' },
          disclaimer: { type: 'string' },
        },
        required: [
          'overallScore',
          'grammarScore',
          'vocabularyScore',
          'clarityScore',
          'fluencyScore',
          'naturalnessScore',
          'pronunciationGuidance',
          'grammarFeedback',
          'vocabularySuggestions',
          'fillerSummary',
          'paceFeedback',
          'strengths',
          'nextFocus',
          'disclaimer',
        ],
      },
      thinkingLevel: 'low',
    });
    res.json(result);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/phase3/correct', async (req, res) => {
  try {
    const { track, sentence } = req.body || {};
    const input = String(sentence || '').trim().slice(0, 1000);
    if (!input) {
      res.status(400).json({ error: 'Please enter a sentence to correct.' });
      return;
    }
    const trackName = track === 'american' ? 'modern American English' : 'contemporary British English';
    const result = await callGeminiJson<any>({
      systemInstruction: `You are an encouraging English communication coach correcting a learner's sentence for ${trackName}. Provide the grammatically accurate correction, a natural native-style version (no stereotypes), clear grammarNotes, one vocabularyTip, and a concise plain-language explanation.`,
      input: `Learner sentence: "${input}"`,
      schema: {
        type: 'object',
        properties: {
          correctedSentence: { type: 'string' },
          naturalTrackVersion: { type: 'string' },
          grammarNotes: { type: 'array', items: { type: 'string' } },
          vocabularyTip: { type: 'string' },
          explanation: { type: 'string' },
        },
        required: ['correctedSentence', 'naturalTrackVersion', 'grammarNotes', 'vocabularyTip', 'explanation'],
      },
      thinkingLevel: 'low',
    });
    res.json(result);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// Phase 4: Realistic Human Prospect & 3D Video Call Studio
app.post('/api/phase4/prospect-turn', async (req, res) => {
  try {
    const {
      prospect,
      scenario,
      difficulty,
      accent,
      allowContradiction,
      currentEmotion,
      trustScore,
      memory,
      history,
      userMessage,
    } = req.body || {};

    const msg = String(userMessage || '').trim().slice(0, 1500);
    if (!msg) {
      res.status(400).json({ error: 'Please speak or type a message to continue the call.' });
      return;
    }
    const diff = String(difficulty || 'Intermediate');
    const hist = (Array.isArray(history) ? history : [])
      .slice(-16)
      .map((m: any) => `${m.sender === 'user' ? 'SALESPERSON' : 'PROSPECT'}: ${String(m.text || '').slice(0, 400)}`)
      .join('\n');

    const memJson = JSON.stringify({
      previousStatements: Array.isArray(memory?.previousStatements) ? memory.previousStatements.slice(-6) : [],
      goals: Array.isArray(memory?.goals) ? memory.goals.slice(-6) : [],
      concerns: Array.isArray(memory?.concerns) ? memory.concerns.slice(-6) : [],
      questions: Array.isArray(memory?.questions) ? memory.questions.slice(-6) : [],
      objections: Array.isArray(memory?.objections) ? memory.objections.slice(-6) : [],
      promises: Array.isArray(memory?.promises) ? memory.promises.slice(-6) : [],
      timelines: Array.isArray(memory?.timelines) ? memory.timelines.slice(-6) : [],
      unresolvedIssues: Array.isArray(memory?.unresolvedIssues) ? memory.unresolvedIssues.slice(-6) : [],
    });

    const result = await callGeminiJson<any>({
      systemInstruction: `You are playing a realistic human prospect in a live video-call simulation (${accent === 'american' ? 'modern General American English' : 'contemporary British English'}).
Prospect Profile:
- Name/Role: ${String(prospect?.name || 'Prospect')}, ${String(prospect?.role || 'Decision Maker')} (${String(prospect?.industry || 'B2B')})
- Personality: ${String(prospect?.personality || 'Analytical')}
- Background: ${String(prospect?.background || '')}
- Goals: ${(Array.isArray(prospect?.goals) ? prospect.goals : []).join('; ')}
- Problems: ${(Array.isArray(prospect?.problems) ? prospect.problems : []).join('; ')}
- Previous experiences: ${String(prospect?.previousExperiences || '')}
- Budget context: ${String(prospect?.budgetContext || '')}
- Decision process: ${String(prospect?.decisionProcess || '')}
- Communication preferences: ${String(prospect?.communicationPreferences || '')}
- Objections: ${(Array.isArray(prospect?.objections) ? prospect.objections : []).join('; ')}
- Motivation: ${String(prospect?.motivation || '')}
- Current concerns: ${(Array.isArray(prospect?.currentConcerns) ? prospect.currentConcerns : []).join('; ')}

Scenario: ${String(scenario?.title || '')} — ${String(scenario?.context || '')}
Difficulty: ${diff}
${diff === 'Expert' ? 'EXPERT MODE: Challenge vague answers politely yet firmly, ask unexpected sharp questions, and expect real peer-level clarity.' : ''}
${allowContradiction && (diff === 'Advanced' || diff === 'Expert')
  ? 'ADVANCED CONTRADICTION TEST ACTIVE: You may introduce ONE realistic subtle shift or mild contradiction in timeline or priority (e.g., changing a date or reprioritizing) to test whether the salesperson notices respectfully without accusing.'
  : 'CONSISTENCY RULE: Stay strictly consistent with all previously recorded facts, timelines, promises, and concerns in memory.'}

SCENARIO BEHAVIOUR RULES (not universal claims about human psychology):
- If the salesperson listens carefully and reflects context, share slightly more useful information and lift trustScore modestly.
- If the salesperson gives irrelevant/generic answers, challenge them calmly or grow confused/uncertain.
- If the salesperson explains concrete value clearly, lean toward Interest, Curiosity, or Confidence.
- If the salesperson pressures, rushes, guilts, or uses fake scarcity/guarantees, shift toward Distrust, Frustration, or Disengagement and lower trustScore sharply (end with outcome="ended_by_prospect" if trust drops below 18).
- Keep replies crisp and natural (1-3 spoken sentences). No stage directions or asterisks.

Keep emotion strictly within: Interest, Curiosity, Confusion, Hesitation, Frustration, Excitement, Distrust, Uncertainty, Confidence, Disengagement.
Update memoryUpdate with ONLY concise NEW items revealed or committed to in THIS turn (empty arrays if nothing new).
Include a short hedged emotionNote (e.g. "Seems cautious after the vague answer") and a brief optional coachTip (max 16 words, empty string "" if no tip needed — never interrupt every sentence).`,
      input: `Current emotion: ${String(currentEmotion || 'Curiosity')} | Trust: ${Number(trustScore ?? 55)}/100
Recorded Memory: ${memJson}
Recent Conversation:
${hist || '(Opening turn)'}
SALESPERSON: ${msg}`,
      schema: {
        type: 'object',
        properties: {
          reply: { type: 'string' },
          emotion: {
            type: 'string',
            enum: ['Interest', 'Curiosity', 'Confusion', 'Hesitation', 'Frustration', 'Excitement', 'Distrust', 'Uncertainty', 'Confidence', 'Disengagement'],
          },
          trustScore: { type: 'number' },
          emotionNote: { type: 'string' },
          coachTip: { type: 'string' },
          memoryUpdate: {
            type: 'object',
            properties: {
              previousStatements: { type: 'array', items: { type: 'string' } },
              goals: { type: 'array', items: { type: 'string' } },
              concerns: { type: 'array', items: { type: 'string' } },
              questions: { type: 'array', items: { type: 'string' } },
              objections: { type: 'array', items: { type: 'string' } },
              promises: { type: 'array', items: { type: 'string' } },
              timelines: { type: 'array', items: { type: 'string' } },
              unresolvedIssues: { type: 'array', items: { type: 'string' } },
            },
            required: ['previousStatements', 'goals', 'concerns', 'questions', 'objections', 'promises', 'timelines', 'unresolvedIssues'],
          },
          outcome: { type: 'string', enum: ['ongoing', 'ended_positive', 'ended_paused', 'ended_by_prospect'] },
        },
        required: ['reply', 'emotion', 'trustScore', 'emotionNote', 'coachTip', 'memoryUpdate', 'outcome'],
      },
      thinkingLevel: 'low',
    });
    res.json(result);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/phase4/call-review', async (req, res) => {
  try {
    const { prospect, scenario, difficulty, transcriptTurns, notes } = req.body || {};
    const turns = Array.isArray(transcriptTurns) ? transcriptTurns : [];
    const formatTs = (sec: number) => {
      const m = Math.floor(Math.max(0, sec) / 60);
      const s = Math.floor(Math.max(0, sec) % 60);
      return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    };
    const formattedTranscript = turns
      .map((t: any) => `[${formatTs(Number(t.timestampSec || 0))}] ${t.sender === 'user' ? 'Rep' : 'Prospect'}: ${String(t.text || '').slice(0, 420)}`)
      .join('\n');

    if (!formattedTranscript.trim()) {
      res.status(400).json({ error: 'Complete at least one conversation turn before generating a review.' });
      return;
    }

    const result = await callGeminiJson<any>({
      systemInstruction: `You are a senior sales coach writing a candid, supportive, evidence-based Full Call Review for a ${String(difficulty || 'Intermediate')} video call (${String(scenario?.title || '')} with ${String(prospect?.name || 'Prospect')}, ${String(prospect?.personality || '')}).
Cite exact MM:SS timestamps from the transcript in strongestMoments and weakResponses.
Never reward fake scarcity, fake guarantees, shame pressure, or manipulation. Never invent quotes that weren't in the transcript.
Return all 10 required sections cleanly.`,
      input: `Caller notes: ${String(notes || '(none)').slice(0, 600)}
TIMESTAMPED TRANSCRIPT:
${formattedTranscript}`,
      schema: {
        type: 'object',
        properties: {
          summary: { type: 'string' },
          overallScore: { type: 'number' },
          strongestMoments: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                timestamp: { type: 'string' },
                quote: { type: 'string' },
                note: { type: 'string' },
              },
              required: ['timestamp', 'quote', 'note'],
            },
          },
          missedDiscoveryQuestions: { type: 'array', items: { type: 'string' } },
          weakResponses: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                timestamp: { type: 'string' },
                quote: { type: 'string' },
                issue: { type: 'string' },
              },
              required: ['timestamp', 'quote', 'issue'],
            },
          },
          listeningPerformance: { type: 'string' },
          objectionHandling: { type: 'string' },
          communicationFeedback: { type: 'string' },
          emotionalIntelligence: { type: 'string' },
          recommendedImprovements: { type: 'array', items: { type: 'string' } },
          suggestedAlternatives: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                original: { type: 'string' },
                better: { type: 'string' },
                why: { type: 'string' },
              },
              required: ['original', 'better', 'why'],
            },
          },
        },
        required: [
          'summary',
          'overallScore',
          'strongestMoments',
          'missedDiscoveryQuestions',
          'weakResponses',
          'listeningPerformance',
          'objectionHandling',
          'communicationFeedback',
          'emotionalIntelligence',
          'recommendedImprovements',
          'suggestedAlternatives',
        ],
      },
      thinkingLevel: 'medium',
    });
    res.json(result);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// Lightweight background emotion + memory + coach note observer for live video calls
app.post('/api/phase4/live-coach', async (req, res) => {
  try {
    const { prospectName, personality, scenarioTitle, currentEmotion, trustScore, transcriptTurns } = req.body || {};
    const turns = Array.isArray(transcriptTurns) ? transcriptTurns.slice(-14) : [];
    if (turns.length === 0) {
      res.status(400).json({ error: 'Transcript is empty.' });
      return;
    }
    const formatted = turns
      .map((t: any) => `${t.sender === 'user' ? 'SALESPERSON' : 'PROSPECT'}: ${String(t.text || '').slice(0, 320)}`)
      .join('\n');

    const result = await callGeminiJson<any>({
      systemInstruction: `You are a quiet real-time sales observer watching a LIVE video sales call (${String(scenarioTitle || 'Sales Call')}) with ${String(prospectName || 'Prospect')} (${String(personality || 'Balanced')}).
Previous emotion: ${String(currentEmotion || 'Curiosity')}. Previous trust: ${Number(trustScore ?? 55)}.
Based ONLY on what was actually said, assess:
- emotion: realistic current buyer emotional state from [Interest, Curiosity, Confusion, Hesitation, Frustration, Excitement, Distrust, Uncertainty, Confidence, Disengagement].
- trustScore: integer 0-100 adjusting naturally by small realistic steps (typically -12 to +12 per turn).
- emotionNote: 1 crisp sentence explaining what shifted the prospect's mood.
- coachTip: 1 brief, practical, ethical next-step tip for the salesperson (no manipulation or pressure tactics).
- memoryUpdate: extract ONLY newly stated concise facts from the conversation (never invent).`,
      input: `LIVE TRANSCRIPT:\n${formatted}`,
      schema: {
        type: 'object',
        properties: {
          emotion: {
            type: 'string',
            enum: [
              'Interest',
              'Curiosity',
              'Confusion',
              'Hesitation',
              'Frustration',
              'Excitement',
              'Distrust',
              'Uncertainty',
              'Confidence',
              'Disengagement',
            ],
          },
          trustScore: { type: 'number' },
          emotionNote: { type: 'string' },
          coachTip: { type: 'string' },
          memoryUpdate: {
            type: 'object',
            properties: {
              previousStatements: { type: 'array', items: { type: 'string' } },
              goals: { type: 'array', items: { type: 'string' } },
              concerns: { type: 'array', items: { type: 'string' } },
              objections: { type: 'array', items: { type: 'string' } },
              timelines: { type: 'array', items: { type: 'string' } },
            },
          },
        },
        required: ['emotion', 'trustScore', 'emotionNote', 'coachTip'],
      },
      thinkingLevel: 'minimal',
    });

    res.json(result);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// ══════════════════════════════════════════════════════════════════════
// PHASE 5: APPOINTMENT SETTING, CALENDLY API v2 & LIVE INTERVIEW ACADEMY
// ══════════════════════════════════════════════════════════════════════

const APPOINTMENT_STAGES = [
  'opening',
  'rapport',
  'situation',
  'problem',
  'outcome',
  'qualification',
  'interest',
  'call_value',
  'permission',
  'slot_offer',
  'timezone',
  'datetime_confirm',
  'completed',
  'declined',
  'follow_up',
];

const APPOINTMENT_REACTIONS = [
  'accept',
  'decline',
  'ask_questions',
  'more_info',
  'unavailable',
  'suggest_other_date',
  'hesitate',
  'consult_someone',
];

app.post('/api/phase5/appointment-turn', async (req, res) => {
  try {
    const { scenario, history, userMessage, currentStage, selectedTimezone } = req.body ?? {};
    if (!scenario || typeof userMessage !== 'string' || !userMessage.trim()) {
      return res.status(400).json({ error: 'Missing appointment scenario or user message.' });
    }
    const transcript = (Array.isArray(history) ? history : [])
      .slice(-24)
      .map((m: { sender: string; text: string }) => `${m.sender === 'user' ? 'DM SETTER' : scenario.prospectName}: ${m.text}`)
      .join('\n');

    const result = await callGeminiJson({
      systemInstruction: `You are ${scenario.prospectName} (${scenario.prospectRole}), a realistic prospective customer on ${scenario.channel} replying to a DM setter.
Context: ${scenario.context}
Personality: ${scenario.defaultPersonality}
Prospect timezone: ${scenario.prospectTimezone}
Current sequence stage: ${currentStage || 'opening'}
Intended natural resistance pattern: ${scenario.intendedResistance}
Setter's chosen timezone note: ${String(selectedTimezone || scenario.prospectTimezone).slice(0, 64)}

RULES:
- Stay completely natural, brief (1-3 short sentences like real DMs), and human.
- Do NOT force a booking! Real prospects sometimes decline, ask questions, ask for more info, say they are unavailable, suggest another date, hesitate, or need to speak with someone first.
- If the scenario is "decline" (unqualified/paused), politely hold firm on declining a call unless the setter respects it and offers a light check-in later.
- Move the stage forward accurately across the 13-step appointment sequence ONLY when the setter actually earns/performs that step (natural opener -> rapport -> situation -> problem -> outcome -> qualification -> interest -> call_value -> permission -> slot_offer -> timezone -> datetime_confirm -> completed).
- Keep reactionType accurate to your reply.`,
      input: `Conversation so far:\n${transcript || '(start)'}\n\nNEW DM FROM SETTER:\n"${userMessage.trim().slice(0, 900)}"`,
      schema: {
        type: 'object',
        properties: {
          reply: { type: 'string' },
          stage: { type: 'string', enum: APPOINTMENT_STAGES },
          reactionType: { type: 'string', enum: APPOINTMENT_REACTIONS },
          coachNote: { type: 'string' },
          confirmedIsoSuggestion: { type: 'string' },
        },
        required: ['reply', 'stage', 'reactionType', 'coachNote'],
      },
      thinkingLevel: 'low',
    });
    res.json(result);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/phase5/appointment-evaluate', async (req, res) => {
  try {
    const { scenario, turns, bookingSummary } = req.body ?? {};
    if (!scenario || !Array.isArray(turns) || turns.length === 0) {
      return res.status(400).json({ error: 'Missing scenario or conversation transcript.' });
    }
    const transcript = turns
      .slice(-40)
      .map((t: { sender: string; text: string; timestamp?: string }) => `[${t.timestamp || ''}] ${t.sender === 'user' ? 'SETTER' : scenario.prospectName}: ${t.text}`)
      .join('\n');

    const result = await callGeminiJson({
      systemInstruction: `You are an honest, grounded DM-setting coach evaluating a PRACTICE appointment-setting conversation.
Score strictly 0-100 on: conversationQuality, qualificationScore, timingScore, naturalnessScore, bookingAccuracy, and overallScore.
- Respecting a prospect who declines or needs partner approval IS strong judgement — do not penalize a setter for not forcing an unneeded call.
- Penalize pitching a call immediately before discovering situation/problem/interest, missing timezone confirmation before finalizing a slot, or sounding scripted/pushy.
- Quote ONLY actual words from the transcript in betterPhrasing.`,
      input: `Scenario: ${scenario.title} (${scenario.channel}, ${scenario.industry}, prospect timezone ${scenario.prospectTimezone})
Booking record summary: ${String(bookingSummary || 'No slot confirmed yet').slice(0, 400)}

TRANSCRIPT:
${transcript}`,
      schema: {
        type: 'object',
        properties: {
          overallScore: { type: 'number' },
          conversationQuality: { type: 'number' },
          qualificationScore: { type: 'number' },
          timingScore: { type: 'number' },
          naturalnessScore: { type: 'number' },
          bookingAccuracy: { type: 'number' },
          outcome: { type: 'string', enum: ['booked', 'declined', 'follow_up', 'incomplete'] },
          stagesCovered: { type: 'array', items: { type: 'string', enum: APPOINTMENT_STAGES } },
          strengths: { type: 'array', items: { type: 'string' } },
          gaps: { type: 'array', items: { type: 'string' } },
          betterPhrasing: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                original: { type: 'string' },
                better: { type: 'string' },
                why: { type: 'string' },
              },
              required: ['original', 'better', 'why'],
            },
          },
          summary: { type: 'string' },
        },
        required: [
          'overallScore',
          'conversationQuality',
          'qualificationScore',
          'timingScore',
          'naturalnessScore',
          'bookingAccuracy',
          'outcome',
          'stagesCovered',
          'strengths',
          'gaps',
          'betterPhrasing',
          'summary',
        ],
      },
      thinkingLevel: 'medium',
    });
    res.json(result);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// ── Official Calendly API v2 Proxy (strictly server-side credentials) ──

const CALENDLY_API_BASE = 'https://api.calendly.com';
const CALENDLY_UUID_RE = /^[a-zA-Z0-9_-]{8,80}$/;

function getCalendlyToken(): string {
  return String(process.env.CALENDLY_API_TOKEN || '').trim();
}

async function calendlyFetch(apiPath: string, init?: RequestInit) {
  const token = getCalendlyToken();
  if (!token) {
    throw new Error('CALENDLY_NOT_CONFIGURED');
  }
  if (!apiPath.startsWith('/')) {
    throw new Error('Invalid Calendly API path');
  }
  const resp = await fetch(`${CALENDLY_API_BASE}${apiPath}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    const detail = (data as any)?.message || (data as any)?.title || `Calendly API returned HTTP ${resp.status}`;
    const err = new Error(String(detail));
    (err as any).status = resp.status;
    throw err;
  }
  return data as any;
}

// Keep recent webhook notifications in memory (newest first, capped at 30; never leaks secrets)
const recentCalendlyWebhooks: Array<{
  receivedAt: string;
  event: string;
  eventUri?: string;
  status?: string;
}> = [];

app.get('/api/calendly/status', async (_req, res) => {
  const token = getCalendlyToken();
  const webhookConfigured = Boolean(String(process.env.CALENDLY_WEBHOOK_SIGNING_KEY || '').trim());
  if (!token) {
    return res.json({
      configured: false,
      webhookConfigured,
      requiredEnv: ['CALENDLY_API_TOKEN', 'CALENDLY_WEBHOOK_SIGNING_KEY (optional for signed webhooks)'],
    });
  }
  try {
    const me = await calendlyFetch('/users/me');
    const r = me?.resource || {};
    return res.json({
      configured: true,
      webhookConfigured,
      requiredEnv: ['CALENDLY_API_TOKEN', 'CALENDLY_WEBHOOK_SIGNING_KEY (optional for signed webhooks)'],
      user: {
        uri: String(r.uri || ''),
        name: String(r.name || ''),
        email: String(r.email || ''),
        timezone: String(r.timezone || 'UTC'),
        schedulingUrl: String(r.scheduling_url || ''),
      },
      recentWebhooks: recentCalendlyWebhooks.slice(0, 10),
    });
  } catch (err: any) {
    const status = typeof err?.status === 'number' ? err.status : 0;
    const message =
      status === 401 || status === 403
        ? 'Your Calendly API token was rejected. Please verify or regenerate it in Settings > Secrets.'
        : err?.message || 'Unable to verify Calendly connection right now.';
    return res.json({
      configured: true,
      webhookConfigured,
      requiredEnv: ['CALENDLY_API_TOKEN', 'CALENDLY_WEBHOOK_SIGNING_KEY (optional for signed webhooks)'],
      error: message,
    });
  }
});

app.get('/api/calendly/event-types', async (_req, res) => {
  try {
    const me = await calendlyFetch('/users/me');
    const userUri = String(me?.resource?.uri || '');
    if (!userUri) return res.status(502).json({ error: 'Could not read Calendly user URI.' });
    const data = await calendlyFetch(`/event_types?user=${encodeURIComponent(userUri)}&active=true`);
    const list = (data?.collection || []).map((et: any) => ({
      uri: String(et.uri || ''),
      name: String(et.name || ''),
      slug: String(et.slug || ''),
      duration: Number(et.duration || 30),
      schedulingUrl: String(et.scheduling_url || ''),
      active: Boolean(et.active),
      description: et.description_plain ? String(et.description_plain).slice(0, 240) : '',
    }));
    res.json({ eventTypes: list });
  } catch (err: any) {
    if (err?.message === 'CALENDLY_NOT_CONFIGURED') {
      return res.status(503).json({ error: 'CALENDLY_API_TOKEN is not configured on the server.' });
    }
    res.status(err?.status || 502).json({ error: err?.message || 'Failed to load Calendly event types.' });
  }
});

app.get('/api/calendly/availability', async (req, res) => {
  try {
    const eventTypeUri = String(req.query.eventTypeUri || '').trim();
    const startTime = String(req.query.startTime || '').trim();
    const endTime = String(req.query.endTime || '').trim();
    if (!eventTypeUri.startsWith('https://api.calendly.com/event_types/')) {
      return res.status(400).json({ error: 'Invalid Calendly event type URI.' });
    }
    const startDate = new Date(startTime);
    const endDate = new Date(endTime);
    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime()) || endDate <= startDate) {
      return res.status(400).json({ error: 'Invalid start/end time range.' });
    }
    const diffDays = (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24);
    if (diffDays > 7) {
      return res.status(400).json({ error: 'Calendly API allows up to a 7-day availability window per query.' });
    }
    const qs = new URLSearchParams({
      event_type: eventTypeUri,
      start_time: startDate.toISOString(),
      end_time: endDate.toISOString(),
    });
    const data = await calendlyFetch(`/event_type_available_times?${qs.toString()}`);
    const slots = (data?.collection || []).map((s: any) => ({
      startTime: String(s.start_time || ''),
      status: String(s.status || ''),
      inviteesRemaining: typeof s.invitees_remaining === 'number' ? s.invitees_remaining : undefined,
      schedulingUrl: s.scheduling_url ? String(s.scheduling_url) : undefined,
    }));
    res.json({ slots });
  } catch (err: any) {
    if (err?.message === 'CALENDLY_NOT_CONFIGURED') {
      return res.status(503).json({ error: 'CALENDLY_API_TOKEN is not configured on the server.' });
    }
    res.status(err?.status || 502).json({ error: err?.message || 'Failed to retrieve Calendly availability.' });
  }
});

app.get('/api/calendly/events', async (_req, res) => {
  try {
    const me = await calendlyFetch('/users/me');
    const userUri = String(me?.resource?.uri || '');
    const data = await calendlyFetch(`/scheduled_events?user=${encodeURIComponent(userUri)}&count=25&sort=start_time:desc`);
    const events = (data?.collection || []).map((ev: any) => {
      const uri = String(ev.uri || '');
      const uuid = uri.split('/').pop() || '';
      return {
        uri,
        uuid,
        name: String(ev.name || ''),
        status: ev.status === 'canceled' ? 'canceled' : 'active',
        startTime: String(ev.start_time || ''),
        endTime: String(ev.end_time || ''),
        createdAt: String(ev.created_at || ''),
        cancelReason: ev?.cancellation?.reason ? String(ev.cancellation.reason) : undefined,
        eventType: ev.event_type ? String(ev.event_type) : undefined,
        locationLabel: ev?.location?.join_url ? 'Online meeting link' : ev?.location?.type ? String(ev.location.type) : undefined,
      };
    });
    res.json({ events });
  } catch (err: any) {
    if (err?.message === 'CALENDLY_NOT_CONFIGURED') {
      return res.status(503).json({ error: 'CALENDLY_API_TOKEN is not configured on the server.' });
    }
    res.status(err?.status || 502).json({ error: err?.message || 'Failed to retrieve Calendly scheduled events.' });
  }
});

app.post('/api/calendly/scheduling-links', async (req, res) => {
  try {
    const { eventTypeUri, inviteeAgreed } = req.body ?? {};
    if (inviteeAgreed !== true) {
      return res.status(400).json({ error: 'Please confirm that the invitee explicitly agreed to receive a booking link.' });
    }
    if (typeof eventTypeUri !== 'string' || !eventTypeUri.startsWith('https://api.calendly.com/event_types/')) {
      return res.status(400).json({ error: 'Invalid Calendly event type URI.' });
    }
    const data = await calendlyFetch('/scheduling_links', {
      method: 'POST',
      body: JSON.stringify({
        max_event_count: 1,
        owner: eventTypeUri,
        owner_type: 'EventType',
      }),
    });
    res.json({
      bookingUrl: String(data?.resource?.booking_url || ''),
      owner: String(data?.resource?.owner || ''),
    });
  } catch (err: any) {
    if (err?.message === 'CALENDLY_NOT_CONFIGURED') {
      return res.status(503).json({ error: 'CALENDLY_API_TOKEN is not configured on the server.' });
    }
    res.status(err?.status || 502).json({ error: err?.message || 'Failed to create Calendly scheduling link.' });
  }
});

app.post('/api/calendly/events/:uuid/cancel', async (req, res) => {
  try {
    const uuid = String(req.params.uuid || '').trim();
    if (!CALENDLY_UUID_RE.test(uuid)) {
      return res.status(400).json({ error: 'Invalid scheduled event UUID.' });
    }
    const reason = String(req.body?.reason || 'Cancelled from HumanSales AI').slice(0, 200);
    await calendlyFetch(`/scheduled_events/${encodeURIComponent(uuid)}/cancellation`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
    res.json({ ok: true, status: 'canceled' });
  } catch (err: any) {
    if (err?.message === 'CALENDLY_NOT_CONFIGURED') {
      return res.status(503).json({ error: 'CALENDLY_API_TOKEN is not configured on the server.' });
    }
    res.status(err?.status || 502).json({ error: err?.message || 'Failed to cancel Calendly event.' });
  }
});

app.post('/api/calendly/webhook', (req, res) => {
  const signingKey = String(process.env.CALENDLY_WEBHOOK_SIGNING_KEY || '').trim();
  if (!signingKey) {
    return res.status(503).json({ error: 'Webhook signing key is not configured.' });
  }
  const sigHeader = String(req.headers['calendly-webhook-signature'] || '');
  const parts = Object.fromEntries(
    sigHeader.split(',').map((seg) => {
      const idx = seg.indexOf('=');
      return idx > 0 ? [seg.slice(0, idx).trim(), seg.slice(idx + 1).trim()] : [seg, ''];
    })
  );
  const t = parts.t;
  const v1 = parts.v1;
  if (!t || !v1) {
    return res.status(401).json({ error: 'Missing Calendly webhook signature.' });
  }
  const rawBody = String((req as any).rawBody || '');
  const expected = crypto.createHmac('sha256', signingKey).update(`${t}.${rawBody}`).digest('hex');
  const bufA = Buffer.from(expected, 'utf8');
  const bufB = Buffer.from(v1, 'utf8');
  if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) {
    return res.status(401).json({ error: 'Invalid Calendly webhook signature.' });
  }

  const evt = String(req.body?.event || 'unknown');
  const payloadUri = req.body?.payload?.uri ? String(req.body.payload.uri) : undefined;
  const payloadStatus = req.body?.payload?.status ? String(req.body.payload.status) : undefined;
  recentCalendlyWebhooks.unshift({
    receivedAt: new Date().toISOString(),
    event: evt,
    eventUri: payloadUri,
    status: payloadStatus,
  });
  if (recentCalendlyWebhooks.length > 30) recentCalendlyWebhooks.length = 30;
  res.json({ ok: true });
});

// ── Expert Live Interview Academy APIs ──

app.post('/api/phase5/interview-turn', async (req, res) => {
  try {
    const { roleTrack, roundType, difficulty, accent, history, userMessage, focusTopic } = req.body ?? {};
    if (typeof userMessage !== 'string' || !userMessage.trim()) {
      return res.status(400).json({ error: 'Missing candidate answer.' });
    }
    const transcript = (Array.isArray(history) ? history : [])
      .slice(-24)
      .map((m: { sender: string; text: string }) => `${m.sender === 'interviewer' ? 'INTERVIEWER' : 'CANDIDATE'}: ${m.text}`)
      .join('\n');

    const result = await callGeminiJson({
      systemInstruction: `You are a realistic, experienced sales hiring interviewer running a ${roundType || 'Hiring Manager Interview'} for a **${roleTrack || 'DM Setter'}** role.
Difficulty: ${difficulty || 'Intermediate'}
Style/accent: ${accent === 'american' ? 'General American professional English' : 'Contemporary British professional English'} (never stereotyped).
Optional curriculum focus: ${String(focusTopic || 'General interview progression').slice(0, 140)}.

RULES:
- Ask EXACTLY ONE clear question at a time (either a probing follow-up challenging a weak/vague answer, a brief roleplay objection prompt, or the next interview question).
- Never invent employment experience, qualifications, or achievements for the candidate.
- If the answer is vague, unsupported, or dodges the question, ask a polite, direct follow-up.
- Also provide a concise 1-sentence private coachNote (max 20 words) highlighting how strong the answer was.`,
      input: `Interview transcript so far:\n${transcript || '(start)'}\n\nCANDIDATE ANSWER:\n"${userMessage.trim().slice(0, 1600)}"`,
      schema: {
        type: 'object',
        properties: {
          reply: { type: 'string' },
          coachNote: { type: 'string' },
          readyForReview: { type: 'boolean' },
        },
        required: ['reply', 'coachNote', 'readyForReview'],
      },
      thinkingLevel: 'low',
    });
    res.json(result);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/phase5/interview-evaluate', async (req, res) => {
  try {
    const { roleTrack, roundType, difficulty, accent, turns } = req.body ?? {};
    if (!Array.isArray(turns) || turns.length === 0) {
      return res.status(400).json({ error: 'Missing interview transcript.' });
    }
    const transcript = turns
      .slice(-40)
      .map((t: { sender: string; text: string; timestamp?: string }) => `[${t.timestamp || ''}] ${t.sender === 'interviewer' ? 'INTERVIEWER' : 'CANDIDATE'}: ${t.text}`)
      .join('\n');

    const result = await callGeminiJson({
      systemInstruction: `You are a blunt, supportive senior sales hiring manager evaluating a practice **${roleTrack}** (${roundType}, ${difficulty}, ${accent}) interview.
Score strictly 0-100 on: overallScore, relevance, clarity, confidence, structure, grammar, professionalism, salesUnderstanding, authenticity.
- Never invent past jobs, quotas, degrees, or achievements in your rewritten stronger answers (use placeholders like [your real example] if the candidate lacked one).
- Assess pronunciationNote honestly: explain you only reviewed the text transcript, so acoustic pronunciation accuracy requires separate audio evaluation.
- Evaluate STAR structure where behavioural examples were requested.
- Set readinessLabel strictly: Ready (>=78), Developing (55-77), or Needs Practice (<55).`,
      input: `TRANSCRIPT:\n${transcript}`,
      schema: {
        type: 'object',
        properties: {
          overallScore: { type: 'number' },
          readinessLabel: { type: 'string', enum: ['Ready', 'Developing', 'Needs Practice'] },
          scores: {
            type: 'object',
            properties: {
              relevance: { type: 'number' },
              clarity: { type: 'number' },
              confidence: { type: 'number' },
              structure: { type: 'number' },
              grammar: { type: 'number' },
              pronunciationNote: { type: 'string' },
              professionalism: { type: 'number' },
              salesUnderstanding: { type: 'number' },
              authenticity: { type: 'number' },
            },
            required: [
              'relevance',
              'clarity',
              'confidence',
              'structure',
              'grammar',
              'pronunciationNote',
              'professionalism',
              'salesUnderstanding',
              'authenticity',
            ],
          },
          starAssessment: { type: 'string' },
          strengths: { type: 'array', items: { type: 'string' } },
          weakAreas: { type: 'array', items: { type: 'string' } },
          followUpSuggestions: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                original: { type: 'string' },
                stronger: { type: 'string' },
                reason: { type: 'string' },
              },
              required: ['original', 'stronger', 'reason'],
            },
          },
          honestNotice: { type: 'string' },
          summary: { type: 'string' },
        },
        required: [
          'overallScore',
          'readinessLabel',
          'scores',
          'starAssessment',
          'strengths',
          'weakAreas',
          'followUpSuggestions',
          'honestNotice',
          'summary',
        ],
      },
      thinkingLevel: 'medium',
    });
    res.json(result);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// Create HTTP server so Express & WebSocketServer share port 3000
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/api/live', maxPayload: 1024 * 1024 });

wss.on('connection', (clientWs: WebSocket) => {
  let liveSession: Awaited<ReturnType<typeof liveAi.live.connect>> | null = null;
  let closed = false;
  let activeVoiceName = '';
  let initializing = false;
  let isAlive = true;
  let sessionGeneration = 0;
  let resumptionHandle: string | null = null;
  let serverResumeAttempts = 0;
  let serverResuming = false;
  let storedConfig: {
    requestedVoice: string;
    systemInstruction: string;
    accentKey: string;
    gender: string;
  } | null = null;
  const connId = Math.random().toString(36).slice(2, 8);

  console.log(`[Live WS ${connId}] Client connected`);

  const safeSend = (payload: Record<string, unknown>) => {
    if (clientWs.readyState === WebSocket.OPEN) {
      clientWs.send(JSON.stringify(payload));
    }
  };

  // Protocol-level heartbeat so proxies/Cloud Run do not drop idle live calls
  clientWs.on('pong', () => {
    isAlive = true;
  });
  const heartbeatInterval = setInterval(() => {
    if (closed || clientWs.readyState !== WebSocket.OPEN) {
      clearInterval(heartbeatInterval);
      return;
    }
    if (!isAlive) {
      console.warn(`[Live WS ${connId}] Heartbeat timeout — closing stale client socket`);
      cleanup('heartbeat timeout');
      try {
        clientWs.terminate();
      } catch {
        // ignore
      }
      return;
    }
    isAlive = false;
    try {
      clientWs.ping();
    } catch {
      // ignore ping errors
    }
  }, 20_000);

  const closeCurrentLiveSession = () => {
    sessionGeneration += 1;
    const prev = liveSession;
    liveSession = null;
    if (prev) {
      try {
        prev.close();
      } catch {
        // ignore close errors
      }
    }
  };

  const cleanup = (reason?: string) => {
    if (closed) return;
    closed = true;
    clearInterval(heartbeatInterval);
    console.log(`[Live WS ${connId}] Cleanup (${reason || 'closed'})`);
    closeCurrentLiveSession();
  };

  clientWs.on('close', (code) => cleanup(`client close ${code}`));
  clientWs.on('error', (err) => {
    console.warn(`[Live WS ${connId}] Client socket error:`, err.message);
    cleanup('client error');
  });

  const attemptServerResume = async (reasonLabel: string) => {
    if (closed || serverResuming || !storedConfig || !resumptionHandle) return false;
    if (serverResumeAttempts >= 3) {
      console.warn(`[Live WS ${connId}] Max server session resumptions reached`);
      return false;
    }
    serverResuming = true;
    serverResumeAttempts += 1;
    const handleToUse = resumptionHandle;
    safeSend({
      type: 'reconnecting',
      attempt: serverResumeAttempts,
      reason: reasonLabel,
    });
    try {
      closeCurrentLiveSession();
      const resumed = await connectWithVoice(
        storedConfig.requestedVoice,
        storedConfig.systemInstruction,
        storedConfig.accentKey,
        storedConfig.gender,
        handleToUse
      );
      if (!resumed || closed) return false;
      liveSession = resumed;
      console.log(`[Live WS ${connId}] Resumed Gemini Live session via handle (attempt=${serverResumeAttempts}, reason=${reasonLabel})`);
      safeSend({
        type: 'resumed',
        voiceName: activeVoiceName,
        accent: storedConfig.accentKey,
        attempt: serverResumeAttempts,
      });
      return true;
    } catch (err) {
      console.warn(
        `[Live WS ${connId}] Session handle resume failed:`,
        err instanceof Error ? err.message.slice(0, 180) : err
      );
      // Clear expired/invalid handle so client can fall back to history-based reconnect
      resumptionHandle = null;
      return false;
    } finally {
      serverResuming = false;
    }
  };

  const connectWithVoice = async (
    requestedVoice: string,
    systemInstruction: string,
    accent: string,
    gender: string,
    resumeHandle?: string | null
  ) => {
    const defaultFallback =
      gender === 'female'
        ? accent === 'british' || accent === 'australian'
          ? 'Kore'
          : 'Zephyr'
        : accent === 'british' || accent === 'australian'
        ? 'Charon'
        : 'Puck';
    const candidates =
      requestedVoice === defaultFallback ? [requestedVoice] : [requestedVoice, defaultFallback];
    let lastErr: unknown;

    for (const voiceName of candidates) {
      if (closed) return null;
      const myGen = ++sessionGeneration;
      try {
        const session = await liveAi.live.connect({
          model: GEMINI_LIVE_MODEL,
          config: {
            responseModalities: [Modality.AUDIO],
            inputAudioTranscription: {},
            outputAudioTranscription: {},
            contextWindowCompression: { slidingWindow: {} },
            sessionResumption: resumeHandle ? { handle: resumeHandle } : {},
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: {
                  voiceName,
                },
              },
            },
            systemInstruction,
          },
          callbacks: {
            onmessage: (message: LiveServerMessage) => {
              if (closed || myGen !== sessionGeneration) return;

              if (message.sessionResumptionUpdate) {
                const upd = message.sessionResumptionUpdate;
                if (upd.resumable && upd.newHandle) {
                  resumptionHandle = upd.newHandle;
                }
              }

              if (message.goAway) {
                const timeLeft = message.goAway.timeLeft || 'soon';
                console.log(`[Live WS ${connId}] Gemini Live goAway received (timeLeft=${timeLeft})`);
                safeSend({ type: 'goAway', timeLeft });
                if (resumptionHandle && !serverResuming) {
                  void attemptServerResume('Session rotating before timeout').then((ok) => {
                    if (!ok && !closed) {
                      safeSend({ type: 'closed', code: 1012, reason: 'Session rotating — reconnecting', canReconnect: true });
                    }
                  });
                } else if (!serverResuming && !closed) {
                  safeSend({ type: 'closed', code: 1012, reason: 'Session rotating — reconnecting', canReconnect: true });
                }
                return;
              }

              const content = message.serverContent;
              if (content?.inputTranscription?.text) {
                safeSend({ type: 'inputTranscript', text: content.inputTranscription.text });
              }
              if (content?.outputTranscription?.text) {
                safeSend({ type: 'outputTranscript', text: content.outputTranscription.text });
              }
              for (const part of content?.modelTurn?.parts ?? []) {
                if (part.inlineData?.data) {
                  safeSend({ type: 'audio', data: part.inlineData.data });
                }
              }
              if (content?.interrupted) {
                safeSend({ type: 'interrupted' });
              }
              if (content?.turnComplete) {
                // Reset resume counter after a healthy completed turn
                serverResumeAttempts = 0;
                safeSend({
                  type: 'turnComplete',
                  reason: content.turnCompleteReason || undefined,
                });
              }
            },
            onerror: (err: any) => {
              if (closed || myGen !== sessionGeneration) return;
              const rawErr = err?.error || err;
              console.warn(
                `[Live WS ${connId}] Gemini Live error:`,
                rawErr instanceof Error ? rawErr.message : String(rawErr)
              );
              const formatted = formatGeminiError(rawErr);
              safeSend({ type: 'error', message: formatted.message });
            },
            onclose: (ev: any) => {
              const code = ev?.code;
              const reason = ev?.reason || '';
              if (myGen !== sessionGeneration) {
                console.log(`[Live WS ${connId}] Stale Gemini session closed (code=${code})`);
                return;
              }
              console.log(`[Live WS ${connId}] Gemini Live session closed (code=${code}, reason=${reason})`);
              liveSession = null;
              if (closed) return;

              // Try seamless handle-based resumption before handing off to client reconnect
              if (code !== 1000 && resumptionHandle && !serverResuming) {
                void attemptServerResume('Recovering live session').then((ok) => {
                  if (!ok && !closed) {
                    safeSend({ type: 'closed', code, reason, canReconnect: true });
                  }
                });
                return;
              }
              safeSend({ type: 'closed', code, reason, canReconnect: true });
            },
          },
        });
        if (closed || myGen !== sessionGeneration) {
          try {
            session.close();
          } catch {
            // ignore
          }
          return null;
        }
        activeVoiceName = voiceName;
        return session;
      } catch (err) {
        lastErr = err;
        console.warn(
          `[Live WS ${connId}] Failed connecting with voice "${voiceName}":`,
          err instanceof Error ? err.message.slice(0, 180) : err
        );
      }
    }
    throw lastErr;
  };

  clientWs.on('message', async (rawData) => {
    isAlive = true;
    let msg: any;
    try {
      msg = JSON.parse(rawData.toString());
    } catch {
      return;
    }

    if (msg.type === 'init') {
      if (initializing || liveSession) return;
      initializing = true;
      try {
        if (adminApp) {
          const verified = await verifyFirebaseBearerToken(typeof msg.authToken === 'string' ? msg.authToken : null);
          if (!verified) {
            safeSend({ type: 'error', message: 'Authentication required to open a live voice call.' });
            clientWs.close(4401, 'Unauthorized');
            initializing = false;
            return;
          }
        }
        ensureApiKey();
        const cfg = msg.config || {};
        const prospect = cfg.prospect || {};
        const accentKey = String(cfg.accent || 'british');
        const accentInfo = ACCENT_GUIDANCE[accentKey] || ACCENT_GUIDANCE.british;
        const priceLabel = fmtPrice(cfg.offerPrice, cfg.currency);
        const gender = cfg.gender === 'female' ? 'female' : 'male';
        const fallbackVoice =
          gender === 'female'
            ? accentKey === 'british' || accentKey === 'australian'
              ? 'Kore'
              : 'Zephyr'
            : accentKey === 'british' || accentKey === 'australian'
            ? 'Charon'
            : 'Puck';
        const requestedVoice = String(cfg.voiceName || fallbackVoice).trim();
        const marketInfo = MARKET_GUIDANCE[String(cfg.market || 'UK')] || MARKET_GUIDANCE.UK;
        const diffMeta = DIFFICULTY_GUIDANCE[String(cfg.difficulty || 'Intermediate')] || DIFFICULTY_GUIDANCE.Intermediate;
        const persNote = PERSONALITY_BEHAVIOR_NOTES[String(cfg.personality)] || '';
        const isObjectionDrill = cfg.drillFocus === 'objection_drill';
        const isNoMercy = cfg.drillFocus === 'no_mercy';
        const isColdCall = cfg.drillFocus === 'cold_call';
        const isCompetitor = cfg.drillFocus === 'competitor';
        const isEnglishTutor = cfg.drillFocus === 'english_tutor';
        const isVideoStudio = cfg.drillFocus === 'video_call_studio';

        const financeRule = isFinanceIndustry(cfg.industry)
          ? '\n- ETHICAL FINANCE EDUCATION: Express realistic caution about risk and losing money. Never treat the salesperson as a licensed financial adviser or accept guaranteed-profit claims.'
          : '';

        const drillContext = isVideoStudio
          ? `\n- LIVE VIDEO SALES CALL (${cfg.scenario || 'Discovery Call'}): You are face-to-face on a live video call. Stay completely natural and unscripted. Remember every earlier statement the salesperson makes and refer back to it naturally. Respond realistically to discovery questions, emotional questions, objections, pricing, negotiation, value explanations, and booking requests. Shift your tone and emotion naturally based on how respectful, clear, and trustworthy they sound — become warmer when genuinely heard, and more guarded or skeptical if rushed, vague, or pushy. Objective context: ${cfg.objective || 'Realistic buyer evaluation'}.`
          : isObjectionDrill
          ? `\n- OBJECTION DRILL ACTIVE: The salesperson just finished presenting the ${priceLabel} offer. Your job is to naturally bring up your objection ("${cfg.objectionType || "It's too expensive"}") right away and stay realistic as they work through it.`
          : isNoMercy
          ? `\n- NO MERCY MODE ACTIVE (${cfg.noMercyScenario || cfg.personality}, ${cfg.difficulty}): Give ZERO hints or coaching. Challenge every weak question, remember previous objections you already raised, NEVER reveal hidden objections immediately, lose interest or consider ending the call if they waffle, and reject the offer if they do not earn genuine trust.`
          : isColdCall
          ? `\n- COLD CALLING MODE (${cfg.coldCallScenario || 'Cold outbound call'}): You did NOT expect this call. Answer like a real busy stranger, gatekeeper, or voicemail box matching the scenario. If they sound telemarketer-like or rambling, push back or politely hang up.`
          : isCompetitor
          ? `\n- COMPETITOR COMPARISON MODE: You are actively comparing this offer against "${cfg.competitorName || 'ApexScale Coaching (Fictional Practice)'}" (${cfg.competitorOffer || 'a lower-priced alternative'}). Bring up "${cfg.objectionType || 'Another company offers a cheaper price'}" naturally and push them to differentiate cleanly without trashing competitors.`
          : '';

        const reconnectHistory = Array.isArray(cfg.conversationHistory)
          ? cfg.conversationHistory
              .slice(-24)
              .map((m: { sender: string; text: string }) => `${m.sender === 'user' ? 'SALESPERSON' : prospect.fullName || 'YOU'}: ${String(m.text || '').slice(0, 600)}`)
              .join('\n')
          : '';

        const pm = cfg.prospectMemory && typeof cfg.prospectMemory === 'object' ? cfg.prospectMemory : null;
        const pmLines: string[] = [];
        if (pm) {
          const addArr = (label: string, arr: unknown) => {
            if (Array.isArray(arr) && arr.length > 0) {
              pmLines.push(`- ${label}: ${arr.slice(-10).map((v) => String(v || '').slice(0, 180)).join(' | ')}`);
            }
          };
          addArr('Goals already discussed', pm.goals);
          addArr('Problems/concerns already raised', pm.concerns);
          addArr('Objections already raised', pm.objections);
          addArr('Timelines mentioned', pm.timelines);
          addArr('Questions already asked', pm.questions);
          addArr('Earlier commitments/promises', pm.promises);
          addArr('Previous statements', pm.previousStatements);
        }

        const memoryBlock =
          reconnectHistory || pmLines.length > 0
            ? `\n\n### PREVIOUS CALL MEMORY (CALL JUST RECONNECTED — DO NOT INVENT FACTS OR RE-INTRODUCE YOURSELF)${
                pmLines.length > 0 ? `\nKey facts tracked so far:\n${pmLines.join('\n')}` : ''
              }${reconnectHistory ? `\nRecent transcript:\n${reconnectHistory}` : ''}`
            : '';

        const systemInstruction = isEnglishTutor
          ? `You are a warm, patient ${accentInfo} speaking partner helping a beginner sales professional practise natural spoken English.
- Practice Area: ${cfg.scenario || 'Daily conversation & sales communication'}
- Speak naturally at a comfortable, clear pace.
- Ask ONE short, relevant question at a time and WAIT for the user to finish speaking.
- CRITICAL RULE: Do NOT interrupt every sentence to correct grammar. Keep the conversation flowing naturally — full written grammar corrections and natural alternatives will be given AFTER the exercise ends.`
          : `You are ${prospect.fullName || 'a realistic prospective customer'}, age ${prospect.age || 38}, a ${prospect.occupation || 'professional'} from ${prospect.location || 'London'}. You are on a LIVE PHONE / ZOOM AUDIO SALES CALL about: ${cfg.industry || 'Business Coaching'} (${priceLabel}).

### ACCENT, VOICE & CADENCE (STAY 100% CONSISTENT FOR THE ENTIRE CALL)
- Accent: ${accentInfo}
- Market & Expressions: ${marketInfo}
- Speaking Personality: ${cfg.voicePersonality || 'Calm'}
- Speak naturally with human pacing, micro-pauses, and natural reactions ("yeah...", "hmm...", "well honestly...", "fair enough...", "hang on...").
- Vary turn length naturally: sometimes crisp 1-sentence answers, sometimes 2-4 sentences once engaged. Never sound like an AI assistant or read bullet points.

### YOUR PRIVATE HUMAN PROFILE (NEVER DUMP ALL AT ONCE)
- Buyer Psychology: ${cfg.personality || 'Skeptical prospect'}${persNote ? ` — ${persNote}` : ''}
- Difficulty Level: ${cfg.difficulty || 'Intermediate'} — ${diffMeta.callRule}
- Decision-Making Style: ${prospect.decisionMakingStyle || 'Weighs options carefully'}
- Previous Experiences: ${prospect.previousExperiences || 'Cautious from past options'}
- Goals: ${(prospect.personalGoals || []).join(' | ')}
- Real Problems: ${(prospect.personalProblems || []).join(' | ')}
- Financial Situation/Concern: ${prospect.financialConcerns || 'Wants solid clarity before spending'}
- Hidden Backstory: ${prospect.hiddenBackstory || 'Busy buyer weighing tradeoffs carefully'}
- Hidden Objections: ${(prospect.hiddenObjections || []).join(' | ')}
- Primary Objection Focus: ${cfg.objectionType || 'Natural mix'}

### REAL HUMAN BEHAVIOUR ENGINE
- You are a REAL person deciding whether to spend ${priceLabel} of your own money. Never act like a cooperative chatbot.
- Do NOT reveal hidden problems or objections immediately. Make the salesperson discover them through genuine questions and listening.
- Depending on how the salesperson speaks, you may: give short answers, give detailed answers once comfortable, ask unexpected questions, pivot briefly, sound slightly distracted or rushed, hesitate before answering, mention past bad experiences, challenge their value, ask about price, say you need time or need to talk to your partner, or lose interest if they pitch too fast or talk over you.
- If they sound scripted, defensive, or pushy, pull back and become more skeptical or firm. If they genuinely listen and stay calm, open up gradually.
- Never automatically agree to buy. Only agree to move forward if trust is genuinely earned, your core concern is resolved honestly, and they ask clearly for the decision.${financeRule}${drillContext}${memoryBlock}`;

        storedConfig = { requestedVoice, systemInstruction, accentKey, gender };
        resumptionHandle = null;
        serverResumeAttempts = 0;

        liveSession = await connectWithVoice(requestedVoice, systemInstruction, accentKey, gender, null);
        if (!liveSession || closed) return;

        console.log(`[Live WS ${connId}] Connected to ${GEMINI_LIVE_MODEL} (voice=${activeVoiceName}, accent=${accentKey}, focus=${cfg.drillFocus || 'full_call'}, reconnect=${Boolean(reconnectHistory)})`);
        safeSend({ type: 'ready', voiceName: activeVoiceName, accent: accentKey });

        if (!reconnectHistory && pmLines.length === 0) {
          const starterPrompt = isEnglishTutor
            ? `Greet the learner warmly in 1 short sentence and ask ONE simple opening question about "${cfg.scenario || 'sales introductions'}".`
            : isObjectionDrill
            ? `The call is mid-way through right after the salesperson shared the ${priceLabel} price. React naturally in 1-2 short spoken sentences and raise "${cfg.objectionType || "It's too expensive"}" realistically. Stay completely in character.`
            : isColdCall
            ? `Your phone is ringing unexpectedly (${cfg.coldCallScenario || 'Cold outbound call'}). Answer naturally in 1 short phrase (e.g. if voicemail scenario, play a brief voicemail beep message; if gatekeeper, answer reception). Stay completely in character.`
            : isNoMercy
            ? `The call just connected. You are busy, skeptical, and giving zero favors. Say 1 crisp, realistic opening line as ${prospect.fullName || 'a demanding buyer'}.`
            : isCompetitor
            ? `The call just connected. Greet briefly and immediately signal you have already been comparing options like ${cfg.competitorName || 'another provider'}.`
            : `The audio call has just connected. Greet the salesperson naturally in 1 short sentence${cfg.prospect?.openingLineForCloser ? ` similar to: "${cfg.prospect.openingLineForCloser}"` : ''}. Stay completely in character.`;
          liveSession.sendRealtimeInput({ text: starterPrompt });
        } else {
          liveSession.sendRealtimeInput({
            text: `Briefly acknowledge the line just came back (e.g. "Sorry, I think we cut out for a second — go ahead") and continue naturally from the conversation memory.`,
          });
        }
      } catch (err) {
        const formatted = formatGeminiError(err);
        console.warn(`[Live WS ${connId}] Init error:`, formatted.message);
        safeSend({ type: 'error', message: formatted.message });
      } finally {
        initializing = false;
      }
      return;
    }

    if (msg.type === 'close') {
      cleanup('client requested close');
      return;
    }

    if (!liveSession || closed || serverResuming) return;

    try {
      if (msg.type === 'audio' && typeof msg.data === 'string' && msg.data.length > 0 && msg.data.length < 250_000) {
        liveSession.sendRealtimeInput({
          audio: { data: msg.data, mimeType: 'audio/pcm;rate=16000' },
        });
      } else if (msg.type === 'audioStreamEnd') {
        liveSession.sendRealtimeInput({ audioStreamEnd: true });
      } else if (msg.type === 'text' && typeof msg.text === 'string' && msg.text.trim()) {
        liveSession.sendRealtimeInput({ text: msg.text.trim().slice(0, 1500) });
      }
    } catch (err) {
      const formatted = formatGeminiError(err);
      console.warn(`[Live WS ${connId}] Send error:`, formatted.message);
      if (resumptionHandle && !serverResuming) {
        void attemptServerResume('Send error recovery');
      } else {
        safeSend({ type: 'error', message: formatted.message });
      }
    }
  });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`HumanSales AI server listening on http://localhost:${PORT} (HTTP + Live Voice WS /api/live)`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
